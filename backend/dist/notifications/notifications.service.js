"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationsService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const activities_service_1 = require("../activities/activities.service");
const prisma_service_1 = require("../database/prisma.service");
const plans_service_1 = require("../plans/plans.service");
let NotificationsService = class NotificationsService {
    prisma;
    config;
    activitiesService;
    plansService;
    constructor(prisma, config, activitiesService, plansService) {
        this.prisma = prisma;
        this.config = config;
        this.activitiesService = activitiesService;
        this.plansService = plansService;
    }
    async list(userId, unreadOnly = false, page = 1, limit = 30) {
        const where = {
            userId,
            ...(unreadOnly ? { readAt: null } : {}),
        };
        const [items, total, unreadCount] = await this.prisma.$transaction([
            this.prisma.notification.findMany({
                where,
                include: {
                    deliveries: {
                        select: {
                            channel: true,
                            status: true,
                            deliveredAt: true,
                            error: true,
                        },
                    },
                },
                orderBy: { createdAt: 'desc' },
                skip: (page - 1) * limit,
                take: limit,
            }),
            this.prisma.notification.count({ where }),
            this.prisma.notification.count({ where: { userId, readAt: null } }),
        ]);
        return {
            items,
            total,
            unreadCount,
            page,
            limit,
            totalPages: Math.max(1, Math.ceil(total / limit)),
        };
    }
    async markRead(userId, id) {
        const existing = await this.prisma.notification.findFirst({
            where: { id, userId },
        });
        if (!existing) {
            throw new common_1.NotFoundException({
                code: 'NOTIFICATION_NOT_FOUND',
                message: 'Notification not found',
            });
        }
        return this.prisma.notification.update({
            where: { id },
            data: { readAt: existing.readAt ?? new Date() },
        });
    }
    async markAllRead(userId) {
        const result = await this.prisma.notification.updateMany({
            where: { userId, readAt: null },
            data: { readAt: new Date() },
        });
        return { updatedCount: result.count };
    }
    async performAction(userId, id, action) {
        const notification = await this.prisma.notification.findFirst({
            where: { id, userId },
        });
        if (!notification) {
            throw new common_1.NotFoundException({
                code: 'NOTIFICATION_NOT_FOUND',
                message: 'Notification not found',
            });
        }
        await this.markRead(userId, id);
        if (action === 'CONFIRM') {
            if (notification.activityId) {
                const activity = await this.activitiesService.confirm(userId, notification.activityId, 'NOTIFICATION');
                return { action, entityType: 'ACTIVITY', activity };
            }
            if (notification.planId) {
                const plan = await this.plansService.confirm(userId, notification.planId, 'NOTIFICATION');
                return { action, entityType: 'PLAN', plan };
            }
            throw new common_1.BadRequestException({
                code: 'NO_TARGET_ENTITY',
                message: 'Notification has no confirmable target',
            });
        }
        if (action === 'MARK_COMPLETED') {
            if (!notification.activityId) {
                throw new common_1.BadRequestException({
                    code: 'NO_TARGET_ACTIVITY',
                    message: 'Only activity notifications can be marked completed',
                });
            }
            const activity = await this.activitiesService.complete(userId, notification.activityId);
            return { action, entityType: 'ACTIVITY', activity };
        }
        throw new common_1.BadRequestException({
            code: 'UNSUPPORTED_ACTION',
            message: `Unsupported notification action: ${String(action)}`,
        });
    }
    getVapidPublicKey() {
        const publicKey = this.config.get('VAPID_PUBLIC_KEY') ?? '';
        return {
            configured: Boolean(publicKey),
            publicKey,
        };
    }
    async subscribePush(userId, dto) {
        const existing = await this.prisma.pushSubscription.findUnique({
            where: { endpoint: dto.endpoint },
        });
        if (existing && existing.userId !== userId) {
            return this.prisma.pushSubscription.update({
                where: { endpoint: dto.endpoint },
                data: {
                    userId,
                    p256dh: dto.keys.p256dh,
                    auth: dto.keys.auth,
                    userAgent: dto.userAgent ?? null,
                },
            });
        }
        return this.prisma.pushSubscription.upsert({
            where: { endpoint: dto.endpoint },
            update: {
                p256dh: dto.keys.p256dh,
                auth: dto.keys.auth,
                userAgent: dto.userAgent ?? null,
            },
            create: {
                userId,
                endpoint: dto.endpoint,
                p256dh: dto.keys.p256dh,
                auth: dto.keys.auth,
                userAgent: dto.userAgent ?? null,
            },
        });
    }
    async listPushSubscriptions(userId) {
        return this.prisma.pushSubscription.findMany({
            where: { userId },
            select: {
                id: true,
                endpoint: true,
                userAgent: true,
                createdAt: true,
            },
            orderBy: { createdAt: 'desc' },
        });
    }
    async unsubscribePush(userId, endpoint) {
        await this.prisma.pushSubscription.deleteMany({
            where: { userId, endpoint },
        });
        return { unsubscribed: true };
    }
};
exports.NotificationsService = NotificationsService;
exports.NotificationsService = NotificationsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        config_1.ConfigService,
        activities_service_1.ActivitiesService,
        plans_service_1.PlansService])
], NotificationsService);
//# sourceMappingURL=notifications.service.js.map
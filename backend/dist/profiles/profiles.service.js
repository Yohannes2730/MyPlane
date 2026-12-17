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
exports.ProfilesService = void 0;
const common_1 = require("@nestjs/common");
const timezone_util_1 = require("../common/utils/timezone.util");
const prisma_service_1 = require("../database/prisma.service");
const reminders_service_1 = require("../reminders/reminders.service");
let ProfilesService = class ProfilesService {
    prisma;
    remindersService;
    constructor(prisma, remindersService) {
        this.prisma = prisma;
        this.remindersService = remindersService;
    }
    async getMyProfile(userId) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                emailVerified: true,
                createdAt: true,
                profile: true,
                planningPreferences: {
                    orderBy: { planningType: 'asc' },
                },
            },
        });
        if (!user) {
            throw new common_1.NotFoundException({
                code: 'USER_NOT_FOUND',
                message: 'User not found',
            });
        }
        return user;
    }
    async updateMyProfile(userId, dto) {
        if (dto.timezone !== undefined) {
            (0, timezone_util_1.assertValidIanaTimezone)(dto.timezone);
        }
        if (dto.locale !== undefined) {
            const lang = await this.prisma.supportedLanguage.findUnique({
                where: { code: dto.locale.toLowerCase() },
            });
            if (!lang || !lang.enabled) {
                throw new common_1.BadRequestException({
                    code: 'UNSUPPORTED_LOCALE',
                    message: `Language '${dto.locale}' is not supported`,
                });
            }
        }
        const existing = await this.prisma.userProfile.findUnique({
            where: { userId },
            select: { timezone: true },
        });
        await this.prisma.$transaction(async (tx) => {
            if (dto.name !== undefined) {
                await tx.user.update({
                    where: { id: userId },
                    data: { name: dto.name.trim() },
                });
            }
            await tx.userProfile.update({
                where: { userId },
                data: {
                    ...(dto.locale !== undefined
                        ? { locale: dto.locale.toLowerCase() }
                        : {}),
                    ...(dto.timezone !== undefined ? { timezone: dto.timezone } : {}),
                    ...(dto.onboardingCompleted !== undefined
                        ? { onboardingCompleted: dto.onboardingCompleted }
                        : {}),
                },
            });
        });
        if (dto.timezone !== undefined && dto.timezone !== existing?.timezone) {
            await this.remindersService.recalculateForUser(userId, dto.timezone);
        }
        return this.getMyProfile(userId);
    }
    async updateNotificationSettings(userId, dto) {
        await this.prisma.userProfile.update({
            where: { userId },
            data: {
                ...(dto.inAppNotifications !== undefined
                    ? { inAppNotifications: dto.inAppNotifications }
                    : {}),
                ...(dto.pushNotifications !== undefined
                    ? { pushNotifications: dto.pushNotifications }
                    : {}),
                ...(dto.emailNotifications !== undefined
                    ? { emailNotifications: dto.emailNotifications }
                    : {}),
                ...(dto.dailyRemindersEnabled !== undefined
                    ? { dailyRemindersEnabled: dto.dailyRemindersEnabled }
                    : {}),
                ...(dto.dailyReminderMinutes !== undefined
                    ? { dailyReminderMinutes: dto.dailyReminderMinutes }
                    : {}),
                ...(dto.weeklyRemindersEnabled !== undefined
                    ? { weeklyRemindersEnabled: dto.weeklyRemindersEnabled }
                    : {}),
                ...(dto.weeklyPrepTime !== undefined
                    ? { weeklyPrepTime: dto.weeklyPrepTime }
                    : {}),
                ...(dto.weeklyStartTime !== undefined
                    ? { weeklyStartTime: dto.weeklyStartTime }
                    : {}),
                ...(dto.monthlyRemindersEnabled !== undefined
                    ? { monthlyRemindersEnabled: dto.monthlyRemindersEnabled }
                    : {}),
                ...(dto.monthlyPrepDays !== undefined
                    ? { monthlyPrepDays: dto.monthlyPrepDays }
                    : {}),
                ...(dto.monthlyPrepTime !== undefined
                    ? { monthlyPrepTime: dto.monthlyPrepTime }
                    : {}),
                ...(dto.monthlyStartTime !== undefined
                    ? { monthlyStartTime: dto.monthlyStartTime }
                    : {}),
                ...(dto.annualRemindersEnabled !== undefined
                    ? { annualRemindersEnabled: dto.annualRemindersEnabled }
                    : {}),
                ...(dto.annualPrepMonths !== undefined
                    ? { annualPrepMonths: dto.annualPrepMonths }
                    : {}),
                ...(dto.annualPrepDays !== undefined
                    ? { annualPrepDays: dto.annualPrepDays }
                    : {}),
                ...(dto.annualPrepTime !== undefined
                    ? { annualPrepTime: dto.annualPrepTime }
                    : {}),
                ...(dto.annualStartTime !== undefined
                    ? { annualStartTime: dto.annualStartTime }
                    : {}),
            },
        });
        await this.remindersService.recalculateForUser(userId);
        return this.getMyProfile(userId);
    }
    async deleteMyAccount(userId) {
        await this.remindersService.cancelRemindersByWhere({ userId });
        const activities = await this.prisma.activity.findMany({
            where: { userId },
            select: { id: true, deadlineAt: true },
        });
        for (const act of activities) {
            await this.remindersService.cancelActivityDeadline(act.id, act.deadlineAt);
        }
        await this.prisma.$transaction(async (tx) => {
            await tx.auditEvent.create({
                data: {
                    userId: null,
                    action: 'ACCOUNT_DELETED',
                    entityType: 'USER',
                    entityId: userId,
                    metadata: { mode: 'cascade_immediate' },
                },
            });
            await tx.user.delete({ where: { id: userId } });
        });
        return { deleted: true };
    }
};
exports.ProfilesService = ProfilesService;
exports.ProfilesService = ProfilesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        reminders_service_1.RemindersService])
], ProfilesService);
//# sourceMappingURL=profiles.service.js.map
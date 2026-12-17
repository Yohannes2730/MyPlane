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
exports.PlanningPreferencesService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../database/prisma.service");
const reminders_service_1 = require("../reminders/reminders.service");
const ALL_TYPES = [
    client_1.PlanningType.DAILY,
    client_1.PlanningType.WEEKLY,
    client_1.PlanningType.MONTHLY,
    client_1.PlanningType.ANNUAL,
];
let PlanningPreferencesService = class PlanningPreferencesService {
    prisma;
    remindersService;
    constructor(prisma, remindersService) {
        this.prisma = prisma;
        this.remindersService = remindersService;
    }
    async listPreferences(userId) {
        const prefs = await this.prisma.planningTypePreference.findMany({
            where: { userId },
            orderBy: { planningType: 'asc' },
        });
        const planCounts = await this.prisma.plan.groupBy({
            by: ['planningType'],
            where: { userId },
            _count: { _all: true },
        });
        const countMap = new Map(planCounts.map((c) => [c.planningType, c._count._all]));
        const prefMap = new Map(prefs.map((p) => [p.planningType, p]));
        return ALL_TYPES.map((planningType) => ({
            planningType,
            enabled: prefMap.get(planningType)?.enabled ?? true,
            planCount: countMap.get(planningType) ?? 0,
            updatedAt: prefMap.get(planningType)?.updatedAt ?? new Date(),
        }));
    }
    async updatePreferences(userId, updates) {
        const current = await this.listPreferences(userId);
        const nextState = new Map(current.map((item) => [item.planningType, item.enabled]));
        for (const u of updates) {
            nextState.set(u.planningType, u.enabled);
        }
        const enabledCount = Array.from(nextState.values()).filter(Boolean).length;
        if (enabledCount === 0) {
            throw new common_1.BadRequestException({
                code: 'CANNOT_DISABLE_ALL_PLANNING_TYPES',
                message: 'At least one planning type must remain enabled.',
            });
        }
        const previousMap = new Map(current.map((item) => [item.planningType, item.enabled]));
        await this.prisma.$transaction(async (tx) => {
            for (const [planningType, enabled] of nextState.entries()) {
                await tx.planningTypePreference.upsert({
                    where: { userId_planningType: { userId, planningType } },
                    update: { enabled },
                    create: { userId, planningType, enabled },
                });
            }
        });
        for (const [planningType, enabled] of nextState.entries()) {
            const wasEnabled = previousMap.get(planningType) ?? true;
            if (wasEnabled && !enabled) {
                await this.remindersService.pausePlanningTypeReminders(userId, planningType);
            }
            else if (!wasEnabled && enabled) {
                await this.remindersService.resumePlanningTypeReminders(userId, planningType);
            }
        }
        return this.listPreferences(userId);
    }
    async getPreservedData(userId, planningType) {
        const pref = await this.prisma.planningTypePreference.findUnique({
            where: { userId_planningType: { userId, planningType } },
            select: { enabled: true },
        });
        const plans = await this.prisma.plan.findMany({
            where: { userId, planningType },
            orderBy: [{ periodStart: 'desc' }, { createdAt: 'desc' }],
            include: {
                goals: true,
                activities: {
                    orderBy: [{ scheduledDate: 'asc' }, { startTime: 'asc' }],
                },
                _count: { select: { activities: true, goals: true } },
            },
        });
        return {
            planningType,
            enabled: pref?.enabled ?? true,
            plans,
        };
    }
};
exports.PlanningPreferencesService = PlanningPreferencesService;
exports.PlanningPreferencesService = PlanningPreferencesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        reminders_service_1.RemindersService])
], PlanningPreferencesService);
//# sourceMappingURL=planning-preferences.service.js.map
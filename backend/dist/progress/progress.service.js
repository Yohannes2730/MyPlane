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
exports.ProgressService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const luxon_1 = require("luxon");
const prisma_service_1 = require("../database/prisma.service");
const timezone_util_1 = require("../common/utils/timezone.util");
let ProgressService = class ProgressService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async getSummary(userId, timezone, options = {}) {
        (0, timezone_util_1.assertValidIanaTimezone)(timezone);
        const now = luxon_1.DateTime.now().setZone(timezone);
        const dateFrom = options.dateFrom ?? now.startOf('month').toFormat('yyyy-MM-dd');
        const dateTo = options.dateTo ?? now.endOf('month').toFormat('yyyy-MM-dd');
        for (const [fieldName, date] of [
            ['dateFrom', dateFrom],
            ['dateTo', dateTo],
        ]) {
            const parsed = luxon_1.DateTime.fromISO(date, { zone: timezone });
            if (!parsed.isValid || parsed.toFormat('yyyy-MM-dd') !== date) {
                throw new common_1.BadRequestException({
                    code: 'INVALID_DATE_FORMAT',
                    message: `Invalid ${fieldName} date`,
                });
            }
        }
        if (dateFrom > dateTo) {
            throw new common_1.BadRequestException({
                code: 'INVALID_DATE_RANGE',
                message: 'dateFrom must not be after dateTo',
            });
        }
        let allowedTypes;
        if (!options.includeDisabled) {
            const prefs = await this.prisma.planningTypePreference.findMany({
                where: { userId, enabled: true },
                select: { planningType: true },
            });
            allowedTypes = prefs.map((p) => p.planningType);
        }
        const planningTypeFilter = options.planningType && allowedTypes
            ? allowedTypes.includes(options.planningType)
                ? options.planningType
                : { in: [] }
            : options.planningType
                ? options.planningType
                : allowedTypes
                    ? { in: allowedTypes }
                    : undefined;
        const activities = await this.prisma.activity.findMany({
            where: {
                userId,
                scheduledDate: { gte: dateFrom, lte: dateTo },
                plan: {
                    ...(planningTypeFilter ? { planningType: planningTypeFilter } : {}),
                },
            },
            select: {
                status: true,
                plan: { select: { planningType: true } },
            },
        });
        let pending = 0;
        let confirmed = 0;
        let inProgress = 0;
        let completed = 0;
        let missed = 0;
        let cancelled = 0;
        const byTypeMap = {};
        for (const act of activities) {
            const pt = act.plan.planningType;
            if (!byTypeMap[pt]) {
                byTypeMap[pt] = {
                    total: 0,
                    completed: 0,
                    missed: 0,
                    cancelled: 0,
                    completionPercentage: 0,
                };
            }
            byTypeMap[pt].total++;
            switch (act.status) {
                case client_1.ActivityStatus.PENDING:
                    pending++;
                    break;
                case client_1.ActivityStatus.CONFIRMED:
                    confirmed++;
                    break;
                case client_1.ActivityStatus.IN_PROGRESS:
                    inProgress++;
                    break;
                case client_1.ActivityStatus.COMPLETED:
                    completed++;
                    byTypeMap[pt].completed++;
                    break;
                case client_1.ActivityStatus.MISSED:
                    missed++;
                    byTypeMap[pt].missed++;
                    break;
                case client_1.ActivityStatus.CANCELLED:
                    cancelled++;
                    byTypeMap[pt].cancelled++;
                    break;
            }
        }
        for (const entry of Object.values(byTypeMap)) {
            const denom = entry.total - entry.cancelled;
            entry.completionPercentage =
                denom > 0 ? Math.round((entry.completed / denom) * 1000) / 10 : 0;
        }
        const total = activities.length;
        const denominator = total - cancelled;
        const completionPercentage = denominator > 0 ? Math.round((completed / denominator) * 1000) / 10 : 0;
        const goals = await this.prisma.goal.findMany({
            where: {
                userId,
                ...(planningTypeFilter ? { planningType: planningTypeFilter } : {}),
            },
            select: { completed: true },
        });
        return {
            dateFrom,
            dateTo,
            includedStatuses: [
                'PENDING',
                'CONFIRMED',
                'IN_PROGRESS',
                'COMPLETED',
                'MISSED',
            ],
            excludedFromDenominator: ['CANCELLED'],
            total,
            pending,
            confirmed,
            inProgress,
            completed,
            missed,
            cancelled,
            denominator,
            completionPercentage,
            byPlanningType: byTypeMap,
            goalsSummary: {
                total: goals.length,
                completed: goals.filter((g) => g.completed).length,
            },
        };
    }
};
exports.ProgressService = ProgressService;
exports.ProgressService = ProgressService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], ProgressService);
//# sourceMappingURL=progress.service.js.map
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
exports.GoalsService = void 0;
const common_1 = require("@nestjs/common");
const shared_1 = require("@myplane/shared");
const prisma_service_1 = require("../database/prisma.service");
let GoalsService = class GoalsService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async list(userId, query) {
        const where = {
            userId,
            ...(query.planningType ? { planningType: query.planningType } : {}),
            ...(query.planId ? { planId: query.planId } : {}),
            ...(query.completed !== undefined ? { completed: query.completed } : {}),
        };
        return this.prisma.goal.findMany({
            where,
            include: {
                plan: {
                    select: {
                        id: true,
                        title: true,
                        planningType: true,
                        periodKey: true,
                    },
                },
                parentGoal: { select: { id: true, title: true, planningType: true } },
                subGoals: {
                    select: {
                        id: true,
                        title: true,
                        completed: true,
                        planningType: true,
                    },
                },
                _count: { select: { activities: true, subGoals: true } },
            },
            orderBy: [{ completed: 'asc' }, { createdAt: 'desc' }],
        });
    }
    async validateParentGoal(userId, childId, childPlanningType, parentGoalId) {
        if (childId && parentGoalId === childId) {
            throw new common_1.BadRequestException({
                code: 'GOAL_SELF_PARENT',
                message: 'A goal cannot be its own parent.',
            });
        }
        const parent = await this.prisma.goal.findFirst({
            where: { id: parentGoalId, userId },
            select: { id: true, planningType: true, parentGoalId: true },
        });
        if (!parent) {
            throw new common_1.NotFoundException({
                code: 'PARENT_GOAL_NOT_FOUND',
                message: 'Parent goal not found',
            });
        }
        if (parent.planningType !== childPlanningType) {
            const expectedParentType = shared_1.GOAL_PARENT_PLANNING_TYPE[childPlanningType];
            if (!expectedParentType || parent.planningType !== expectedParentType) {
                throw new common_1.BadRequestException({
                    code: 'INVALID_GOAL_HIERARCHY',
                    message: `A ${childPlanningType} goal can only link to another ${childPlanningType} goal or a ${expectedParentType ?? 'higher-level'} goal.`,
                });
            }
        }
        if (childId) {
            const visited = new Set([childId, parent.id]);
            let cursor = parent.parentGoalId;
            let steps = 0;
            while (cursor && steps < 50) {
                if (visited.has(cursor)) {
                    throw new common_1.BadRequestException({
                        code: 'GOAL_CYCLE_DETECTED',
                        message: 'Circular parent-child goal relationship is not allowed.',
                    });
                }
                visited.add(cursor);
                const next = await this.prisma.goal.findFirst({
                    where: { id: cursor, userId },
                    select: { parentGoalId: true },
                });
                cursor = next?.parentGoalId ?? null;
                steps++;
            }
        }
    }
    async create(userId, dto) {
        if (dto.planId) {
            const plan = await this.prisma.plan.findFirst({
                where: { id: dto.planId, userId },
                select: { id: true, planningType: true },
            });
            if (!plan) {
                throw new common_1.NotFoundException({
                    code: 'PLAN_NOT_FOUND',
                    message: 'Associated plan not found',
                });
            }
            if (plan.planningType !== dto.planningType) {
                throw new common_1.BadRequestException({
                    code: 'GOAL_PLAN_TYPE_MISMATCH',
                    message: `Goal planningType (${dto.planningType}) must match plan planningType (${plan.planningType}).`,
                });
            }
        }
        if (dto.parentGoalId) {
            await this.validateParentGoal(userId, null, dto.planningType, dto.parentGoalId);
        }
        return this.prisma.goal.create({
            data: {
                userId,
                planId: dto.planId ?? null,
                planningType: dto.planningType,
                parentGoalId: dto.parentGoalId ?? null,
                title: dto.title.trim(),
                description: dto.description?.trim() || null,
                targetValue: dto.targetValue ?? null,
                currentValue: dto.currentValue ?? 0,
                unit: dto.unit?.trim() || null,
            },
            include: {
                plan: {
                    select: {
                        id: true,
                        title: true,
                        planningType: true,
                        periodKey: true,
                    },
                },
                parentGoal: { select: { id: true, title: true, planningType: true } },
            },
        });
    }
    async update(userId, id, dto) {
        const existing = await this.prisma.goal.findFirst({
            where: { id, userId },
        });
        if (!existing) {
            throw new common_1.NotFoundException({
                code: 'GOAL_NOT_FOUND',
                message: 'Goal not found',
            });
        }
        if (dto.parentGoalId) {
            await this.validateParentGoal(userId, id, existing.planningType, dto.parentGoalId);
        }
        const completedUpdate = dto.completed !== undefined
            ? {
                completed: dto.completed,
                completedAt: dto.completed ? new Date() : null,
            }
            : {};
        return this.prisma.goal.update({
            where: { id },
            data: {
                ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
                ...(dto.description !== undefined
                    ? { description: dto.description?.trim() || null }
                    : {}),
                ...(dto.parentGoalId !== undefined
                    ? { parentGoalId: dto.parentGoalId }
                    : {}),
                ...(dto.targetValue !== undefined
                    ? { targetValue: dto.targetValue }
                    : {}),
                ...(dto.currentValue !== undefined
                    ? { currentValue: dto.currentValue }
                    : {}),
                ...(dto.unit !== undefined ? { unit: dto.unit?.trim() || null } : {}),
                ...completedUpdate,
            },
            include: {
                plan: {
                    select: {
                        id: true,
                        title: true,
                        planningType: true,
                        periodKey: true,
                    },
                },
                parentGoal: { select: { id: true, title: true, planningType: true } },
                subGoals: { select: { id: true, title: true, completed: true } },
            },
        });
    }
    async remove(userId, id) {
        const existing = await this.prisma.goal.findFirst({
            where: { id, userId },
        });
        if (!existing) {
            throw new common_1.NotFoundException({
                code: 'GOAL_NOT_FOUND',
                message: 'Goal not found',
            });
        }
        await this.prisma.goal.delete({ where: { id } });
        return { deleted: true, id };
    }
};
exports.GoalsService = GoalsService;
exports.GoalsService = GoalsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], GoalsService);
//# sourceMappingURL=goals.service.js.map
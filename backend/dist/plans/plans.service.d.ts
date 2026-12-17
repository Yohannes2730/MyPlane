import { PlanningType } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { RemindersService } from '../reminders/reminders.service';
export declare class PlansService {
    private readonly prisma;
    private readonly remindersService;
    constructor(prisma: PrismaService, remindersService: RemindersService);
    list(userId: string, query: {
        planningType?: PlanningType;
        periodKey?: string;
        includeDisabled?: boolean;
        page: number;
        limit: number;
    }): Promise<{
        items: ({
            _count: {
                goals: number;
                activities: number;
            };
            activities: {
                status: import("@prisma/client").$Enums.ActivityStatus;
            }[];
        } & {
            id: string;
            userId: string;
            createdAt: Date;
            updatedAt: Date;
            planningType: import("@prisma/client").$Enums.PlanningType;
            periodKey: string;
            title: string;
            description: string | null;
            confirmedAt: Date | null;
            notes: string | null;
            priorities: string[];
            periodStart: Date;
            periodEnd: Date;
        })[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
    getById(userId: string, id: string): Promise<{
        confirmations: {
            id: string;
            userId: string;
            planId: string | null;
            activityId: string | null;
            confirmedAt: Date;
            entityType: import("@prisma/client").$Enums.ConfirmationEntityType;
            channel: string;
        }[];
        goals: ({
            parentGoal: {
                id: string;
                planningType: import("@prisma/client").$Enums.PlanningType;
                title: string;
            } | null;
            subGoals: {
                id: string;
                completed: boolean;
                title: string;
            }[];
        } & {
            id: string;
            userId: string;
            createdAt: Date;
            updatedAt: Date;
            planningType: import("@prisma/client").$Enums.PlanningType;
            planId: string | null;
            completed: boolean;
            title: string;
            description: string | null;
            completedAt: Date | null;
            parentGoalId: string | null;
            targetValue: number | null;
            currentValue: number | null;
            unit: string | null;
        })[];
        activities: ({
            category: {
                name: string;
                id: string;
                userId: string;
                createdAt: Date;
                updatedAt: Date;
                color: string;
            } | null;
            goal: {
                id: string;
                planningType: import("@prisma/client").$Enums.PlanningType;
                title: string;
            } | null;
        } & {
            id: string;
            userId: string;
            createdAt: Date;
            updatedAt: Date;
            planId: string;
            status: import("@prisma/client").$Enums.ActivityStatus;
            cancelledAt: Date | null;
            priority: import("@prisma/client").$Enums.PriorityLevel;
            categoryId: string | null;
            goalId: string | null;
            title: string;
            description: string | null;
            scheduledDate: string;
            startTime: string | null;
            endTime: string | null;
            startAt: Date | null;
            endAt: Date | null;
            deadlineAt: Date;
            remindersEnabled: boolean;
            reminderMinutes: number[];
            confirmedAt: Date | null;
            startedAt: Date | null;
            completedAt: Date | null;
            missedAt: Date | null;
        })[];
    } & {
        id: string;
        userId: string;
        createdAt: Date;
        updatedAt: Date;
        planningType: import("@prisma/client").$Enums.PlanningType;
        periodKey: string;
        title: string;
        description: string | null;
        confirmedAt: Date | null;
        notes: string | null;
        priorities: string[];
        periodStart: Date;
        periodEnd: Date;
    }>;
    create(userId: string, timezone: string, dto: {
        planningType: PlanningType;
        title: string;
        description?: string;
        notes?: string;
        priorities?: string[];
        periodKey: string;
    }): Promise<{
        _count: {
            goals: number;
            activities: number;
        };
    } & {
        id: string;
        userId: string;
        createdAt: Date;
        updatedAt: Date;
        planningType: import("@prisma/client").$Enums.PlanningType;
        periodKey: string;
        title: string;
        description: string | null;
        confirmedAt: Date | null;
        notes: string | null;
        priorities: string[];
        periodStart: Date;
        periodEnd: Date;
    }>;
    update(userId: string, timezone: string, id: string, dto: {
        title?: string;
        description?: string | null;
        notes?: string | null;
        priorities?: string[];
        periodKey?: string;
    }): Promise<{
        confirmations: {
            id: string;
            userId: string;
            planId: string | null;
            activityId: string | null;
            confirmedAt: Date;
            entityType: import("@prisma/client").$Enums.ConfirmationEntityType;
            channel: string;
        }[];
        goals: ({
            parentGoal: {
                id: string;
                planningType: import("@prisma/client").$Enums.PlanningType;
                title: string;
            } | null;
            subGoals: {
                id: string;
                completed: boolean;
                title: string;
            }[];
        } & {
            id: string;
            userId: string;
            createdAt: Date;
            updatedAt: Date;
            planningType: import("@prisma/client").$Enums.PlanningType;
            planId: string | null;
            completed: boolean;
            title: string;
            description: string | null;
            completedAt: Date | null;
            parentGoalId: string | null;
            targetValue: number | null;
            currentValue: number | null;
            unit: string | null;
        })[];
        activities: ({
            category: {
                name: string;
                id: string;
                userId: string;
                createdAt: Date;
                updatedAt: Date;
                color: string;
            } | null;
            goal: {
                id: string;
                planningType: import("@prisma/client").$Enums.PlanningType;
                title: string;
            } | null;
        } & {
            id: string;
            userId: string;
            createdAt: Date;
            updatedAt: Date;
            planId: string;
            status: import("@prisma/client").$Enums.ActivityStatus;
            cancelledAt: Date | null;
            priority: import("@prisma/client").$Enums.PriorityLevel;
            categoryId: string | null;
            goalId: string | null;
            title: string;
            description: string | null;
            scheduledDate: string;
            startTime: string | null;
            endTime: string | null;
            startAt: Date | null;
            endAt: Date | null;
            deadlineAt: Date;
            remindersEnabled: boolean;
            reminderMinutes: number[];
            confirmedAt: Date | null;
            startedAt: Date | null;
            completedAt: Date | null;
            missedAt: Date | null;
        })[];
    } & {
        id: string;
        userId: string;
        createdAt: Date;
        updatedAt: Date;
        planningType: import("@prisma/client").$Enums.PlanningType;
        periodKey: string;
        title: string;
        description: string | null;
        confirmedAt: Date | null;
        notes: string | null;
        priorities: string[];
        periodStart: Date;
        periodEnd: Date;
    }>;
    confirm(userId: string, id: string, channel?: string): Promise<{
        id: string;
        userId: string;
        createdAt: Date;
        updatedAt: Date;
        planningType: import("@prisma/client").$Enums.PlanningType;
        periodKey: string;
        title: string;
        description: string | null;
        confirmedAt: Date | null;
        notes: string | null;
        priorities: string[];
        periodStart: Date;
        periodEnd: Date;
    }>;
    remove(userId: string, id: string): Promise<{
        deleted: boolean;
        id: string;
    }>;
}

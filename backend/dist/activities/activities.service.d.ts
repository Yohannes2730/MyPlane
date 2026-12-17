import { ActivityStatus, PriorityLevel } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { RemindersService } from '../reminders/reminders.service';
export declare class ActivitiesService {
    private readonly prisma;
    private readonly remindersService;
    constructor(prisma: PrismaService, remindersService: RemindersService);
    private validateAssociations;
    list(userId: string, query: {
        planId?: string;
        status?: ActivityStatus;
        dateFrom?: string;
        dateTo?: string;
        overdue?: boolean;
        includeDisabled?: boolean;
        page: number;
        limit: number;
    }): Promise<{
        items: ({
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
            plan: {
                id: string;
                planningType: import("@prisma/client").$Enums.PlanningType;
                periodKey: string;
                title: string;
            };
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
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
    getById(userId: string, id: string): Promise<{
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
        plan: {
            id: string;
            planningType: import("@prisma/client").$Enums.PlanningType;
            periodKey: string;
            title: string;
        };
        confirmations: {
            id: string;
            userId: string;
            planId: string | null;
            activityId: string | null;
            confirmedAt: Date;
            entityType: import("@prisma/client").$Enums.ConfirmationEntityType;
            channel: string;
        }[];
        reminders: {
            id: string;
            userId: string;
            timezone: string;
            createdAt: Date;
            updatedAt: Date;
            planningType: import("@prisma/client").$Enums.PlanningType;
            kind: import("@prisma/client").$Enums.ReminderKind;
            periodKey: string | null;
            planId: string | null;
            activityId: string | null;
            offsetLabel: string;
            scheduledFor: Date;
            localWallTime: string;
            status: import("@prisma/client").$Enums.ReminderStatus;
            bullJobId: string | null;
            dedupeKey: string;
            attempts: number;
            lastError: string | null;
            sentAt: Date | null;
            cancelledAt: Date | null;
        }[];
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
    }>;
    create(userId: string, timezone: string, dto: {
        planId: string;
        categoryId?: string;
        goalId?: string;
        title: string;
        description?: string;
        scheduledDate: string;
        startTime?: string;
        endTime?: string;
        priority?: PriorityLevel;
        remindersEnabled?: boolean;
        reminderMinutes?: number[];
    }): Promise<{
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
        plan: {
            id: string;
            planningType: import("@prisma/client").$Enums.PlanningType;
            periodKey: string;
            title: string;
        };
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
    }>;
    update(userId: string, timezone: string, id: string, dto: {
        title?: string;
        description?: string | null;
        categoryId?: string | null;
        goalId?: string | null;
        priority?: PriorityLevel;
        remindersEnabled?: boolean;
        reminderMinutes?: number[];
        scheduledDate?: string;
        startTime?: string | null;
        endTime?: string | null;
    }): Promise<{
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
        plan: {
            id: string;
            planningType: import("@prisma/client").$Enums.PlanningType;
            periodKey: string;
            title: string;
        };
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
    }>;
    reschedule(userId: string, timezone: string, id: string, dto: {
        scheduledDate: string;
        startTime?: string | null;
        endTime?: string | null;
    }): Promise<{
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
        plan: {
            id: string;
            planningType: import("@prisma/client").$Enums.PlanningType;
            periodKey: string;
            title: string;
        };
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
    }>;
    confirm(userId: string, id: string, channel?: string): Promise<{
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
        plan: {
            id: string;
            planningType: import("@prisma/client").$Enums.PlanningType;
            periodKey: string;
            title: string;
        };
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
    }>;
    start(userId: string, id: string): Promise<{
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
        plan: {
            id: string;
            planningType: import("@prisma/client").$Enums.PlanningType;
            periodKey: string;
            title: string;
        };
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
    }>;
    complete(userId: string, id: string): Promise<{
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
        plan: {
            id: string;
            planningType: import("@prisma/client").$Enums.PlanningType;
            periodKey: string;
            title: string;
        };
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
    }>;
    cancel(userId: string, id: string): Promise<{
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
        plan: {
            id: string;
            planningType: import("@prisma/client").$Enums.PlanningType;
            periodKey: string;
            title: string;
        };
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
    }>;
    reopen(userId: string, id: string): Promise<{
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
        plan: {
            id: string;
            planningType: import("@prisma/client").$Enums.PlanningType;
            periodKey: string;
            title: string;
        };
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
    }>;
    remove(userId: string, id: string): Promise<{
        deleted: boolean;
        id: string;
    }>;
}

import { z } from 'zod';
import { type AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { ActivitiesService } from './activities.service';
declare const listActivitiesQuerySchema: z.ZodObject<{
    planId: z.ZodOptional<z.ZodString>;
    status: z.ZodOptional<z.ZodEnum<{
        PENDING: "PENDING";
        CONFIRMED: "CONFIRMED";
        IN_PROGRESS: "IN_PROGRESS";
        COMPLETED: "COMPLETED";
        MISSED: "MISSED";
        CANCELLED: "CANCELLED";
    }>>;
    dateFrom: z.ZodOptional<z.ZodString>;
    dateTo: z.ZodOptional<z.ZodString>;
    overdue: z.ZodPipe<z.ZodOptional<z.ZodEnum<{
        true: "true";
        false: "false";
    }>>, z.ZodTransform<boolean, "true" | "false" | undefined>>;
    includeDisabled: z.ZodPipe<z.ZodOptional<z.ZodEnum<{
        true: "true";
        false: "false";
    }>>, z.ZodTransform<boolean, "true" | "false" | undefined>>;
    page: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
}, z.core.$strip>;
declare const createActivitySchema: z.ZodObject<{
    planId: z.ZodString;
    categoryId: z.ZodOptional<z.ZodString>;
    goalId: z.ZodOptional<z.ZodString>;
    title: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
    scheduledDate: z.ZodString;
    startTime: z.ZodOptional<z.ZodString>;
    endTime: z.ZodOptional<z.ZodString>;
    priority: z.ZodOptional<z.ZodEnum<{
        LOW: "LOW";
        MEDIUM: "MEDIUM";
        HIGH: "HIGH";
        URGENT: "URGENT";
    }>>;
    remindersEnabled: z.ZodOptional<z.ZodBoolean>;
    reminderMinutes: z.ZodOptional<z.ZodArray<z.ZodNumber>>;
}, z.core.$strip>;
declare const updateActivitySchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    categoryId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    goalId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    priority: z.ZodOptional<z.ZodEnum<{
        LOW: "LOW";
        MEDIUM: "MEDIUM";
        HIGH: "HIGH";
        URGENT: "URGENT";
    }>>;
    remindersEnabled: z.ZodOptional<z.ZodBoolean>;
    reminderMinutes: z.ZodOptional<z.ZodArray<z.ZodNumber>>;
    scheduledDate: z.ZodOptional<z.ZodString>;
    startTime: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    endTime: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
declare const rescheduleActivitySchema: z.ZodObject<{
    scheduledDate: z.ZodString;
    startTime: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    endTime: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
export declare class ActivitiesController {
    private readonly service;
    constructor(service: ActivitiesService);
    list(user: AuthenticatedUser, query: z.infer<typeof listActivitiesQuerySchema>): Promise<{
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
    getById(user: AuthenticatedUser, id: string): Promise<{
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
    create(user: AuthenticatedUser, body: z.infer<typeof createActivitySchema>): Promise<{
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
    update(user: AuthenticatedUser, id: string, body: z.infer<typeof updateActivitySchema>): Promise<{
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
    reschedule(user: AuthenticatedUser, id: string, body: z.infer<typeof rescheduleActivitySchema>): Promise<{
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
    confirm(user: AuthenticatedUser, id: string): Promise<{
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
    start(user: AuthenticatedUser, id: string): Promise<{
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
    complete(user: AuthenticatedUser, id: string): Promise<{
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
    cancel(user: AuthenticatedUser, id: string): Promise<{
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
    reopen(user: AuthenticatedUser, id: string): Promise<{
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
    remove(user: AuthenticatedUser, id: string): Promise<{
        deleted: boolean;
        id: string;
    }>;
}
export {};

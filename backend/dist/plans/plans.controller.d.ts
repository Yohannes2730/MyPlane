import { z } from 'zod';
import { type AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { PlansService } from './plans.service';
declare const listPlansQuerySchema: z.ZodObject<{
    planningType: z.ZodOptional<z.ZodEnum<{
        DAILY: "DAILY";
        WEEKLY: "WEEKLY";
        MONTHLY: "MONTHLY";
        ANNUAL: "ANNUAL";
    }>>;
    periodKey: z.ZodOptional<z.ZodString>;
    includeDisabled: z.ZodPipe<z.ZodOptional<z.ZodEnum<{
        true: "true";
        false: "false";
    }>>, z.ZodTransform<boolean, "true" | "false" | undefined>>;
    page: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
}, z.core.$strip>;
declare const createPlanSchema: z.ZodObject<{
    planningType: z.ZodEnum<{
        DAILY: "DAILY";
        WEEKLY: "WEEKLY";
        MONTHLY: "MONTHLY";
        ANNUAL: "ANNUAL";
    }>;
    title: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
    notes: z.ZodOptional<z.ZodString>;
    priorities: z.ZodOptional<z.ZodArray<z.ZodString>>;
    periodKey: z.ZodString;
}, z.core.$strip>;
declare const updatePlanSchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    notes: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    priorities: z.ZodOptional<z.ZodArray<z.ZodString>>;
    periodKey: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare class PlansController {
    private readonly plansService;
    constructor(plansService: PlansService);
    list(user: AuthenticatedUser, query: z.infer<typeof listPlansQuerySchema>): Promise<{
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
    getById(user: AuthenticatedUser, id: string): Promise<{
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
    create(user: AuthenticatedUser, body: z.infer<typeof createPlanSchema>): Promise<{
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
    update(user: AuthenticatedUser, id: string, body: z.infer<typeof updatePlanSchema>): Promise<{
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
    confirm(user: AuthenticatedUser, id: string): Promise<{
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
    remove(user: AuthenticatedUser, id: string): Promise<{
        deleted: boolean;
        id: string;
    }>;
}
export {};

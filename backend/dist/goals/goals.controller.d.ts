import { z } from 'zod';
import { type AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { GoalsService } from './goals.service';
declare const listGoalsQuerySchema: z.ZodObject<{
    planningType: z.ZodOptional<z.ZodEnum<{
        DAILY: "DAILY";
        WEEKLY: "WEEKLY";
        MONTHLY: "MONTHLY";
        ANNUAL: "ANNUAL";
    }>>;
    planId: z.ZodOptional<z.ZodString>;
    completed: z.ZodPipe<z.ZodOptional<z.ZodEnum<{
        true: "true";
        false: "false";
    }>>, z.ZodTransform<boolean | undefined, "true" | "false" | undefined>>;
}, z.core.$strip>;
declare const createGoalSchema: z.ZodObject<{
    planId: z.ZodOptional<z.ZodString>;
    planningType: z.ZodEnum<{
        DAILY: "DAILY";
        WEEKLY: "WEEKLY";
        MONTHLY: "MONTHLY";
        ANNUAL: "ANNUAL";
    }>;
    parentGoalId: z.ZodOptional<z.ZodString>;
    title: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
    targetValue: z.ZodOptional<z.ZodNumber>;
    currentValue: z.ZodOptional<z.ZodNumber>;
    unit: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
declare const updateGoalSchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    parentGoalId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    targetValue: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    currentValue: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    unit: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    completed: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strip>;
export declare class GoalsController {
    private readonly goalsService;
    constructor(goalsService: GoalsService);
    list(user: AuthenticatedUser, query: z.infer<typeof listGoalsQuerySchema>): Promise<({
        plan: {
            id: string;
            planningType: import("@prisma/client").$Enums.PlanningType;
            periodKey: string;
            title: string;
        } | null;
        _count: {
            activities: number;
            subGoals: number;
        };
        parentGoal: {
            id: string;
            planningType: import("@prisma/client").$Enums.PlanningType;
            title: string;
        } | null;
        subGoals: {
            id: string;
            planningType: import("@prisma/client").$Enums.PlanningType;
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
    })[]>;
    create(user: AuthenticatedUser, body: z.infer<typeof createGoalSchema>): Promise<{
        plan: {
            id: string;
            planningType: import("@prisma/client").$Enums.PlanningType;
            periodKey: string;
            title: string;
        } | null;
        parentGoal: {
            id: string;
            planningType: import("@prisma/client").$Enums.PlanningType;
            title: string;
        } | null;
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
    }>;
    update(user: AuthenticatedUser, id: string, body: z.infer<typeof updateGoalSchema>): Promise<{
        plan: {
            id: string;
            planningType: import("@prisma/client").$Enums.PlanningType;
            periodKey: string;
            title: string;
        } | null;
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
    }>;
    remove(user: AuthenticatedUser, id: string): Promise<{
        deleted: boolean;
        id: string;
    }>;
}
export {};

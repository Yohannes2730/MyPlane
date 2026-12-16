import { PlanningType } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
export declare class GoalsService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    list(userId: string, query: {
        planningType?: PlanningType;
        planId?: string;
        completed?: boolean;
    }): Promise<({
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
            title: string;
            completed: boolean;
        }[];
    } & {
        id: string;
        userId: string;
        planningType: import("@prisma/client").$Enums.PlanningType;
        planId: string | null;
        createdAt: Date;
        updatedAt: Date;
        title: string;
        description: string | null;
        completedAt: Date | null;
        completed: boolean;
        parentGoalId: string | null;
        targetValue: number | null;
        currentValue: number | null;
        unit: string | null;
    })[]>;
    private validateParentGoal;
    create(userId: string, dto: {
        planId?: string;
        planningType: PlanningType;
        parentGoalId?: string;
        title: string;
        description?: string;
        targetValue?: number;
        currentValue?: number;
        unit?: string;
    }): Promise<{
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
        planningType: import("@prisma/client").$Enums.PlanningType;
        planId: string | null;
        createdAt: Date;
        updatedAt: Date;
        title: string;
        description: string | null;
        completedAt: Date | null;
        completed: boolean;
        parentGoalId: string | null;
        targetValue: number | null;
        currentValue: number | null;
        unit: string | null;
    }>;
    update(userId: string, id: string, dto: {
        title?: string;
        description?: string | null;
        parentGoalId?: string | null;
        targetValue?: number | null;
        currentValue?: number | null;
        unit?: string | null;
        completed?: boolean;
    }): Promise<{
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
            title: string;
            completed: boolean;
        }[];
    } & {
        id: string;
        userId: string;
        planningType: import("@prisma/client").$Enums.PlanningType;
        planId: string | null;
        createdAt: Date;
        updatedAt: Date;
        title: string;
        description: string | null;
        completedAt: Date | null;
        completed: boolean;
        parentGoalId: string | null;
        targetValue: number | null;
        currentValue: number | null;
        unit: string | null;
    }>;
    remove(userId: string, id: string): Promise<{
        deleted: boolean;
        id: string;
    }>;
}

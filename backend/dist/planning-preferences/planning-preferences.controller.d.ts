import { PlanningType } from '@prisma/client';
import { z } from 'zod';
import { type AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { PlanningPreferencesService } from './planning-preferences.service';
declare const updatePrefsSchema: z.ZodObject<{
    preferences: z.ZodArray<z.ZodObject<{
        planningType: z.ZodEnum<{
            DAILY: "DAILY";
            WEEKLY: "WEEKLY";
            MONTHLY: "MONTHLY";
            ANNUAL: "ANNUAL";
        }>;
        enabled: z.ZodBoolean;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare class PlanningPreferencesController {
    private readonly service;
    constructor(service: PlanningPreferencesService);
    list(user: AuthenticatedUser): Promise<{
        planningType: import("@prisma/client").$Enums.PlanningType;
        enabled: boolean;
        planCount: number;
        updatedAt: Date;
    }[]>;
    update(user: AuthenticatedUser, body: z.infer<typeof updatePrefsSchema>): Promise<{
        planningType: import("@prisma/client").$Enums.PlanningType;
        enabled: boolean;
        planCount: number;
        updatedAt: Date;
    }[]>;
    preserved(user: AuthenticatedUser, planningType: PlanningType): Promise<{
        planningType: import("@prisma/client").$Enums.PlanningType;
        enabled: boolean;
        plans: ({
            _count: {
                goals: number;
                activities: number;
            };
            goals: {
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
            }[];
            activities: {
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
    }>;
}
export {};

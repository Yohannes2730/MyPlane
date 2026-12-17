import { z } from 'zod';
import { type AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { CalendarService } from './calendar.service';
declare const calendarQuerySchema: z.ZodObject<{
    view: z.ZodDefault<z.ZodEnum<{
        daily: "daily";
        weekly: "weekly";
        monthly: "monthly";
        annual: "annual";
    }>>;
    date: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare class CalendarController {
    private readonly service;
    constructor(service: CalendarService);
    getCalendar(user: AuthenticatedUser, query: z.infer<typeof calendarQuerySchema>): Promise<{
        view: import("./calendar.service").CalendarView;
        timezone: string;
        anchorDate: string;
        dateFrom: string;
        dateTo: string;
        enabledPlanningTypes: import("@prisma/client").$Enums.PlanningType[];
        plans: ({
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
    }>;
}
export {};

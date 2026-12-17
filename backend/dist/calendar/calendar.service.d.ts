import { PrismaService } from '../database/prisma.service';
export type CalendarView = 'daily' | 'weekly' | 'monthly' | 'annual';
export declare class CalendarService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    getCalendarData(userId: string, timezone: string, view: CalendarView, anchorDateStr?: string): Promise<{
        view: CalendarView;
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

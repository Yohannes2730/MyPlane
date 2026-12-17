import { PrismaService } from '../database/prisma.service';
import { ProgressService } from '../progress/progress.service';
export declare class DashboardService {
    private readonly prisma;
    private readonly progressService;
    constructor(prisma: PrismaService, progressService: ProgressService);
    getOverview(userId: string, timezone: string): Promise<{
        today: string;
        timezone: string;
        enabledPlanningTypes: import("@prisma/client").$Enums.PlanningType[];
        unreadNotificationsCount: number;
        todayActivities: ({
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
        upcomingActivities: ({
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
        overdueActivities: ({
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
        pendingConfirmations: {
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
            plans: {
                id: string;
                planningType: import("@prisma/client").$Enums.PlanningType;
                periodKey: string;
                title: string;
                periodStart: Date;
                periodEnd: Date;
            }[];
        };
        upcomingReminders: ({
            activity: {
                id: string;
                title: string;
                scheduledDate: string;
                startTime: string | null;
            } | null;
            plan: {
                id: string;
                planningType: import("@prisma/client").$Enums.PlanningType;
                periodKey: string;
                title: string;
            } | null;
        } & {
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
        })[];
        completedActivities: ({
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
        progress: import("@myplane/shared").ProgressSummary & {
            byPlanningType: Record<string, {
                total: number;
                completed: number;
                missed: number;
                cancelled: number;
                completionPercentage: number;
            }>;
            goalsSummary: {
                total: number;
                completed: number;
            };
        };
    }>;
}

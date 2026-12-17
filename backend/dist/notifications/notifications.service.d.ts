import { ConfigService } from '@nestjs/config';
import { ActivitiesService } from '../activities/activities.service';
import { PrismaService } from '../database/prisma.service';
import { PlansService } from '../plans/plans.service';
export declare class NotificationsService {
    private readonly prisma;
    private readonly config;
    private readonly activitiesService;
    private readonly plansService;
    constructor(prisma: PrismaService, config: ConfigService, activitiesService: ActivitiesService, plansService: PlansService);
    list(userId: string, unreadOnly?: boolean, page?: number, limit?: number): Promise<{
        items: ({
            deliveries: {
                error: string | null;
                status: string;
                channel: import("@prisma/client").$Enums.NotificationChannel;
                deliveredAt: Date | null;
            }[];
        } & {
            locale: string;
            params: import("@prisma/client/runtime/library").JsonValue;
            id: string;
            userId: string;
            createdAt: Date;
            planId: string | null;
            activityId: string | null;
            readAt: Date | null;
            reminderId: string | null;
            titleKey: string;
            bodyKey: string;
            renderedTitle: string;
            renderedBody: string;
            actions: import("@prisma/client/runtime/library").JsonValue;
        })[];
        total: number;
        unreadCount: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
    markRead(userId: string, id: string): Promise<{
        locale: string;
        params: import("@prisma/client/runtime/library").JsonValue;
        id: string;
        userId: string;
        createdAt: Date;
        planId: string | null;
        activityId: string | null;
        readAt: Date | null;
        reminderId: string | null;
        titleKey: string;
        bodyKey: string;
        renderedTitle: string;
        renderedBody: string;
        actions: import("@prisma/client/runtime/library").JsonValue;
    }>;
    markAllRead(userId: string): Promise<{
        updatedCount: number;
    }>;
    performAction(userId: string, id: string, action: 'CONFIRM' | 'MARK_COMPLETED'): Promise<{
        action: "CONFIRM";
        entityType: string;
        activity: {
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
        };
        plan?: undefined;
    } | {
        action: "CONFIRM";
        entityType: string;
        plan: {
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
        };
        activity?: undefined;
    } | {
        action: "MARK_COMPLETED";
        entityType: string;
        activity: {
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
        };
        plan?: undefined;
    }>;
    getVapidPublicKey(): {
        configured: boolean;
        publicKey: string;
    };
    subscribePush(userId: string, dto: {
        endpoint: string;
        keys: {
            p256dh: string;
            auth: string;
        };
        userAgent?: string;
    }): Promise<{
        id: string;
        userId: string;
        createdAt: Date;
        updatedAt: Date;
        userAgent: string | null;
        endpoint: string;
        p256dh: string;
        auth: string;
    }>;
    listPushSubscriptions(userId: string): Promise<{
        id: string;
        createdAt: Date;
        userAgent: string | null;
        endpoint: string;
    }[]>;
    unsubscribePush(userId: string, endpoint: string): Promise<{
        unsubscribed: boolean;
    }>;
}

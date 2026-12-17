import { z } from 'zod';
import { type AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { NotificationsService } from './notifications.service';
declare const listNotificationsQuerySchema: z.ZodObject<{
    unreadOnly: z.ZodPipe<z.ZodOptional<z.ZodEnum<{
        true: "true";
        false: "false";
    }>>, z.ZodTransform<boolean, "true" | "false" | undefined>>;
    page: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
}, z.core.$strip>;
declare const actionBodySchema: z.ZodObject<{
    action: z.ZodEnum<{
        CONFIRM: "CONFIRM";
        MARK_COMPLETED: "MARK_COMPLETED";
    }>;
}, z.core.$strip>;
declare const subscribePushSchema: z.ZodObject<{
    endpoint: z.ZodString;
    keys: z.ZodObject<{
        p256dh: z.ZodString;
        auth: z.ZodString;
    }, z.core.$strip>;
    userAgent: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
declare const unsubscribePushSchema: z.ZodObject<{
    endpoint: z.ZodString;
}, z.core.$strip>;
export declare class NotificationsController {
    private readonly service;
    constructor(service: NotificationsService);
    list(user: AuthenticatedUser, query: z.infer<typeof listNotificationsQuerySchema>): Promise<{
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
    markAllRead(user: AuthenticatedUser): Promise<{
        updatedCount: number;
    }>;
    markRead(user: AuthenticatedUser, id: string): Promise<{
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
    performAction(user: AuthenticatedUser, id: string, body: z.infer<typeof actionBodySchema>): Promise<{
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
    listPushSubscriptions(user: AuthenticatedUser): Promise<{
        id: string;
        createdAt: Date;
        userAgent: string | null;
        endpoint: string;
    }[]>;
    subscribePush(user: AuthenticatedUser, body: z.infer<typeof subscribePushSchema>): Promise<{
        id: string;
        userId: string;
        createdAt: Date;
        updatedAt: Date;
        userAgent: string | null;
        endpoint: string;
        p256dh: string;
        auth: string;
    }>;
    unsubscribePush(user: AuthenticatedUser, body: z.infer<typeof unsubscribePushSchema>): Promise<{
        unsubscribed: boolean;
    }>;
}
export {};

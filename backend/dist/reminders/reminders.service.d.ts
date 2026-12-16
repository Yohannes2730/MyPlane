import { PlanningType, ReminderStatus } from '@prisma/client';
import type { Queue } from 'bullmq';
import { PrismaService } from '../database/prisma.service';
export interface ReminderJobPayload {
    reminderId: string;
    userId: string;
}
export interface ActivityDeadlineJobPayload {
    activityId: string;
    userId: string;
    deadlineAtIso: string;
}
export declare class RemindersService {
    private readonly prisma;
    private readonly remindersQueue;
    private readonly deadlinesQueue;
    private readonly logger;
    constructor(prisma: PrismaService, remindersQueue: Queue<ReminderJobPayload>, deadlinesQueue: Queue<ActivityDeadlineJobPayload>);
    private safeRemoveJob;
    private getUserProfileConfig;
    private isPlanningTypeEnabled;
    cancelRemindersByWhere(where: {
        userId?: string;
        activityId?: string;
        planId?: string;
        planningType?: PlanningType;
        periodKey?: string;
    }): Promise<void>;
    cancelActivityDeadline(activityId: string, deadlineAt?: Date): Promise<void>;
    syncActivityRemindersAndDeadline(activityId: string): Promise<void>;
    syncPeriodRemindersForUserPeriod(userId: string, planningType: PlanningType, periodKey: string): Promise<void>;
    pausePlanningTypeReminders(userId: string, planningType: PlanningType): Promise<void>;
    resumePlanningTypeReminders(userId: string, planningType: PlanningType): Promise<void>;
    recalculateForUser(userId: string, newTimezone?: string): Promise<void>;
    listUserReminders(userId: string, status?: ReminderStatus, limit?: number): Promise<({
        plan: {
            id: string;
            planningType: import("@prisma/client").$Enums.PlanningType;
            periodKey: string;
            title: string;
        } | null;
        activity: {
            id: string;
            status: import("@prisma/client").$Enums.ActivityStatus;
            title: string;
            scheduledDate: string;
            startTime: string | null;
        } | null;
    } & {
        id: string;
        userId: string;
        kind: import("@prisma/client").$Enums.ReminderKind;
        planningType: import("@prisma/client").$Enums.PlanningType;
        periodKey: string | null;
        planId: string | null;
        activityId: string | null;
        offsetLabel: string;
        scheduledFor: Date;
        localWallTime: string;
        timezone: string;
        status: import("@prisma/client").$Enums.ReminderStatus;
        bullJobId: string | null;
        dedupeKey: string;
        attempts: number;
        lastError: string | null;
        sentAt: Date | null;
        cancelledAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
    })[]>;
}

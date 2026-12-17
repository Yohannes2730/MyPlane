import { z } from 'zod';
import { type AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { RemindersService } from './reminders.service';
declare const listRemindersQuerySchema: z.ZodObject<{
    status: z.ZodOptional<z.ZodEnum<{
        PENDING: "PENDING";
        SENT: "SENT";
        CANCELLED: "CANCELLED";
        FAILED: "FAILED";
    }>>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
}, z.core.$strip>;
export declare class RemindersController {
    private readonly remindersService;
    constructor(remindersService: RemindersService);
    list(user: AuthenticatedUser, query: z.infer<typeof listRemindersQuerySchema>): Promise<({
        activity: {
            id: string;
            status: import("@prisma/client").$Enums.ActivityStatus;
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
    })[]>;
}
export {};

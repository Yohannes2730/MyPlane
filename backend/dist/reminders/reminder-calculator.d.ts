import { PlanningType, ReminderKind } from '@prisma/client';
export interface ComputedReminderSlot {
    kind: ReminderKind;
    planningType: PlanningType;
    periodKey: string;
    offsetLabel: string;
    scheduledFor: Date;
    localWallTime: string;
    timezone: string;
    dedupeKey: string;
}
export interface ReminderProfileConfig {
    timezone: string;
    dailyRemindersEnabled: boolean;
    dailyReminderMinutes: number[];
    weeklyRemindersEnabled: boolean;
    weeklyPrepTime: string;
    weeklyStartTime: string;
    monthlyRemindersEnabled: boolean;
    monthlyPrepDays: number[];
    monthlyPrepTime: string;
    monthlyStartTime: string;
    annualRemindersEnabled: boolean;
    annualPrepMonths: number;
    annualPrepDays: number[];
    annualPrepTime: string;
    annualStartTime: string;
}
export declare function computeDailyActivityReminderSlots(params: {
    userId: string;
    activityId: string;
    scheduledDate: string;
    startTime: string | null;
    remindersEnabled: boolean;
    activityReminderMinutes: number[];
    profile: ReminderProfileConfig;
    now?: Date;
}): ComputedReminderSlot[];
export declare function computePeriodReminderSlots(params: {
    userId: string;
    planningType: PlanningType;
    periodKey: string;
    profile: ReminderProfileConfig;
    now?: Date;
}): ComputedReminderSlot[];

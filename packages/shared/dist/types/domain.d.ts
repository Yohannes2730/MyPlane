export declare const PLANNING_TYPES: readonly ["DAILY", "WEEKLY", "MONTHLY", "ANNUAL"];
export type PlanningType = (typeof PLANNING_TYPES)[number];
export declare const ACTIVITY_STATUSES: readonly ["PENDING", "CONFIRMED", "IN_PROGRESS", "COMPLETED", "MISSED", "CANCELLED"];
export type ActivityStatus = (typeof ACTIVITY_STATUSES)[number];
export declare const PRIORITY_LEVELS: readonly ["LOW", "MEDIUM", "HIGH", "URGENT"];
export type PriorityLevel = (typeof PRIORITY_LEVELS)[number];
export declare const NOTIFICATION_CHANNELS: readonly ["IN_APP", "PUSH", "EMAIL"];
export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];
export declare const REMINDER_KINDS: readonly ["DAILY_ACTIVITY", "WEEKLY_PREP", "WEEKLY_START", "MONTHLY_PREP", "MONTHLY_START", "ANNUAL_PREP", "ANNUAL_START"];
export type ReminderKind = (typeof REMINDER_KINDS)[number];
export declare const REMINDER_STATUSES: readonly ["PENDING", "SENT", "CANCELLED", "FAILED"];
export type ReminderStatus = (typeof REMINDER_STATUSES)[number];
export declare const USER_ROLES: readonly ["USER", "ADMIN"];
export type UserRole = (typeof USER_ROLES)[number];
export declare const SUPPORTED_LOCALES: readonly ["en", "am"];
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];
export declare const DEFAULT_LOCALE: SupportedLocale;
export declare const DEFAULT_TIMEZONE = "UTC";
export interface NotificationActionPayload {
    action: 'CONFIRM' | 'REVIEW_PLAN' | 'OPEN_ACTIVITY' | 'MARK_COMPLETED';
    labelKey: string;
    targetUrl: string;
    planId?: string;
    activityId?: string;
}
export interface ProgressSummary {
    dateFrom: string;
    dateTo: string;
    includedStatuses: ActivityStatus[];
    excludedFromDenominator: ActivityStatus[];
    total: number;
    pending: number;
    confirmed: number;
    inProgress: number;
    completed: number;
    missed: number;
    cancelled: number;
    denominator: number;
    completionPercentage: number;
}

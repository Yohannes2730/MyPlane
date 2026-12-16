export const PLANNING_TYPES = ['DAILY', 'WEEKLY', 'MONTHLY', 'ANNUAL'] as const;
export type PlanningType = (typeof PLANNING_TYPES)[number];

export const ACTIVITY_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'MISSED',
  'CANCELLED',
] as const;
export type ActivityStatus = (typeof ACTIVITY_STATUSES)[number];

export const PRIORITY_LEVELS = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;
export type PriorityLevel = (typeof PRIORITY_LEVELS)[number];

export const NOTIFICATION_CHANNELS = ['IN_APP', 'PUSH', 'EMAIL'] as const;
export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];

export const REMINDER_KINDS = [
  'DAILY_ACTIVITY',
  'WEEKLY_PREP',
  'WEEKLY_START',
  'MONTHLY_PREP',
  'MONTHLY_START',
  'ANNUAL_PREP',
  'ANNUAL_START',
] as const;
export type ReminderKind = (typeof REMINDER_KINDS)[number];

export const REMINDER_STATUSES = [
  'PENDING',
  'SENT',
  'CANCELLED',
  'FAILED',
] as const;
export type ReminderStatus = (typeof REMINDER_STATUSES)[number];

export const USER_ROLES = ['USER', 'ADMIN'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const SUPPORTED_LOCALES = ['en', 'am'] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: SupportedLocale = 'en';
export const DEFAULT_TIMEZONE = 'UTC';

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

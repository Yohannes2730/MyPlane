import type { ActivityStatus, PlanningType } from '../types/domain';
export declare const DEFAULT_DAILY_REMINDER_MINUTES: readonly [10, 5, 1];
export declare const DEFAULT_WEEKLY_PREP_TIME = "09:00";
export declare const DEFAULT_WEEKLY_START_TIME = "06:00";
export declare const DEFAULT_MONTHLY_PREP_DAYS: readonly [7, 3, 1];
export declare const DEFAULT_MONTHLY_PREP_TIME = "09:00";
export declare const DEFAULT_MONTHLY_START_TIME = "06:00";
export declare const DEFAULT_ANNUAL_PREP_MONTHS = 1;
export declare const DEFAULT_ANNUAL_PREP_DAYS: readonly [7, 3, 1];
export declare const DEFAULT_ANNUAL_PREP_TIME = "09:00";
export declare const DEFAULT_ANNUAL_START_TIME = "06:00";
export declare const WEEK_START_DAY = 1;
export declare const ALLOWED_ACTIVITY_TRANSITIONS: Record<ActivityStatus, readonly ActivityStatus[]>;
export declare function isLegalActivityTransition(from: ActivityStatus, to: ActivityStatus): boolean;
/**
 * FR-017: Legal goal-association hierarchy:
 * - DAILY activity -> WEEKLY goal
 * - WEEKLY goal -> MONTHLY goal
 * - MONTHLY goal -> ANNUAL goal
 */
export declare const GOAL_PARENT_PLANNING_TYPE: Partial<Record<PlanningType, PlanningType>>;
export declare const ACTIVITY_GOAL_PLANNING_TYPE: Partial<Record<PlanningType, PlanningType>>;
export declare const BULLMQ_QUEUES: {
    readonly REMINDERS: "myplane-reminders";
    readonly ACTIVITY_DEADLINES: "myplane-activity-deadlines";
};

import type { ActivityStatus, PlanningType } from '../types/domain';

export const DEFAULT_DAILY_REMINDER_MINUTES = [10, 5, 1] as const;

export const DEFAULT_WEEKLY_PREP_TIME = '09:00'; // Sunday 9:00 AM local
export const DEFAULT_WEEKLY_START_TIME = '06:00'; // Monday 6:00 AM local

export const DEFAULT_MONTHLY_PREP_DAYS = [7, 3, 1] as const;
export const DEFAULT_MONTHLY_PREP_TIME = '09:00';
export const DEFAULT_MONTHLY_START_TIME = '06:00';

export const DEFAULT_ANNUAL_PREP_MONTHS = 1;
export const DEFAULT_ANNUAL_PREP_DAYS = [7, 3, 1] as const;
export const DEFAULT_ANNUAL_PREP_TIME = '09:00';
export const DEFAULT_ANNUAL_START_TIME = '06:00';

export const WEEK_START_DAY = 1; // Monday (ISO weekday 1, FR-032)

export const ALLOWED_ACTIVITY_TRANSITIONS: Record<
  ActivityStatus,
  readonly ActivityStatus[]
> = {
  PENDING: ['CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'MISSED'],
  CONFIRMED: ['IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'MISSED'],
  IN_PROGRESS: ['COMPLETED', 'CANCELLED', 'MISSED'],
  COMPLETED: ['PENDING'],
  MISSED: ['COMPLETED', 'CANCELLED', 'PENDING'],
  CANCELLED: ['PENDING'],
};

export function isLegalActivityTransition(
  from: ActivityStatus,
  to: ActivityStatus,
): boolean {
  if (from === to) return true;
  return ALLOWED_ACTIVITY_TRANSITIONS[from].includes(to);
}

/**
 * FR-017: Legal goal-association hierarchy:
 * - DAILY activity -> WEEKLY goal
 * - WEEKLY goal -> MONTHLY goal
 * - MONTHLY goal -> ANNUAL goal
 */
export const GOAL_PARENT_PLANNING_TYPE: Partial<
  Record<PlanningType, PlanningType>
> = {
  WEEKLY: 'MONTHLY',
  MONTHLY: 'ANNUAL',
};

export const ACTIVITY_GOAL_PLANNING_TYPE: Partial<
  Record<PlanningType, PlanningType>
> = {
  DAILY: 'WEEKLY',
};

export const BULLMQ_QUEUES = {
  REMINDERS: 'myplane-reminders',
  ACTIVITY_DEADLINES: 'myplane-activity-deadlines',
} as const;

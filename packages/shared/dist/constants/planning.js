"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BULLMQ_QUEUES = exports.ACTIVITY_GOAL_PLANNING_TYPE = exports.GOAL_PARENT_PLANNING_TYPE = exports.ALLOWED_ACTIVITY_TRANSITIONS = exports.WEEK_START_DAY = exports.DEFAULT_ANNUAL_START_TIME = exports.DEFAULT_ANNUAL_PREP_TIME = exports.DEFAULT_ANNUAL_PREP_DAYS = exports.DEFAULT_ANNUAL_PREP_MONTHS = exports.DEFAULT_MONTHLY_START_TIME = exports.DEFAULT_MONTHLY_PREP_TIME = exports.DEFAULT_MONTHLY_PREP_DAYS = exports.DEFAULT_WEEKLY_START_TIME = exports.DEFAULT_WEEKLY_PREP_TIME = exports.DEFAULT_DAILY_REMINDER_MINUTES = void 0;
exports.isLegalActivityTransition = isLegalActivityTransition;
exports.DEFAULT_DAILY_REMINDER_MINUTES = [10, 5, 1];
exports.DEFAULT_WEEKLY_PREP_TIME = '09:00'; // Sunday 9:00 AM local
exports.DEFAULT_WEEKLY_START_TIME = '06:00'; // Monday 6:00 AM local
exports.DEFAULT_MONTHLY_PREP_DAYS = [7, 3, 1];
exports.DEFAULT_MONTHLY_PREP_TIME = '09:00';
exports.DEFAULT_MONTHLY_START_TIME = '06:00';
exports.DEFAULT_ANNUAL_PREP_MONTHS = 1;
exports.DEFAULT_ANNUAL_PREP_DAYS = [7, 3, 1];
exports.DEFAULT_ANNUAL_PREP_TIME = '09:00';
exports.DEFAULT_ANNUAL_START_TIME = '06:00';
exports.WEEK_START_DAY = 1; // Monday (ISO weekday 1, FR-032)
exports.ALLOWED_ACTIVITY_TRANSITIONS = {
    PENDING: ['CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'MISSED'],
    CONFIRMED: ['IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'MISSED'],
    IN_PROGRESS: ['COMPLETED', 'CANCELLED', 'MISSED'],
    COMPLETED: ['PENDING'],
    MISSED: ['COMPLETED', 'CANCELLED', 'PENDING'],
    CANCELLED: ['PENDING'],
};
function isLegalActivityTransition(from, to) {
    if (from === to)
        return true;
    return exports.ALLOWED_ACTIVITY_TRANSITIONS[from].includes(to);
}
/**
 * FR-017: Legal goal-association hierarchy:
 * - DAILY activity -> WEEKLY goal
 * - WEEKLY goal -> MONTHLY goal
 * - MONTHLY goal -> ANNUAL goal
 */
exports.GOAL_PARENT_PLANNING_TYPE = {
    WEEKLY: 'MONTHLY',
    MONTHLY: 'ANNUAL',
};
exports.ACTIVITY_GOAL_PLANNING_TYPE = {
    DAILY: 'WEEKLY',
};
exports.BULLMQ_QUEUES = {
    REMINDERS: 'myplane-reminders',
    ACTIVITY_DEADLINES: 'myplane-activity-deadlines',
};

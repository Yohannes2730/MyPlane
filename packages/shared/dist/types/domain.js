"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_TIMEZONE = exports.DEFAULT_LOCALE = exports.SUPPORTED_LOCALES = exports.USER_ROLES = exports.REMINDER_STATUSES = exports.REMINDER_KINDS = exports.NOTIFICATION_CHANNELS = exports.PRIORITY_LEVELS = exports.ACTIVITY_STATUSES = exports.PLANNING_TYPES = void 0;
exports.PLANNING_TYPES = ['DAILY', 'WEEKLY', 'MONTHLY', 'ANNUAL'];
exports.ACTIVITY_STATUSES = [
    'PENDING',
    'CONFIRMED',
    'IN_PROGRESS',
    'COMPLETED',
    'MISSED',
    'CANCELLED',
];
exports.PRIORITY_LEVELS = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
exports.NOTIFICATION_CHANNELS = ['IN_APP', 'PUSH', 'EMAIL'];
exports.REMINDER_KINDS = [
    'DAILY_ACTIVITY',
    'WEEKLY_PREP',
    'WEEKLY_START',
    'MONTHLY_PREP',
    'MONTHLY_START',
    'ANNUAL_PREP',
    'ANNUAL_START',
];
exports.REMINDER_STATUSES = [
    'PENDING',
    'SENT',
    'CANCELLED',
    'FAILED',
];
exports.USER_ROLES = ['USER', 'ADMIN'];
exports.SUPPORTED_LOCALES = ['en', 'am'];
exports.DEFAULT_LOCALE = 'en';
exports.DEFAULT_TIMEZONE = 'UTC';

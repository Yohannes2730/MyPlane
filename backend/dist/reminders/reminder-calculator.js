"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.computeDailyActivityReminderSlots = computeDailyActivityReminderSlots;
exports.computePeriodReminderSlots = computePeriodReminderSlots;
const client_1 = require("@prisma/client");
const luxon_1 = require("luxon");
const timezone_util_1 = require("../common/utils/timezone.util");
function computeDailyActivityReminderSlots(params) {
    const now = params.now ?? new Date();
    if (!params.remindersEnabled ||
        !params.profile.dailyRemindersEnabled ||
        !params.startTime) {
        return [];
    }
    const minutesList = params.activityReminderMinutes.length > 0
        ? params.activityReminderMinutes
        : params.profile.dailyReminderMinutes;
    const uniqueMinutes = Array.from(new Set(minutesList.filter((m) => Number.isInteger(m) && m > 0))).sort((a, b) => b - a);
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(params.scheduledDate);
    if (!match)
        return [];
    const { instant: startInstant } = (0, timezone_util_1.resolveLocalWallClock)(Number(match[1]), Number(match[2]), Number(match[3]), params.startTime, params.profile.timezone);
    const startDt = luxon_1.DateTime.fromJSDate(startInstant, {
        zone: params.profile.timezone,
    });
    const slots = [];
    for (const mins of uniqueMinutes) {
        const reminderDt = startDt.minus({ minutes: mins });
        const scheduledFor = reminderDt.toJSDate();
        if (scheduledFor.getTime() <= now.getTime()) {
            continue;
        }
        const offsetLabel = `${mins}m`;
        slots.push({
            kind: client_1.ReminderKind.DAILY_ACTIVITY,
            planningType: client_1.PlanningType.DAILY,
            periodKey: params.scheduledDate,
            offsetLabel,
            scheduledFor,
            localWallTime: reminderDt.toFormat("yyyy-MM-dd'T'HH:mm:ss"),
            timezone: params.profile.timezone,
            dedupeKey: `activity:${params.activityId}:daily:${offsetLabel}:${scheduledFor.toISOString()}`,
        });
    }
    return slots;
}
function computePeriodReminderSlots(params) {
    const now = params.now ?? new Date();
    const tz = params.profile.timezone;
    const slots = [];
    if (params.planningType === client_1.PlanningType.WEEKLY) {
        if (!params.profile.weeklyRemindersEnabled)
            return [];
        const match = /^(\d{4})-W(\d{2})$/.exec(params.periodKey);
        if (!match)
            return [];
        const monday = luxon_1.DateTime.fromObject({ weekYear: Number(match[1]), weekNumber: Number(match[2]), weekday: 1 }, { zone: tz });
        if (!monday.isValid)
            return [];
        const sunday = monday.minus({ days: 1 });
        const prep = (0, timezone_util_1.resolveLocalWallClock)(sunday.year, sunday.month, sunday.day, params.profile.weeklyPrepTime, tz);
        if (prep.instant.getTime() > now.getTime()) {
            slots.push({
                kind: client_1.ReminderKind.WEEKLY_PREP,
                planningType: client_1.PlanningType.WEEKLY,
                periodKey: params.periodKey,
                offsetLabel: 'prep_sun',
                scheduledFor: prep.instant,
                localWallTime: prep.localWallTime,
                timezone: tz,
                dedupeKey: `period:${params.userId}:WEEKLY:${params.periodKey}:WEEKLY_PREP:prep_sun`,
            });
        }
        const start = (0, timezone_util_1.resolveLocalWallClock)(monday.year, monday.month, monday.day, params.profile.weeklyStartTime, tz);
        if (start.instant.getTime() > now.getTime()) {
            slots.push({
                kind: client_1.ReminderKind.WEEKLY_START,
                planningType: client_1.PlanningType.WEEKLY,
                periodKey: params.periodKey,
                offsetLabel: 'start',
                scheduledFor: start.instant,
                localWallTime: start.localWallTime,
                timezone: tz,
                dedupeKey: `period:${params.userId}:WEEKLY:${params.periodKey}:WEEKLY_START:start`,
            });
        }
        return slots;
    }
    if (params.planningType === client_1.PlanningType.MONTHLY) {
        if (!params.profile.monthlyRemindersEnabled)
            return [];
        const match = /^(\d{4})-(\d{2})$/.exec(params.periodKey);
        if (!match)
            return [];
        const firstDay = luxon_1.DateTime.fromObject({ year: Number(match[1]), month: Number(match[2]), day: 1 }, { zone: tz });
        if (!firstDay.isValid)
            return [];
        const daysList = Array.from(new Set(params.profile.monthlyPrepDays.filter((d) => Number.isInteger(d) && d > 0))).sort((a, b) => b - a);
        for (const days of daysList) {
            const target = firstDay.minus({ days });
            const prep = (0, timezone_util_1.resolveLocalWallClock)(target.year, target.month, target.day, params.profile.monthlyPrepTime, tz);
            if (prep.instant.getTime() > now.getTime()) {
                const offsetLabel = `prep_${days}d`;
                slots.push({
                    kind: client_1.ReminderKind.MONTHLY_PREP,
                    planningType: client_1.PlanningType.MONTHLY,
                    periodKey: params.periodKey,
                    offsetLabel,
                    scheduledFor: prep.instant,
                    localWallTime: prep.localWallTime,
                    timezone: tz,
                    dedupeKey: `period:${params.userId}:MONTHLY:${params.periodKey}:MONTHLY_PREP:${offsetLabel}`,
                });
            }
        }
        const start = (0, timezone_util_1.resolveLocalWallClock)(firstDay.year, firstDay.month, firstDay.day, params.profile.monthlyStartTime, tz);
        if (start.instant.getTime() > now.getTime()) {
            slots.push({
                kind: client_1.ReminderKind.MONTHLY_START,
                planningType: client_1.PlanningType.MONTHLY,
                periodKey: params.periodKey,
                offsetLabel: 'start',
                scheduledFor: start.instant,
                localWallTime: start.localWallTime,
                timezone: tz,
                dedupeKey: `period:${params.userId}:MONTHLY:${params.periodKey}:MONTHLY_START:start`,
            });
        }
        return slots;
    }
    if (params.planningType === client_1.PlanningType.ANNUAL) {
        if (!params.profile.annualRemindersEnabled)
            return [];
        const match = /^(\d{4})$/.exec(params.periodKey);
        if (!match)
            return [];
        const jan1 = luxon_1.DateTime.fromObject({ year: Number(match[1]), month: 1, day: 1 }, { zone: tz });
        if (!jan1.isValid)
            return [];
        if (params.profile.annualPrepMonths > 0) {
            const monthTarget = jan1.minus({
                months: params.profile.annualPrepMonths,
            });
            const prepMonth = (0, timezone_util_1.resolveLocalWallClock)(monthTarget.year, monthTarget.month, monthTarget.day, params.profile.annualPrepTime, tz);
            if (prepMonth.instant.getTime() > now.getTime()) {
                const offsetLabel = `prep_${params.profile.annualPrepMonths}mo`;
                slots.push({
                    kind: client_1.ReminderKind.ANNUAL_PREP,
                    planningType: client_1.PlanningType.ANNUAL,
                    periodKey: params.periodKey,
                    offsetLabel,
                    scheduledFor: prepMonth.instant,
                    localWallTime: prepMonth.localWallTime,
                    timezone: tz,
                    dedupeKey: `period:${params.userId}:ANNUAL:${params.periodKey}:ANNUAL_PREP:${offsetLabel}`,
                });
            }
        }
        const daysList = Array.from(new Set(params.profile.annualPrepDays.filter((d) => Number.isInteger(d) && d > 0))).sort((a, b) => b - a);
        for (const days of daysList) {
            const target = jan1.minus({ days });
            const prep = (0, timezone_util_1.resolveLocalWallClock)(target.year, target.month, target.day, params.profile.annualPrepTime, tz);
            if (prep.instant.getTime() > now.getTime()) {
                const offsetLabel = `prep_${days}d`;
                slots.push({
                    kind: client_1.ReminderKind.ANNUAL_PREP,
                    planningType: client_1.PlanningType.ANNUAL,
                    periodKey: params.periodKey,
                    offsetLabel,
                    scheduledFor: prep.instant,
                    localWallTime: prep.localWallTime,
                    timezone: tz,
                    dedupeKey: `period:${params.userId}:ANNUAL:${params.periodKey}:ANNUAL_PREP:${offsetLabel}`,
                });
            }
        }
        const start = (0, timezone_util_1.resolveLocalWallClock)(jan1.year, jan1.month, jan1.day, params.profile.annualStartTime, tz);
        if (start.instant.getTime() > now.getTime()) {
            slots.push({
                kind: client_1.ReminderKind.ANNUAL_START,
                planningType: client_1.PlanningType.ANNUAL,
                periodKey: params.periodKey,
                offsetLabel: 'start',
                scheduledFor: start.instant,
                localWallTime: start.localWallTime,
                timezone: tz,
                dedupeKey: `period:${params.userId}:ANNUAL:${params.periodKey}:ANNUAL_START:start`,
            });
        }
        return slots;
    }
    return [];
}
//# sourceMappingURL=reminder-calculator.js.map
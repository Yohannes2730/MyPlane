"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isValidIanaTimezone = isValidIanaTimezone;
exports.assertValidIanaTimezone = assertValidIanaTimezone;
exports.parseTimeHHmm = parseTimeHHmm;
exports.resolveLocalWallClock = resolveLocalWallClock;
exports.resolveDateAndTimeInZone = resolveDateAndTimeInZone;
exports.computePeriodBounds = computePeriodBounds;
exports.resolveActivityInstants = resolveActivityInstants;
exports.getPeriodKeyForLocalDate = getPeriodKeyForLocalDate;
const common_1 = require("@nestjs/common");
const luxon_1 = require("luxon");
function isValidIanaTimezone(timezone) {
    if (!timezone || typeof timezone !== 'string')
        return false;
    const dt = luxon_1.DateTime.now().setZone(timezone);
    return dt.isValid;
}
function assertValidIanaTimezone(timezone) {
    if (!isValidIanaTimezone(timezone)) {
        throw new common_1.BadRequestException({
            code: 'INVALID_TIMEZONE',
            message: `Invalid IANA timezone: ${timezone}`,
        });
    }
}
function parseTimeHHmm(timeStr) {
    const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(timeStr);
    if (!match) {
        throw new common_1.BadRequestException({
            code: 'INVALID_TIME_FORMAT',
            message: `Invalid time format (expected HH:mm): ${timeStr}`,
        });
    }
    return { hour: Number(match[1]), minute: Number(match[2]) };
}
function resolveLocalWallClock(year, month, day, timeHHmm, timezone, second = 0) {
    assertValidIanaTimezone(timezone);
    const { hour, minute } = parseTimeHHmm(timeHHmm);
    const dt = luxon_1.DateTime.fromObject({ year, month, day, hour, minute, second, millisecond: 0 }, { zone: timezone });
    if (!dt.isValid) {
        throw new common_1.BadRequestException({
            code: 'INVALID_LOCAL_DATE',
            message: `Invalid local date/time: ${year}-${month}-${day} ${timeHHmm} in ${timezone}`,
        });
    }
    return {
        instant: dt.toJSDate(),
        localWallTime: dt.toFormat("yyyy-MM-dd'T'HH:mm:ss"),
    };
}
function resolveDateAndTimeInZone(dateStr, timeHHmm, timezone, second = 0) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
    if (!match) {
        throw new common_1.BadRequestException({
            code: 'INVALID_DATE_FORMAT',
            message: `Invalid date format (expected YYYY-MM-DD): ${dateStr}`,
        });
    }
    return resolveLocalWallClock(Number(match[1]), Number(match[2]), Number(match[3]), timeHHmm, timezone, second);
}
function computePeriodBounds(planningType, periodKey, timezone) {
    assertValidIanaTimezone(timezone);
    if (planningType === 'DAILY') {
        const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(periodKey);
        if (!match) {
            throw new common_1.BadRequestException({
                code: 'INVALID_PERIOD_KEY',
                message: `DAILY periodKey must be YYYY-MM-DD (got ${periodKey})`,
            });
        }
        const dt = luxon_1.DateTime.fromObject({
            year: Number(match[1]),
            month: Number(match[2]),
            day: Number(match[3]),
        }, { zone: timezone });
        if (!dt.isValid) {
            throw new common_1.BadRequestException({
                code: 'INVALID_PERIOD_KEY',
                message: `Invalid DAILY date: ${periodKey}`,
            });
        }
        return {
            periodKey: dt.toFormat('yyyy-MM-dd'),
            periodStart: dt.startOf('day').toJSDate(),
            periodEnd: dt.endOf('day').toJSDate(),
        };
    }
    if (planningType === 'WEEKLY') {
        const match = /^(\d{4})-W(\d{2})$/.exec(periodKey);
        if (!match) {
            throw new common_1.BadRequestException({
                code: 'INVALID_PERIOD_KEY',
                message: `WEEKLY periodKey must be YYYY-Www (got ${periodKey})`,
            });
        }
        const weekYear = Number(match[1]);
        const weekNumber = Number(match[2]);
        const dt = luxon_1.DateTime.fromObject({ weekYear, weekNumber, weekday: 1 }, { zone: timezone });
        if (!dt.isValid ||
            dt.weekYear !== weekYear ||
            dt.weekNumber !== weekNumber) {
            throw new common_1.BadRequestException({
                code: 'INVALID_PERIOD_KEY',
                message: `Invalid ISO week: ${periodKey}`,
            });
        }
        return {
            periodKey: `${dt.weekYear}-W${String(dt.weekNumber).padStart(2, '0')}`,
            periodStart: dt.startOf('day').toJSDate(),
            periodEnd: dt.plus({ days: 6 }).endOf('day').toJSDate(),
        };
    }
    if (planningType === 'MONTHLY') {
        const match = /^(\d{4})-(\d{2})$/.exec(periodKey);
        if (!match) {
            throw new common_1.BadRequestException({
                code: 'INVALID_PERIOD_KEY',
                message: `MONTHLY periodKey must be YYYY-MM (got ${periodKey})`,
            });
        }
        const dt = luxon_1.DateTime.fromObject({ year: Number(match[1]), month: Number(match[2]), day: 1 }, { zone: timezone });
        if (!dt.isValid) {
            throw new common_1.BadRequestException({
                code: 'INVALID_PERIOD_KEY',
                message: `Invalid month: ${periodKey}`,
            });
        }
        return {
            periodKey: dt.toFormat('yyyy-MM'),
            periodStart: dt.startOf('month').toJSDate(),
            periodEnd: dt.endOf('month').toJSDate(),
        };
    }
    const match = /^(\d{4})$/.exec(periodKey);
    if (!match) {
        throw new common_1.BadRequestException({
            code: 'INVALID_PERIOD_KEY',
            message: `ANNUAL periodKey must be YYYY (got ${periodKey})`,
        });
    }
    const dt = luxon_1.DateTime.fromObject({ year: Number(match[1]), month: 1, day: 1 }, { zone: timezone });
    if (!dt.isValid) {
        throw new common_1.BadRequestException({
            code: 'INVALID_PERIOD_KEY',
            message: `Invalid year: ${periodKey}`,
        });
    }
    return {
        periodKey: dt.toFormat('yyyy'),
        periodStart: dt.startOf('year').toJSDate(),
        periodEnd: dt.endOf('year').toJSDate(),
    };
}
function resolveActivityInstants(scheduledDate, startTime, endTime, timezone) {
    assertValidIanaTimezone(timezone);
    const startAt = startTime
        ? resolveDateAndTimeInZone(scheduledDate, startTime, timezone, 0).instant
        : null;
    const endAt = endTime
        ? resolveDateAndTimeInZone(scheduledDate, endTime, timezone, 0).instant
        : null;
    if (startAt && endAt && endAt <= startAt) {
        throw new common_1.BadRequestException({
            code: 'INVALID_ACTIVITY_TIME_RANGE',
            message: 'Activity end time must be after start time',
        });
    }
    const deadlineAt = endAt
        ? endAt
        : resolveDateAndTimeInZone(scheduledDate, '23:59', timezone, 59).instant;
    return { startAt, endAt, deadlineAt };
}
function getPeriodKeyForLocalDate(planningType, dateStr, timezone) {
    assertValidIanaTimezone(timezone);
    const dt = luxon_1.DateTime.fromISO(dateStr, { zone: timezone });
    if (!dt.isValid) {
        throw new common_1.BadRequestException({
            code: 'INVALID_DATE_FORMAT',
            message: `Invalid date: ${dateStr}`,
        });
    }
    switch (planningType) {
        case 'DAILY':
            return dt.toFormat('yyyy-MM-dd');
        case 'WEEKLY':
            return `${dt.weekYear}-W${String(dt.weekNumber).padStart(2, '0')}`;
        case 'MONTHLY':
            return dt.toFormat('yyyy-MM');
        case 'ANNUAL':
            return dt.toFormat('yyyy');
    }
}
//# sourceMappingURL=timezone.util.js.map
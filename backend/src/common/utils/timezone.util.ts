import { BadRequestException } from '@nestjs/common';
import type { PlanningType } from '@myplane/shared';
import { DateTime } from 'luxon';

export function isValidIanaTimezone(timezone: string): boolean {
  if (!timezone || typeof timezone !== 'string') return false;

  const dt = DateTime.now().setZone(timezone);
  return dt.isValid;
}

export function assertValidIanaTimezone(timezone: string): void {
  if (!isValidIanaTimezone(timezone)) {
    throw new BadRequestException({
      code: 'INVALID_TIMEZONE',
      message: `Invalid IANA timezone: ${timezone}`,
    });
  }
}

export function parseTimeHHmm(timeStr: string): {
  hour: number;
  minute: number;
} {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(timeStr);

  if (!match) {
    throw new BadRequestException({
      code: 'INVALID_TIME_FORMAT',
      message: `Invalid time format (expected HH:mm): ${timeStr}`,
    });
  }

  return {
    hour: Number(match[1]),
    minute: Number(match[2]),
  };
}

/**
 * Resolves a local wall-clock date+time in the specified IANA timezone.
 * Luxon naturally advances nonexistent spring-forward wall times to the next valid local time
 * and picks a single deterministic offset for ambiguous fall-back wall times (SRS Section 4).
 */
export function resolveLocalWallClock(
  year: number,
  month: number,
  day: number,
  timeHHmm: string,
  timezone: string,
  second = 0,
): { instant: Date; localWallTime: string } {
  assertValidIanaTimezone(timezone);

  const { hour, minute } = parseTimeHHmm(timeHHmm);

  const dt = DateTime.fromObject(
    {
      year,
      month,
      day,
      hour,
      minute,
      second,
      millisecond: 0,
    },
    { zone: timezone },
  );

  if (!dt.isValid) {
    throw new BadRequestException({
      code: 'INVALID_LOCAL_DATE',
      message: `Invalid local date/time: ${year}-${month}-${day} ${timeHHmm} in ${timezone}`,
    });
  }

  return {
    instant: dt.toJSDate(),
    localWallTime: dt.toFormat("yyyy-MM-dd'T'HH:mm:ss"),
  };
}

export function resolveDateAndTimeInZone(
  dateStr: string,
  timeHHmm: string,
  timezone: string,
  second = 0,
): { instant: Date; localWallTime: string } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);

  if (!match) {
    throw new BadRequestException({
      code: 'INVALID_DATE_FORMAT',
      message: `Invalid date format (expected YYYY-MM-DD): ${dateStr}`,
    });
  }

  return resolveLocalWallClock(
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
    timeHHmm,
    timezone,
    second,
  );
}

/**
 * Computes UTC start/end bounds for a Plan's periodKey in the user's timezone.
 * - DAILY: YYYY-MM-DD
 * - WEEKLY: YYYY-Www (Monday = week start, FR-032)
 * - MONTHLY: YYYY-MM
 * - ANNUAL: YYYY
 */
export function computePeriodBounds(
  planningType: PlanningType,
  periodKey: string,
  timezone: string,
): { periodKey: string; periodStart: Date; periodEnd: Date } {
  assertValidIanaTimezone(timezone);

  if (planningType === 'DAILY') {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(periodKey);

    if (!match) {
      throw new BadRequestException({
        code: 'INVALID_PERIOD_KEY',
        message: `DAILY periodKey must be YYYY-MM-DD (got ${periodKey})`,
      });
    }

    const dt = DateTime.fromObject(
      {
        year: Number(match[1]),
        month: Number(match[2]),
        day: Number(match[3]),
      },
      { zone: timezone },
    );

    if (!dt.isValid) {
      throw new BadRequestException({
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
      throw new BadRequestException({
        code: 'INVALID_PERIOD_KEY',
        message: `WEEKLY periodKey must be YYYY-Www (got ${periodKey})`,
      });
    }

    const weekYear = Number(match[1]);
    const weekNumber = Number(match[2]);

    // Luxon ISO weeks start on Monday (weekday 1), matching FR-032.
    const dt = DateTime.fromObject(
      {
        weekYear,
        weekNumber,
        weekday: 1,
      },
      { zone: timezone },
    );

    if (
      !dt.isValid ||
      dt.weekYear !== weekYear ||
      dt.weekNumber !== weekNumber
    ) {
      throw new BadRequestException({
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
      throw new BadRequestException({
        code: 'INVALID_PERIOD_KEY',
        message: `MONTHLY periodKey must be YYYY-MM (got ${periodKey})`,
      });
    }

    const dt = DateTime.fromObject(
      {
        year: Number(match[1]),
        month: Number(match[2]),
        day: 1,
      },
      { zone: timezone },
    );

    if (!dt.isValid) {
      throw new BadRequestException({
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

  // ANNUAL
  const match = /^(\d{4})$/.exec(periodKey);

  if (!match) {
    throw new BadRequestException({
      code: 'INVALID_PERIOD_KEY',
      message: `ANNUAL periodKey must be YYYY (got ${periodKey})`,
    });
  }

  const dt = DateTime.fromObject(
    {
      year: Number(match[1]),
      month: 1,
      day: 1,
    },
    { zone: timezone },
  );

  if (!dt.isValid) {
    throw new BadRequestException({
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

/**
 * Resolves an activity's startAt, endAt, and missed deadlineAt in the user's timezone.
 * - FR-023: Activity with endTime becomes missed at endTime in user's timezone.
 * - FR-024: Activity without endTime becomes missed at 23:59:59 on scheduledDate in user's timezone.
 */
export function resolveActivityInstants(
  scheduledDate: string,
  startTime: string | null | undefined,
  endTime: string | null | undefined,
  timezone: string,
): { startAt: Date | null; endAt: Date | null; deadlineAt: Date } {
  assertValidIanaTimezone(timezone);

  const startAt = startTime
    ? resolveDateAndTimeInZone(scheduledDate, startTime, timezone, 0).instant
    : null;

  const endAt = endTime
    ? resolveDateAndTimeInZone(scheduledDate, endTime, timezone, 0).instant
    : null;

  if (startAt && endAt && endAt <= startAt) {
    throw new BadRequestException({
      code: 'INVALID_ACTIVITY_TIME_RANGE',
      message: 'Activity end time must be after start time',
    });
  }

  const deadlineAt = endAt
    ? endAt
    : resolveDateAndTimeInZone(scheduledDate, '23:59', timezone, 59).instant;

  return {
    startAt,
    endAt,
    deadlineAt,
  };
}

/**
 * Returns the period key for a local date based on the planning type.
 */
export function getPeriodKeyForLocalDate(
  planningType: PlanningType,
  dateStr: string,
  timezone: string,
): string {
  assertValidIanaTimezone(timezone);

  const dt = DateTime.fromISO(dateStr, { zone: timezone });

  if (!dt.isValid) {
    throw new BadRequestException({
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

    default:
      throw new BadRequestException({
        code: 'INVALID_PLANNING_TYPE',
        message: 'Unsupported planning type',
      });
  }
}

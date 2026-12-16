import { BadRequestException } from '@nestjs/common';
import { PlanningType } from '@prisma/client';
import { DateTime } from 'luxon';
import {
  computePeriodBounds,
  isValidIanaTimezone,
  resolveActivityInstants,
  resolveLocalWallClock,
} from './timezone.util';

describe('timezone.util', () => {
  it('validates IANA timezones accurately', () => {
    expect(isValidIanaTimezone('UTC')).toBe(true);
    expect(isValidIanaTimezone('Africa/Addis_Ababa')).toBe(true);
    expect(isValidIanaTimezone('America/New_York')).toBe(true);
    expect(isValidIanaTimezone('Invalid/Zone_Name')).toBe(false);
  });

  it('computes Monday-start weekly period bounds in user timezone (FR-032)', () => {
    const bounds = computePeriodBounds(
      PlanningType.WEEKLY,
      '2026-W51',
      'Africa/Addis_Ababa',
    );
    const startDt = DateTime.fromJSDate(bounds.periodStart, {
      zone: 'Africa/Addis_Ababa',
    });
    const endDt = DateTime.fromJSDate(bounds.periodEnd, {
      zone: 'Africa/Addis_Ababa',
    });
    expect(startDt.weekday).toBe(1); // Monday
    expect(startDt.toFormat('yyyy-MM-dd HH:mm')).toBe('2026-12-14 00:00');
    expect(endDt.weekday).toBe(7); // Sunday
    expect(endDt.toFormat('yyyy-MM-dd HH:mm')).toBe('2026-12-20 23:59');
  });

  it('handles DST spring-forward nonexistent wall times by advancing to next valid time', () => {
    const res = resolveLocalWallClock(2026, 3, 8, '02:30', 'America/New_York');
    const dt = DateTime.fromJSDate(res.instant, { zone: 'America/New_York' });
    expect(dt.hour).toBe(3);
    expect(dt.minute).toBe(30);
    expect(res.localWallTime).toBe('2026-03-08T03:30:00');
  });

  it('resolves ambiguous fall-back wall times to a single deterministic instant', () => {
    const res = resolveLocalWallClock(2026, 11, 1, '01:30', 'America/New_York');
    expect(res.instant).toBeInstanceOf(Date);
    expect(res.localWallTime).toBe('2026-11-01T01:30:00');
  });

  it('sets activity deadline to endTime when provided, or 23:59:59 local when omitted (FR-023, FR-024)', () => {
    const withEnd = resolveActivityInstants(
      '2026-12-20',
      '09:00',
      '10:30',
      'Africa/Addis_Ababa',
    );
    const endDt = DateTime.fromJSDate(withEnd.deadlineAt, {
      zone: 'Africa/Addis_Ababa',
    });
    expect(endDt.toFormat('HH:mm:ss')).toBe('10:30:00');

    const withoutEnd = resolveActivityInstants(
      '2026-12-20',
      '09:00',
      null,
      'Africa/Addis_Ababa',
    );
    const midnightDt = DateTime.fromJSDate(withoutEnd.deadlineAt, {
      zone: 'Africa/Addis_Ababa',
    });
    expect(midnightDt.toFormat('yyyy-MM-dd HH:mm:ss')).toBe(
      '2026-12-20 23:59:59',
    );
  });

  it('rejects endTime before startTime', () => {
    expect(() =>
      resolveActivityInstants('2026-12-20', '14:00', '13:00', 'UTC'),
    ).toThrow(BadRequestException);
  });
});

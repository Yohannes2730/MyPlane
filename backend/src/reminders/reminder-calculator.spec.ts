import { PlanningType, ReminderKind } from '@prisma/client';
import {
  computeDailyActivityReminderSlots,
  computePeriodReminderSlots,
  type ReminderProfileConfig,
} from './reminder-calculator';

const baseProfile: ReminderProfileConfig = {
  timezone: 'Africa/Addis_Ababa',
  dailyRemindersEnabled: true,
  dailyReminderMinutes: [10, 5, 1],
  weeklyRemindersEnabled: true,
  weeklyPrepTime: '09:00',
  weeklyStartTime: '06:00',
  monthlyRemindersEnabled: true,
  monthlyPrepDays: [7, 3, 1],
  monthlyPrepTime: '09:00',
  monthlyStartTime: '06:00',
  annualRemindersEnabled: true,
  annualPrepMonths: 1,
  annualPrepDays: [7, 3, 1],
  annualPrepTime: '09:00',
  annualStartTime: '06:00',
};

describe('reminder-calculator', () => {
  it('computes default 10m, 5m, 1m daily activity reminders and skips past slots (FR-028, FR-029)', () => {
    // Scheduled 2026-12-20 10:00 EAT (07:00 UTC)
    // With now = 06:53 UTC (09:53 EAT), 10m (09:50) is past -> skipped; 5m (09:55) & 1m (09:59) remain
    const now = new Date('2026-12-20T06:53:00.000Z');
    const slots = computeDailyActivityReminderSlots({
      userId: 'u1',
      activityId: 'a1',
      scheduledDate: '2026-12-20',
      startTime: '10:00',
      remindersEnabled: true,
      activityReminderMinutes: [],
      profile: baseProfile,
      now,
    });

    expect(slots.map((s) => s.offsetLabel)).toEqual(['5m', '1m']);
    expect(slots[0].localWallTime).toBe('2026-12-20T09:55:00');
    expect(slots[1].localWallTime).toBe('2026-12-20T09:59:00');
  });

  it('computes weekly prep (Sunday 09:00) and start (Monday 06:00) reminders (FR-033)', () => {
    const now = new Date('2026-12-01T00:00:00.000Z');
    const slots = computePeriodReminderSlots({
      userId: 'u1',
      planningType: PlanningType.WEEKLY,
      periodKey: '2026-W51', // Monday Dec 14, 2026
      profile: baseProfile,
      now,
    });

    expect(slots).toHaveLength(2);
    expect(slots[0].kind).toBe(ReminderKind.WEEKLY_PREP);
    expect(slots[0].localWallTime).toBe('2026-12-13T09:00:00');
    expect(slots[1].kind).toBe(ReminderKind.WEEKLY_START);
    expect(slots[1].localWallTime).toBe('2026-12-14T06:00:00');
  });

  it('computes monthly prep (7d, 3d, 1d before 1st) and start (1st 06:00) reminders (FR-034)', () => {
    const now = new Date('2026-12-01T00:00:00.000Z');
    const slots = computePeriodReminderSlots({
      userId: 'u1',
      planningType: PlanningType.MONTHLY,
      periodKey: '2027-01',
      profile: baseProfile,
      now,
    });

    expect(slots.map((s) => s.localWallTime)).toEqual([
      '2026-12-25T09:00:00',
      '2026-12-29T09:00:00',
      '2026-12-31T09:00:00',
      '2027-01-01T06:00:00',
    ]);
  });

  it('computes annual prep (1mo, 7d, 3d, 1d before Jan 1) and Jan 1 06:00 reminders (FR-035)', () => {
    const now = new Date('2026-11-01T00:00:00.000Z');
    const slots = computePeriodReminderSlots({
      userId: 'u1',
      planningType: PlanningType.ANNUAL,
      periodKey: '2027',
      profile: baseProfile,
      now,
    });

    expect(slots.map((s) => s.localWallTime)).toEqual([
      '2026-12-01T09:00:00',
      '2026-12-25T09:00:00',
      '2026-12-29T09:00:00',
      '2026-12-31T09:00:00',
      '2027-01-01T06:00:00',
    ]);
  });

  it('skips past period reminders when plan is created late (FR-036)', () => {
    const now = new Date('2026-12-30T10:00:00.000Z');
    const slots = computePeriodReminderSlots({
      userId: 'u1',
      planningType: PlanningType.ANNUAL,
      periodKey: '2027',
      profile: baseProfile,
      now,
    });

    expect(slots.map((s) => s.localWallTime)).toEqual([
      '2026-12-31T09:00:00',
      '2027-01-01T06:00:00',
    ]);
  });
});

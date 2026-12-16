import type { PlanningType } from '@myplane/shared';
export declare function isValidIanaTimezone(timezone: string): boolean;
export declare function assertValidIanaTimezone(timezone: string): void;
export declare function parseTimeHHmm(timeStr: string): {
    hour: number;
    minute: number;
};
export declare function resolveLocalWallClock(year: number, month: number, day: number, timeHHmm: string, timezone: string, second?: number): {
    instant: Date;
    localWallTime: string;
};
export declare function resolveDateAndTimeInZone(dateStr: string, timeHHmm: string, timezone: string, second?: number): {
    instant: Date;
    localWallTime: string;
};
export declare function computePeriodBounds(planningType: PlanningType, periodKey: string, timezone: string): {
    periodKey: string;
    periodStart: Date;
    periodEnd: Date;
};
export declare function resolveActivityInstants(scheduledDate: string, startTime: string | null | undefined, endTime: string | null | undefined, timezone: string): {
    startAt: Date | null;
    endAt: Date | null;
    deadlineAt: Date;
};
export declare function getPeriodKeyForLocalDate(planningType: PlanningType, dateStr: string, timezone: string): string;

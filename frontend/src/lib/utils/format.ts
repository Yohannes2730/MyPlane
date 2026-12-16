import type { PlanningType } from '@/types/myplane';

export function formatDateTimeInLocale(
  isoOrDate: string | Date | null | undefined,
  locale: string,
  timezone: string,
  options: Intl.DateTimeFormatOptions = {
    dateStyle: 'medium',
    timeStyle: 'short',
  },
): string {
  if (!isoOrDate) return '—';
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) return String(isoOrDate);
  try {
    return new Intl.DateTimeFormat(locale || 'en', {
      ...options,
      timeZone: timezone || 'UTC',
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat('en', options).format(date);
  }
}

export function formatLocalDateString(
  dateStr: string,
  locale: string,
): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return dateStr;
  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0),
  );
  try {
    return new Intl.DateTimeFormat(locale || 'en', {
      dateStyle: 'medium',
      timeZone: 'UTC',
    }).format(date);
  } catch {
    return dateStr;
  }
}

export function formatNumberLocale(value: number, locale: string): string {
  try {
    return new Intl.NumberFormat(locale || 'en').format(value);
  } catch {
    return String(value);
  }
}

export function formatPercentLocale(value: number, locale: string): string {
  try {
    return new Intl.NumberFormat(locale || 'en', {
      style: 'percent',
      maximumFractionDigits: 1,
    }).format(value / 100);
  } catch {
    return `${value}%`;
  }
}

export function getDefaultPeriodKey(
  planningType: PlanningType,
  timezone = 'UTC',
): string {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .formatToParts(now)
    .reduce<Record<string, string>>((acc, p) => {
      acc[p.type] = p.value;
      return acc;
    }, {});

  const year = Number(parts.year);
  const month = Number(parts.month);
  const day = Number(parts.day);

  if (planningType === 'DAILY') {
    return `${parts.year}-${parts.month}-${parts.day}`;
  }
  if (planningType === 'MONTHLY') {
    return `${parts.year}-${parts.month}`;
  }
  if (planningType === 'ANNUAL') {
    return `${parts.year}`;
  }

  // ISO week calculation (Monday start)
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  const dayNum = utcDate.getUTCDay() || 7;
  utcDate.setUTCDate(utcDate.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utcDate.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(
    ((utcDate.getTime() - yearStart.getTime()) / 86400000 + 1) / 7,
  );
  return `${utcDate.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export const COMMON_TIMEZONES = [
  'UTC',
  'Africa/Addis_Ababa',
  'Africa/Nairobi',
  'Africa/Cairo',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Sao_Paulo',
  'Europe/London',
  'Europe/Berlin',
  'Europe/Paris',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Tokyo',
  'Australia/Sydney',
];

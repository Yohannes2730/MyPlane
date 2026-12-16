'use client';

import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import {
  ActivityStatusBadge,
  PlanningTypeBadge,
} from '@/components/shared/status-badge';
import { Button, Card, StatePanel } from '@/components/ui/primitives';
import { useAuthUser } from '@/hooks/use-auth-user';
import { api } from '@/lib/api/client';
import { formatLocalDateString, getDefaultPeriodKey } from '@/lib/utils/format';
import { useI18n } from '@/providers/i18n-provider';

type ViewMode = 'daily' | 'weekly' | 'monthly' | 'annual';

function shiftDate(dateStr: string, view: ViewMode, delta: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (view === 'daily') dt.setUTCDate(dt.getUTCDate() + delta);
  if (view === 'weekly') dt.setUTCDate(dt.getUTCDate() + delta * 7);
  if (view === 'monthly') dt.setUTCMonth(dt.getUTCMonth() + delta);
  if (view === 'annual') dt.setUTCFullYear(dt.getUTCFullYear() + delta);
  return dt.toISOString().slice(0, 10);
}

export function CalendarView() {
  const { locale, t } = useI18n();
  const { user } = useAuthUser();
  const [view, setView] = useState<ViewMode>('weekly');
  const [anchorDate, setAnchorDate] = useState(() =>
    getDefaultPeriodKey('DAILY', user?.profile.timezone ?? 'UTC'),
  );

  const calQuery = useQuery({
    queryKey: ['calendar', view, anchorDate],
    queryFn: () => api.getCalendar(view, anchorDate),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t('calendar.title')}
        </h1>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Calendar view mode">
          {(['daily', 'weekly', 'monthly', 'annual'] as const).map((mode) => (
            <Button
              key={mode}
              size="sm"
              variant={view === mode ? 'primary' : 'outline'}
              onClick={() => setView(mode)}
            >
              {t(`calendar.${mode}`)}
            </Button>
          ))}
        </div>
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            aria-label="Previous period"
            onClick={() => setAnchorDate((d) => shiftDate(d, view, -1))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              setAnchorDate(
                getDefaultPeriodKey('DAILY', user?.profile.timezone ?? 'UTC'),
              )
            }
          >
            Today
          </Button>
          <Button
            size="sm"
            variant="outline"
            aria-label="Next period"
            onClick={() => setAnchorDate((d) => shiftDate(d, view, 1))}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        {calQuery.data && (
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {formatLocalDateString(calQuery.data.dateFrom, locale)} –{' '}
            {formatLocalDateString(calQuery.data.dateTo, locale)} ({calQuery.data.timezone})
          </p>
        )}
      </Card>

      {calQuery.isLoading ? (
        <StatePanel variant="loading" message={t('common.loading')} />
      ) : calQuery.error || !calQuery.data ? (
        <StatePanel
          variant="error"
          message={
            calQuery.error instanceof Error
              ? calQuery.error.message
              : t('common.error')
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <h2 className="mb-3 text-base font-semibold text-slate-900 dark:text-white">
              Plans in Period ({calQuery.data.plans.length})
            </h2>
            {calQuery.data.plans.length === 0 ? (
              <StatePanel
                variant="empty"
                message="No plans scheduled in this calendar window."
              />
            ) : (
              <ul className="space-y-2.5">
                {calQuery.data.plans.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 p-3 dark:border-slate-800"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <PlanningTypeBadge type={p.planningType} />
                        <span className="font-mono text-xs text-slate-600 dark:text-slate-400">
                          {p.periodKey}
                        </span>
                      </div>
                      <Link
                        href={`/plans/${p.id}`}
                        className="mt-1 block truncate font-semibold text-slate-900 hover:underline dark:text-slate-100"
                      >
                        {p.title}
                      </Link>
                    </div>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {p._count?.activities ?? 0} activities
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <h2 className="mb-3 text-base font-semibold text-slate-900 dark:text-white">
              Scheduled Activities ({calQuery.data.activities.length})
            </h2>
            {calQuery.data.activities.length === 0 ? (
              <StatePanel
                variant="empty"
                message="No activities scheduled in this calendar window."
              />
            ) : (
              <ul className="space-y-2.5">
                {calQuery.data.activities.map((act) => (
                  <li
                    key={act.id}
                    className="flex flex-col justify-between gap-2 rounded-lg border border-slate-200 p-3 sm:flex-row sm:items-center dark:border-slate-800"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/plans/${act.planId}`}
                        className="truncate font-semibold text-slate-900 hover:underline dark:text-slate-100"
                      >
                        {act.title}
                      </Link>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {formatLocalDateString(act.scheduledDate, locale)}
                        {act.startTime ? ` • ${act.startTime}` : ''}
                        {act.endTime ? `–${act.endTime}` : ''}
                      </p>
                    </div>
                    <ActivityStatusBadge status={act.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

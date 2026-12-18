'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { PlanningTypeBadge } from '@/components/shared/status-badge';
import { Card, Input, StatePanel } from '@/components/ui/primitives';
import { api } from '@/lib/api/client';
import {
  formatLocalDateString,
  formatNumberLocale,
  formatPercentLocale,
} from '@/lib/utils/format';
import { useI18n } from '@/providers/i18n-provider';
import type { PlanningType } from '@/types/myplane';

export function ProgressView() {
  const { locale, t } = useI18n();
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [planningType, setPlanningType] = useState<PlanningType | ''>('');

  const progressQuery = useQuery({
    queryKey: ['progress', dateFrom, dateTo, planningType],
    queryFn: () =>
      api.getProgress({
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        planningType: planningType || undefined,
      }),
  });

  const data = progressQuery.data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t('progress.title')}
        </h1>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          {t('progress.formulaNote')}
        </p>
      </div>

      <Card className="grid gap-3 sm:grid-cols-3">
        <div>
          <label
            htmlFor="prog-from"
            className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            From Date
          </label>
          <Input
            id="prog-from"
            type="date"
            placeholder="2026-12-18"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
          />
        </div>
        <div>
          <label
            htmlFor="prog-to"
            className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            To Date
          </label>
          <Input
            id="prog-to"
            type="date"
            placeholder="2026-12-31"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
          />
        </div>
        <div>
          <label
            htmlFor="prog-type"
            className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Planning Type
          </label>
          <select
            id="prog-type"
            value={planningType}
            onChange={(e) => setPlanningType(e.target.value as PlanningType | '')}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            <option value="">All Enabled Types</option>
            <option value="DAILY">Daily</option>
            <option value="WEEKLY">Weekly</option>
            <option value="MONTHLY">Monthly</option>
            <option value="ANNUAL">Annual</option>
          </select>
        </div>
      </Card>

      {progressQuery.isLoading ? (
        <StatePanel variant="loading" message={t('common.loading')} />
      ) : progressQuery.error || !data ? (
        <StatePanel
          variant="error"
          message={
            progressQuery.error instanceof Error
              ? progressQuery.error.message
              : t('common.error')
          }
        />
      ) : (
        <>
          <Card>
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {formatLocalDateString(data.dateFrom, locale)} –{' '}
                  {formatLocalDateString(data.dateTo, locale)}
                </p>
                <p className="mt-1 text-3xl font-bold text-slate-900 dark:text-white">
                  {formatPercentLocale(data.completionPercentage, locale)}
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Included statuses: {data.includedStatuses.join(', ')} | Excluded
                  from denominator: {data.excludedFromDenominator.join(', ')}
                </p>
              </div>
              <div className="text-sm text-slate-700 dark:text-slate-300">
                Goals Completed:{' '}
                <strong>
                  {formatNumberLocale(data.goalsSummary.completed, locale)} /{' '}
                  {formatNumberLocale(data.goalsSummary.total, locale)}
                </strong>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[
                ['Total', data.total, 'bg-slate-50 text-slate-900 dark:bg-slate-800 dark:text-slate-100'],
                ['Completed', data.completed, 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200'],
                ['Pending', data.pending, 'bg-sky-50 text-sky-900 dark:bg-sky-950/60 dark:text-sky-200'],
                ['Confirmed', data.confirmed, 'bg-indigo-50 text-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-200'],
                ['Missed', data.missed, 'bg-rose-50 text-rose-900 dark:bg-rose-950/60 dark:text-rose-200'],
                ['Cancelled', data.cancelled, 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'],
              ].map(([label, val, cls]) => (
                <div key={String(label)} className={`rounded-lg p-3 ${cls}`}>
                  <p className="text-xs font-medium">{label}</p>
                  <p className="mt-1 text-xl font-bold">
                    {formatNumberLocale(Number(val), locale)}
                  </p>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <h2 className="mb-3 text-base font-semibold text-slate-900 dark:text-white">
              Breakdown by Planning Type
            </h2>
            {Object.keys(data.byPlanningType).length === 0 ? (
              <StatePanel
                variant="empty"
                message="No activity records in this date range."
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {Object.entries(data.byPlanningType).map(([pt, stats]) => (
                  <div
                    key={pt}
                    className="rounded-lg border border-slate-200 p-3.5 text-sm dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between">
                      <PlanningTypeBadge type={pt as PlanningType} />
                      <span className="font-bold text-slate-900 dark:text-white">
                        {formatPercentLocale(stats.completionPercentage, locale)}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                      Total: {formatNumberLocale(stats.total, locale)} •
                      Completed: {formatNumberLocale(stats.completed, locale)} •
                      Missed: {formatNumberLocale(stats.missed, locale)} •
                      Cancelled: {formatNumberLocale(stats.cancelled, locale)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}

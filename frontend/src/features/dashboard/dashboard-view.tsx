'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BellRing, Check, Clock, Play, Plus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import {
  ActivityStatusBadge,
  PlanningTypeBadge,
  PriorityBadge,
} from '@/components/shared/status-badge';
import { Button, Card, StatePanel } from '@/components/ui/primitives';
import { api } from '@/lib/api/client';
import {
  formatDateTimeInLocale,
  formatLocalDateString,
  formatNumberLocale,
  formatPercentLocale,
} from '@/lib/utils/format';
import { useI18n } from '@/providers/i18n-provider';
import type { ActivityItem } from '@/types/myplane';

export function DashboardView() {
  const { locale, t } = useI18n();
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api.getDashboard(),
  });

  const actionMutation = useMutation({
    mutationFn: async (vars: {
      type: 'confirm-activity' | 'start-activity' | 'complete-activity' | 'confirm-plan';
      id: string;
    }) => {
      if (vars.type === 'confirm-activity') return api.confirmActivity(vars.id);
      if (vars.type === 'start-activity') return api.startActivity(vars.id);
      if (vars.type === 'complete-activity') return api.completeActivity(vars.id);
      return api.confirmPlan(vars.id);
    },
    onMutate: () => setActionError(null),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['activities'] });
      void queryClient.invalidateQueries({ queryKey: ['plans'] });
      void queryClient.invalidateQueries({ queryKey: ['progress'] });
      void queryClient.invalidateQueries({ queryKey: ['reminders'] });
    },
    onError: (err) =>
      setActionError(err instanceof Error ? err.message : t('common.error')),
  });

  if (isLoading) {
    return <StatePanel variant="loading" message={t('common.loading')} />;
  }
  if (error || !data) {
    return (
      <StatePanel
        variant="error"
        message={error instanceof Error ? error.message : t('common.error')}
      />
    );
  }

  const renderActivityRow = (act: ActivityItem) => (
    <li
      key={act.id}
      className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/50 p-3 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-800/40"
    >
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/plans/${act.planId}`}
            className="truncate font-semibold text-slate-900 hover:text-sky-700 hover:underline dark:text-slate-100 dark:hover:text-sky-400"
          >
            {act.title}
          </Link>
          <ActivityStatusBadge status={act.status} />
          <PriorityBadge priority={act.priority} />
          {act.plan && <PlanningTypeBadge type={act.plan.planningType} />}
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          {formatLocalDateString(act.scheduledDate, locale)}
          {act.startTime ? ` • ${act.startTime}` : ''}
          {act.endTime ? `–${act.endTime}` : ''}
          {act.plan ? ` • ${act.plan.title}` : ''}
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {act.status === 'PENDING' && (
          <Button
            size="sm"
            variant="outline"
            disabled={actionMutation.isPending}
            onClick={() =>
              actionMutation.mutate({ type: 'confirm-activity', id: act.id })
            }
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            {t('actions.confirm')}
          </Button>
        )}
        {(act.status === 'PENDING' || act.status === 'CONFIRMED') && (
          <Button
            size="sm"
            variant="outline"
            disabled={actionMutation.isPending}
            onClick={() =>
              actionMutation.mutate({ type: 'start-activity', id: act.id })
            }
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            {t('actions.start')}
          </Button>
        )}
        {act.status !== 'COMPLETED' && act.status !== 'CANCELLED' && (
          <Button
            size="sm"
            variant="secondary"
            disabled={actionMutation.isPending}
            onClick={() =>
              actionMutation.mutate({ type: 'complete-activity', id: act.id })
            }
          >
            {t('actions.complete')}
          </Button>
        )}
      </div>
    </li>
  );

  return (
    <div className="space-y-6">
      {actionError && <StatePanel variant="error" message={actionError} />}

      {/* Header & Enabled Planning Types */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t('dashboard.title')}
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            {t('dashboard.confirmNote')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/plans"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t('plans.createPlan')}
          </Link>
        </div>
      </div>

      {/* Enabled planning types + Progress KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t('dashboard.enabledTypes')}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {data.enabledPlanningTypes.map((pt) => (
              <PlanningTypeBadge key={pt} type={pt} />
            ))}
          </div>
          <Link
            href="/settings"
            className="mt-3 inline-block text-xs font-medium text-sky-700 hover:underline dark:text-sky-400"
          >
            Configure types in Settings
          </Link>
        </Card>

        <Card>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t('progress.completionRate')}
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {formatPercentLocale(data.progress.completionPercentage, locale)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {formatNumberLocale(data.progress.completed, locale)} /{' '}
            {formatNumberLocale(data.progress.denominator, locale)} (
            {data.progress.dateFrom} – {data.progress.dateTo})
          </p>
        </Card>

        <Card>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t('dashboard.todayActivities')}
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {formatNumberLocale(data.todayActivities.length, locale)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {formatLocalDateString(data.today, locale)}
          </p>
        </Card>

        <Card>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t('dashboard.overdueActivities')}
          </p>
          <p className="mt-1 text-2xl font-bold text-rose-700 dark:text-rose-400">
            {formatNumberLocale(
              data.overdueCount ?? data.overdueActivities.length,
              locale,
            )}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {formatNumberLocale(
              data.upcomingRemindersCount ?? data.upcomingReminders.length,
              locale,
            )}{' '}
            pending reminders
          </p>
        </Card>
      </div>

      {/* Main 2-column sections */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {t('dashboard.todayActivities')}
            </h2>
            <Link
              href="/activities"
              className="text-xs font-medium text-sky-700 hover:underline dark:text-sky-400"
            >
              View all
            </Link>
          </div>
          {data.todayActivities.length === 0 ? (
            <StatePanel variant="empty" message={t('dashboard.emptyActivities')} />
          ) : (
            <ul className="space-y-2.5">
              {data.todayActivities.map(renderActivityRow)}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 text-base font-semibold text-slate-900 dark:text-white">
            {t('dashboard.pendingConfirmations')}
          </h2>
          {data.pendingConfirmations.plans.length === 0 &&
          data.pendingConfirmations.activities.length === 0 ? (
            <StatePanel variant="empty" message="All current plans and activities are acknowledged." />
          ) : (
            <div className="space-y-3">
              {data.pendingConfirmations.plans.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-900/60 dark:bg-amber-950/30"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <PlanningTypeBadge type={p.planningType} />
                      <Link
                        href={`/plans/${p.id}`}
                        className="truncate text-sm font-semibold text-slate-900 hover:underline dark:text-slate-100"
                      >
                        {p.title}
                      </Link>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">{p.periodKey}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={actionMutation.isPending}
                    onClick={() =>
                      actionMutation.mutate({ type: 'confirm-plan', id: p.id })
                    }
                  >
                    {t('plans.confirmPlan')}
                  </Button>
                </div>
              ))}
              <ul className="space-y-2">
                {data.pendingConfirmations.activities
                  .slice(0, 5)
                  .map(renderActivityRow)}
              </ul>
            </div>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 text-base font-semibold text-slate-900 dark:text-white">
            {t('dashboard.upcomingActivities')}
          </h2>
          {data.upcomingActivities.length === 0 ? (
            <StatePanel variant="empty" message={t('dashboard.emptyActivities')} />
          ) : (
            <ul className="space-y-2.5">
              {data.upcomingActivities.map(renderActivityRow)}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 text-base font-semibold text-slate-900 dark:text-white">
            {t('dashboard.overdueActivities')}
          </h2>
          {data.overdueActivities.length === 0 ? (
            <StatePanel variant="empty" message="No overdue or missed activities." />
          ) : (
            <ul className="space-y-2.5">
              {data.overdueActivities.map(renderActivityRow)}
            </ul>
          )}
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
              <BellRing className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
              {t('dashboard.upcomingReminders')}
            </h2>
            <Link
              href="/notifications"
              className="text-xs font-medium text-sky-700 hover:underline dark:text-sky-400"
            >
              {t('nav.notifications')}
            </Link>
          </div>
          {data.upcomingReminders.length === 0 ? (
            <StatePanel variant="empty" message="No upcoming reminders scheduled." />
          ) : (
            <ul className="space-y-2">
              {data.upcomingReminders.map((rem) => (
                <li
                  key={rem.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-2.5 text-sm dark:border-slate-800"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <PlanningTypeBadge type={rem.planningType} />
                      <span className="truncate font-medium text-slate-900 dark:text-slate-100">
                        {rem.activity?.title || rem.plan?.title || rem.periodKey}
                      </span>
                    </div>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {formatDateTimeInLocale(
                        rem.scheduledFor,
                        locale,
                        data.timezone,
                      )}{' '}
                      ({rem.offsetLabel})
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 text-base font-semibold text-slate-900 dark:text-white">
            {t('dashboard.completedActivities')}
          </h2>
          {data.completedActivities.length === 0 ? (
            <StatePanel variant="empty" message="No completed activities yet." />
          ) : (
            <ul className="space-y-2">
              {data.completedActivities.map((act) => (
                <li
                  key={act.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-emerald-100 bg-emerald-50/40 p-2.5 text-sm dark:border-emerald-900/50 dark:bg-emerald-950/30"
                >
                  <span className="truncate font-medium text-slate-800 dark:text-slate-100">
                    {act.title}
                  </span>
                  <ActivityStatusBadge status={act.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

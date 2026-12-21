'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarClock, Check, Play, Trash2, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import {
  ActivityStatusBadge,
  PlanningTypeBadge,
  PriorityBadge,
} from '@/components/shared/status-badge';
import { Button, Card, Input, StatePanel } from '@/components/ui/primitives';
import { api } from '@/lib/api/client';
import { formatLocalDateString } from '@/lib/utils/format';
import { useI18n } from '@/providers/i18n-provider';
import type { ActivityItem, ActivityStatus } from '@/types/myplane';

const ALL_STATUSES: ActivityStatus[] = [
  'PENDING',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'MISSED',
  'CANCELLED',
];

export function ActivitiesView() {
  const { locale, t } = useI18n();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState<ActivityStatus | 'ALL'>('ALL');
  const [overdueOnly, setOverdueOnly] = useState(false);

  const [rescheduleTarget, setRescheduleTarget] = useState<ActivityItem | null>(
    null,
  );
  const [resDate, setResDate] = useState('');
  const [resStart, setResStart] = useState('');
  const [resEnd, setResEnd] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const activitiesQuery = useQuery({
    queryKey: ['activities', statusFilter, overdueOnly],
    queryFn: () =>
      api.listActivities({
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        overdue: overdueOnly || undefined,
        limit: 100,
      }),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['activities'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    void queryClient.invalidateQueries({ queryKey: ['progress'] });
    void queryClient.invalidateQueries({ queryKey: ['reminders'] });
  };

  const actionMutation = useMutation({
    mutationFn: async (vars: {
      action: 'confirm' | 'start' | 'complete' | 'cancel' | 'reopen' | 'delete';
      id: string;
    }) => {
      if (vars.action === 'confirm') return api.confirmActivity(vars.id);
      if (vars.action === 'start') return api.startActivity(vars.id);
      if (vars.action === 'complete') return api.completeActivity(vars.id);
      if (vars.action === 'cancel') return api.cancelActivity(vars.id);
      if (vars.action === 'reopen') return api.reopenActivity(vars.id);
      return api.deleteActivity(vars.id);
    },
    onMutate: () => setActionError(null),
    onSuccess: invalidate,
    onError: (err) =>
      setActionError(err instanceof Error ? err.message : t('common.error')),
  });

  const rescheduleMutation = useMutation({
    mutationFn: () =>
      api.rescheduleActivity(rescheduleTarget!.id, {
        scheduledDate: resDate,
        startTime: resStart || null,
        endTime: resEnd || null,
      }),
    onSuccess: () => {
      setRescheduleTarget(null);
      invalidate();
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t('activities.title')}
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Open any plan to add new activities, or manage schedules and status
            transitions here.
          </p>
        </div>
        <Link
          href="/plans"
          className="inline-flex items-center rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
        >
          Go to Plans
        </Link>
      </div>

      {actionError && <StatePanel variant="error" message={actionError} />}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant={statusFilter === 'ALL' && !overdueOnly ? 'primary' : 'outline'}
          onClick={() => {
            setStatusFilter('ALL');
            setOverdueOnly(false);
          }}
        >
          All
        </Button>
        <Button
          size="sm"
          variant={overdueOnly ? 'danger' : 'outline'}
          onClick={() => setOverdueOnly((v) => !v)}
        >
          Overdue / Missed
        </Button>
        {ALL_STATUSES.map((st) => (
          <Button
            key={st}
            size="sm"
            variant={statusFilter === st ? 'primary' : 'outline'}
            onClick={() => {
              setStatusFilter(st);
              setOverdueOnly(false);
            }}
          >
            {t(`status.${st}`)}
          </Button>
        ))}
      </div>

      {rescheduleTarget && (
        <Card className="border-sky-300 bg-sky-50/70 dark:border-sky-800 dark:bg-sky-950/40">
          <h2 className="font-semibold text-slate-900 dark:text-white">
            Reschedule: {rescheduleTarget.title}
          </h2>
          <form
            className="mt-3 grid gap-3 sm:grid-cols-3"
            onSubmit={(e) => {
              e.preventDefault();
              rescheduleMutation.mutate();
            }}
          >
            <Input
              aria-label={t('activities.scheduledDate')}
              type="date"
              placeholder="2026-12-18"
              value={resDate}
              onChange={(e) => setResDate(e.target.value)}
              required
            />
            <Input
              aria-label={t('activities.startTime')}
              type="time"
              placeholder="09:30"
              value={resStart}
              onChange={(e) => setResStart(e.target.value)}
            />
            <Input
              aria-label={t('activities.endTime')}
              type="time"
              placeholder="10:30"
              value={resEnd}
              onChange={(e) => setResEnd(e.target.value)}
            />
            {rescheduleMutation.error && (
              <div className="sm:col-span-3">
                <StatePanel
                  variant="error"
                  message={
                    rescheduleMutation.error instanceof Error
                      ? rescheduleMutation.error.message
                      : t('common.error')
                  }
                />
              </div>
            )}
            <div className="flex gap-2 sm:col-span-3">
              <Button type="submit" disabled={rescheduleMutation.isPending}>
                {rescheduleMutation.isPending
                  ? t('common.loading')
                  : 'Save New Schedule'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  rescheduleMutation.reset();
                  setRescheduleTarget(null);
                }}
              >
                {t('actions.close')}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {activitiesQuery.isLoading ? (
        <StatePanel variant="loading" message={t('common.loading')} />
      ) : activitiesQuery.error ? (
        <StatePanel
          variant="error"
          message={
            activitiesQuery.error instanceof Error
              ? activitiesQuery.error.message
              : t('common.error')
          }
        />
      ) : !activitiesQuery.data || activitiesQuery.data.items.length === 0 ? (
        <StatePanel variant="empty" message={t('activities.empty')} />
      ) : (
        <Card>
          <ul className="space-y-3">
            {activitiesQuery.data.items.map((act) => (
              <li
                key={act.id}
                className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 p-3.5 sm:flex-row sm:items-center dark:border-slate-800"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/plans/${act.planId}`}
                      className="font-semibold text-slate-900 hover:text-sky-700 hover:underline dark:text-slate-100 dark:hover:text-sky-400"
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
                        actionMutation.mutate({ action: 'confirm', id: act.id })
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
                        actionMutation.mutate({ action: 'start', id: act.id })
                      }
                    >
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      {t('actions.start')}
                    </Button>
                  )}
                  {act.status !== 'COMPLETED' && act.status !== 'CANCELLED' && (
                    <>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={actionMutation.isPending}
                        onClick={() =>
                          actionMutation.mutate({
                            action: 'complete',
                            id: act.id,
                          })
                        }
                      >
                        {t('actions.complete')}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={actionMutation.isPending}
                        onClick={() => {
                          rescheduleMutation.reset();
                          setRescheduleTarget(act);
                          setResDate(act.scheduledDate);
                          setResStart(act.startTime ?? '');
                          setResEnd(act.endTime ?? '');
                        }}
                      >
                        <CalendarClock
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        {t('actions.reschedule')}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={actionMutation.isPending}
                        onClick={() =>
                          actionMutation.mutate({ action: 'cancel', id: act.id })
                        }
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('actions.cancel')}
                      </Button>
                    </>
                  )}
                  {(act.status === 'COMPLETED' ||
                    act.status === 'CANCELLED' ||
                    act.status === 'MISSED') && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={actionMutation.isPending}
                      onClick={() =>
                        actionMutation.mutate({ action: 'reopen', id: act.id })
                      }
                    >
                      {t('actions.reopen')}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-rose-600"
                    disabled={actionMutation.isPending}
                    aria-label={`Delete activity ${act.title}`}
                    onClick={() =>
                      actionMutation.mutate({ action: 'delete', id: act.id })
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

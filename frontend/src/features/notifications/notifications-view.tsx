'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, Clock } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { PlanningTypeBadge } from '@/components/shared/status-badge';
import { Button, Card, StatePanel } from '@/components/ui/primitives';
import { useAuthUser } from '@/hooks/use-auth-user';
import { api } from '@/lib/api/client';
import { formatDateTimeInLocale } from '@/lib/utils/format';
import { useI18n } from '@/providers/i18n-provider';

export function NotificationsView() {
  const { locale, t } = useI18n();
  const { user } = useAuthUser();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'notifications' | 'reminders'>('notifications');
  const [actionError, setActionError] = useState<string | null>(null);

  const tz = user?.profile.timezone ?? 'UTC';

  const notifQuery = useQuery({
    queryKey: ['notifications', 'list'],
    queryFn: () => api.listNotifications(false),
  });

  const remindersQuery = useQuery({
    queryKey: ['reminders', 'all'],
    queryFn: () => api.listReminders(),
    enabled: tab === 'reminders',
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    void queryClient.invalidateQueries({ queryKey: ['activities'] });
    void queryClient.invalidateQueries({ queryKey: ['plans'] });
    void queryClient.invalidateQueries({ queryKey: ['reminders'] });
  };

  const markReadMutation = useMutation({
    mutationFn: (id: string) => api.markNotificationRead(id),
    onMutate: () => setActionError(null),
    onSuccess: invalidate,
    onError: (err) =>
      setActionError(err instanceof Error ? err.message : t('common.error')),
  });

  const markAllMutation = useMutation({
    mutationFn: () => api.markAllNotificationsRead(),
    onMutate: () => setActionError(null),
    onSuccess: invalidate,
    onError: (err) =>
      setActionError(err instanceof Error ? err.message : t('common.error')),
  });

  const actionMutation = useMutation({
    mutationFn: (vars: { id: string; action: 'CONFIRM' | 'MARK_COMPLETED' }) =>
      api.performNotificationAction(vars.id, vars.action),
    onMutate: () => setActionError(null),
    onSuccess: invalidate,
    onError: (err) =>
      setActionError(err instanceof Error ? err.message : t('common.error')),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t('notifications.title')}
        </h1>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={tab === 'notifications' ? 'primary' : 'outline'}
            onClick={() => setTab('notifications')}
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            Notifications ({notifQuery.data?.unreadCount ?? 0} unread)
          </Button>
          <Button
            size="sm"
            variant={tab === 'reminders' ? 'primary' : 'outline'}
            onClick={() => setTab('reminders')}
          >
            <Clock className="h-4 w-4" aria-hidden="true" />
            Scheduled Reminders
          </Button>
          {tab === 'notifications' && (notifQuery.data?.unreadCount ?? 0) > 0 && (
            <Button
              size="sm"
              variant="outline"
              disabled={markAllMutation.isPending}
              onClick={() => markAllMutation.mutate()}
            >
              <CheckCheck className="h-4 w-4" aria-hidden="true" />
              {t('notifications.markAllRead')}
            </Button>
          )}
        </div>
      </div>

      {actionError && <StatePanel variant="error" message={actionError} />}

      {tab === 'notifications' ? (
        notifQuery.isLoading ? (
          <StatePanel variant="loading" message={t('common.loading')} />
        ) : notifQuery.error ? (
          <StatePanel
            variant="error"
            message={
              notifQuery.error instanceof Error
                ? notifQuery.error.message
                : t('common.error')
            }
          />
        ) : !notifQuery.data || notifQuery.data.items.length === 0 ? (
          <StatePanel variant="empty" message={t('notifications.empty')} />
        ) : (
          <div className="space-y-3">
            {notifQuery.data.items.map((n) => (
              <Card
                key={n.id}
                className={
                  n.readAt
                    ? 'bg-white dark:bg-slate-900'
                    : 'border-sky-300 bg-sky-50/40 dark:border-sky-800 dark:bg-sky-950/30'
                }
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {!n.readAt && (
                        <span className="h-2 w-2 rounded-full bg-sky-600 dark:bg-sky-400" />
                      )}
                      <h2 className="font-semibold text-slate-900 dark:text-white">
                        {n.renderedTitle}
                      </h2>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300">{n.renderedBody}</p>
                    <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-slate-500 dark:text-slate-400">
                      <span>{formatDateTimeInLocale(n.createdAt, locale, tz)}</span>
                      {n.deliveries.map((d, idx) => (
                        <span
                          key={`${n.id}-del-${idx}`}
                          className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
                            d.status === 'DELIVERED'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                              : 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300'
                          }`}
                        >
                          {d.channel}: {d.status}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {n.actions?.map((act, idx) => {
                      if (act.action === 'CONFIRM' || act.action === 'MARK_COMPLETED') {
                        const actionType = act.action;
                        return (
                          <Button
                            key={`${n.id}-act-${idx}`}
                            size="sm"
                            variant={
                              actionType === 'MARK_COMPLETED'
                                ? 'secondary'
                                : 'outline'
                            }
                            disabled={actionMutation.isPending}
                            onClick={() =>
                              actionMutation.mutate({
                                id: n.id,
                                action: actionType,
                              })
                            }
                          >
                            {t(act.labelKey)}
                          </Button>
                        );
                      }
                      return (
                        <Link
                          key={`${n.id}-act-${idx}`}
                          href={act.targetUrl}
                          className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                        >
                          {t(act.labelKey)}
                        </Link>
                      );
                    })}
                    {!n.readAt && (
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={markReadMutation.isPending}
                        onClick={() => markReadMutation.mutate(n.id)}
                      >
                        {t('notifications.markRead')}
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : remindersQuery.isLoading ? (
        <StatePanel variant="loading" message={t('common.loading')} />
      ) : remindersQuery.error ? (
        <StatePanel
          variant="error"
          message={
            remindersQuery.error instanceof Error
              ? remindersQuery.error.message
              : t('common.error')
          }
        />
      ) : !remindersQuery.data || remindersQuery.data.length === 0 ? (
        <StatePanel variant="empty" message="No reminder jobs found." />
      ) : (
        <Card>
          <ul className="space-y-2.5">
            {remindersQuery.data.map((rem) => (
              <li
                key={rem.id}
                className="flex flex-col justify-between gap-2 rounded-lg border border-slate-200 p-3 text-sm sm:flex-row sm:items-center dark:border-slate-800"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <PlanningTypeBadge type={rem.planningType} />
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {rem.activity?.title || rem.plan?.title || rem.periodKey}
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {rem.kind} ({rem.offsetLabel})
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    Scheduled:{' '}
                    {formatDateTimeInLocale(rem.scheduledFor, locale, tz)} (
                    {rem.timezone})
                  </p>
                </div>
                <span
                  className={`self-start rounded-full px-2.5 py-0.5 text-xs font-semibold sm:self-center ${
                    rem.status === 'SENT'
                      ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200'
                      : rem.status === 'PENDING'
                        ? 'bg-sky-100 text-sky-900 dark:bg-sky-950/70 dark:text-sky-200'
                        : rem.status === 'CANCELLED'
                          ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          : 'bg-rose-100 text-rose-900 dark:bg-rose-950/70 dark:text-rose-200'
                  }`}
                >
                  {rem.status}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

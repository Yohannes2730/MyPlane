'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { PlanningTypeBadge } from '@/components/shared/status-badge';
import { Button, Card, Input, StatePanel } from '@/components/ui/primitives';
import { useAuthUser } from '@/hooks/use-auth-user';
import { api } from '@/lib/api/client';
import {
  formatDateTimeInLocale,
  formatNumberLocale,
  getDefaultPeriodKey,
} from '@/lib/utils/format';
import { useI18n } from '@/providers/i18n-provider';
import type { PlanningType } from '@/types/myplane';

export function PlansView() {
  const { locale, t } = useI18n();
  const { user } = useAuthUser();
  const queryClient = useQueryClient();

  const enabledTypes =
    user?.planningPreferences
      .filter((p) => p.enabled)
      .map((p) => p.planningType) ?? (['DAILY', 'WEEKLY', 'MONTHLY', 'ANNUAL'] as PlanningType[]);

  const [filterType, setFilterType] = useState<PlanningType | 'ALL'>('ALL');
  const [planningType, setPlanningType] = useState<PlanningType>(
    enabledTypes[0] ?? 'DAILY',
  );
  const [title, setTitle] = useState('');
  const [periodKey, setPeriodKey] = useState(() =>
    getDefaultPeriodKey(enabledTypes[0] ?? 'DAILY', user?.profile.timezone ?? 'UTC'),
  );
  const [description, setDescription] = useState('');
  const [prioritiesText, setPrioritiesText] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const plansQuery = useQuery({
    queryKey: ['plans', filterType],
    queryFn: () =>
      api.listPlans({
        planningType: filterType === 'ALL' ? undefined : filterType,
        limit: 50,
      }),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      api.createPlan({
        planningType,
        title: title.trim(),
        periodKey: periodKey.trim(),
        description: description.trim() || undefined,
        notes: notes.trim() || undefined,
        priorities: prioritiesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    onSuccess: () => {
      setTitle('');
      setDescription('');
      setPrioritiesText('');
      setNotes('');
      setFormError(null);
      setShowCreate(false);
      void queryClient.invalidateQueries({ queryKey: ['plans'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['calendar'] });
    },
    onError: (err) => {
      setFormError(err instanceof Error ? err.message : t('common.error'));
    },
  });

  const confirmMutation = useMutation({
    mutationFn: (id: string) => api.confirmPlan(id),
    onMutate: () => setActionError(null),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['plans'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) =>
      setActionError(err instanceof Error ? err.message : t('common.error')),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deletePlan(id),
    onMutate: () => setActionError(null),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['plans'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['activities'] });
    },
    onError: (err) =>
      setActionError(err instanceof Error ? err.message : t('common.error')),
  });

  const handleTypeSelect = (next: PlanningType) => {
    setPlanningType(next);
    setPeriodKey(
      getDefaultPeriodKey(next, user?.profile.timezone ?? 'UTC'),
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t('plans.title')}
        </h1>
        <Button onClick={() => setShowCreate((v) => !v)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          {t('plans.createPlan')}
        </Button>
      </div>

      {actionError && <StatePanel variant="error" message={actionError} />}

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter plans by type">
        <Button
          size="sm"
          variant={filterType === 'ALL' ? 'primary' : 'outline'}
          onClick={() => setFilterType('ALL')}
        >
          All Enabled
        </Button>
        {enabledTypes.map((pt) => (
          <Button
            key={pt}
            size="sm"
            variant={filterType === pt ? 'primary' : 'outline'}
            onClick={() => setFilterType(pt)}
          >
            {t(`planningType.${pt}`)}
          </Button>
        ))}
      </div>

      {showCreate && (
        <Card>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            {t('plans.createPlan')}
          </h2>
          {formError && (
            <div className="mt-3">
              <StatePanel variant="error" message={formError} />
            </div>
          )}
          <form
            className="mt-4 grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!title.trim()) {
                setFormError('Plan title is required.');
                return;
              }
              createMutation.mutate();
            }}
          >
            <div>
              <label
                htmlFor="plan-type"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Planning Type
              </label>
              <select
                id="plan-type"
                value={planningType}
                onChange={(e) => handleTypeSelect(e.target.value as PlanningType)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {enabledTypes.map((pt) => (
                  <option key={pt} value={pt}>
                    {t(`planningType.${pt}`)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="plan-period"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                {t('plans.periodKey')} (e.g. 2026-12-16, 2026-W51, 2026-12, 2027)
              </label>
              <Input
                id="plan-period"
                value={periodKey}
                onChange={(e) => setPeriodKey(e.target.value)}
                placeholder="e.g. 2026-12-18 or 2026-W51"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="plan-title"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Title
              </label>
              <Input
                id="plan-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Focus Sprint Plan"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="plan-priorities"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                {t('plans.priorities')}
              </label>
              <Input
                id="plan-priorities"
                value={prioritiesText}
                onChange={(e) => setPrioritiesText(e.target.value)}
                placeholder="Deep work, Exercise, Reading"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="plan-notes"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                {t('plans.notes')}
              </label>
              <textarea
                id="plan-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Reserve mornings for focused work."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div className="flex gap-2 sm:col-span-2">
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? t('common.loading') : t('actions.create')}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowCreate(false)}
              >
                {t('actions.close')}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {plansQuery.isLoading ? (
        <StatePanel variant="loading" message={t('common.loading')} />
      ) : plansQuery.error ? (
        <StatePanel
          variant="error"
          message={
            plansQuery.error instanceof Error
              ? plansQuery.error.message
              : t('common.error')
          }
        />
      ) : !plansQuery.data || plansQuery.data.items.length === 0 ? (
        <StatePanel variant="empty" message={t('plans.empty')} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {plansQuery.data.items.map((plan) => (
            <Card key={plan.id} className="flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <PlanningTypeBadge type={plan.planningType} />
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {plan.periodKey}
                    </span>
                  </div>
                  {plan.confirmedAt && (
                    <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      {t('plans.confirmedAt')}{' '}
                      {formatDateTimeInLocale(
                        plan.confirmedAt,
                        locale,
                        user?.profile.timezone ?? 'UTC',
                      )}
                    </span>
                  )}
                </div>

                <Link
                  href={`/plans/${plan.id}`}
                  className="block text-lg font-semibold text-slate-900 hover:text-sky-700 hover:underline dark:text-white dark:hover:text-sky-400"
                >
                  {plan.title}
                </Link>
                {plan.description && (
                  <p className="text-sm text-slate-600 dark:text-slate-400">{plan.description}</p>
                )}

                {plan.priorities.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {plan.priorities.map((pr, idx) => (
                      <span
                        key={`${plan.id}-pr-${idx}`}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {pr}
                      </span>
                    ))}
                  </div>
                )}

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {formatNumberLocale(plan._count?.activities ?? 0, locale)}{' '}
                  activities •{' '}
                  {formatNumberLocale(plan._count?.goals ?? 0, locale)} goals
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <div className="flex gap-2">
                  <Link
                    href={`/plans/${plan.id}`}
                    className="inline-flex items-center rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
                  >
                    Open Plan
                  </Link>
                  {!plan.confirmedAt && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={confirmMutation.isPending || deleteMutation.isPending}
                      onClick={() => confirmMutation.mutate(plan.id)}
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      {t('plans.confirmPlan')}
                    </Button>
                  )}
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-rose-600 hover:bg-rose-50"
                  disabled={confirmMutation.isPending || deleteMutation.isPending}
                  onClick={() => {
                    if (
                      window.confirm(
                        'Delete this plan and cascade-remove its activities, reminders, and notifications?',
                      )
                    ) {
                      deleteMutation.mutate(plan.id);
                    }
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('actions.delete')}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

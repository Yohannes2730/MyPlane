'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { PlanningTypeBadge } from '@/components/shared/status-badge';
import { Button, Card, Input, StatePanel } from '@/components/ui/primitives';
import { api } from '@/lib/api/client';
import { useI18n } from '@/providers/i18n-provider';
import type { PlanningType } from '@/types/myplane';

export function GoalsView() {
  const { t } = useI18n();
  const queryClient = useQueryClient();

  const [planningType, setPlanningType] = useState<PlanningType>('WEEKLY');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [parentGoalId, setParentGoalId] = useState('');
  const [targetValue, setTargetValue] = useState('');
  const [unit, setUnit] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const goalsQuery = useQuery({
    queryKey: ['goals'],
    queryFn: () => api.listGoals(),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['goals'] });
    void queryClient.invalidateQueries({ queryKey: ['progress'] });
  };

  const createMutation = useMutation({
    mutationFn: () =>
      api.createGoal({
        planningType,
        title: title.trim(),
        description: description.trim() || undefined,
        parentGoalId: parentGoalId || undefined,
        targetValue: targetValue ? Number(targetValue) : undefined,
        unit: unit.trim() || undefined,
      }),
    onSuccess: () => {
      setTitle('');
      setDescription('');
      setParentGoalId('');
      setTargetValue('');
      setUnit('');
      setErrorMsg(null);
      invalidate();
    },
    onError: (err) => {
      setErrorMsg(err instanceof Error ? err.message : t('common.error'));
    },
  });

  const toggleMutation = useMutation({
    mutationFn: (g: { id: string; completed: boolean }) =>
      api.updateGoal(g.id, { completed: !g.completed }),
    onMutate: () => setActionError(null),
    onSuccess: invalidate,
    onError: (err) =>
      setActionError(err instanceof Error ? err.message : t('common.error')),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteGoal(id),
    onMutate: () => setActionError(null),
    onSuccess: invalidate,
    onError: (err) =>
      setActionError(err instanceof Error ? err.message : t('common.error')),
  });

  const parentCandidates =
    goalsQuery.data?.filter(
      (g) =>
        g.planningType === planningType ||
        (planningType === 'WEEKLY' && g.planningType === 'MONTHLY') ||
        (planningType === 'MONTHLY' && g.planningType === 'ANNUAL'),
    ) ?? [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
        {t('goals.title')}
      </h1>

      {actionError && <StatePanel variant="error" message={actionError} />}

      <Card>
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          {t('goals.createGoal')}
        </h2>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          Associate weekly goals to monthly goals, monthly goals to annual
          goals, or create sub-goals within a horizon.
        </p>

        {errorMsg && (
          <div className="mt-3">
            <StatePanel variant="error" message={errorMsg} />
          </div>
        )}

        <form
          className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            createMutation.mutate();
          }}
        >
          <div>
            <label
              htmlFor="goal-type"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Planning Type
            </label>
            <select
              id="goal-type"
              value={planningType}
              onChange={(e) => {
                setPlanningType(e.target.value as PlanningType);
                setParentGoalId('');
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="DAILY">Daily</option>
              <option value="WEEKLY">Weekly</option>
              <option value="MONTHLY">Monthly</option>
              <option value="ANNUAL">Annual</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="goal-title"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Goal Title
            </label>
            <Input
              id="goal-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Complete 12 deep study sessions"
              required
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label
              htmlFor="goal-description"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Description (Optional)
            </label>
            <textarea
              id="goal-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Study for 45 minutes on weekday evenings."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="goal-parent"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              {t('goals.parentGoal')}
            </label>
            <select
              id="goal-parent"
              value={parentGoalId}
              onChange={(e) => setParentGoalId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="">None</option>
              {parentCandidates.map((g) => (
                <option key={g.id} value={g.id}>
                  [{g.planningType}] {g.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="goal-target"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Target Value (Optional)
            </label>
            <Input
              id="goal-target"
              type="number"
              min="1"
              value={targetValue}
              onChange={(e) => setTargetValue(e.target.value)}
              placeholder="e.g. 12"
            />
          </div>

          <div>
            <label
              htmlFor="goal-unit"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Unit (Optional)
            </label>
            <Input
              id="goal-unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="e.g. sessions"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <Button type="submit" disabled={createMutation.isPending}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              {createMutation.isPending
                ? t('common.loading')
                : t('goals.createGoal')}
            </Button>
          </div>
        </form>
      </Card>

      {goalsQuery.isLoading ? (
        <StatePanel variant="loading" message={t('common.loading')} />
      ) : goalsQuery.error ? (
        <StatePanel
          variant="error"
          message={
            goalsQuery.error instanceof Error
              ? goalsQuery.error.message
              : t('common.error')
          }
        />
      ) : !goalsQuery.data || goalsQuery.data.length === 0 ? (
        <StatePanel variant="empty" message={t('goals.empty')} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {goalsQuery.data.map((g) => (
            <Card key={g.id} className="flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <PlanningTypeBadge type={g.planningType} />
                  {g.completed && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Completed
                    </span>
                  )}
                </div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  {g.title}
                </h3>
                {g.parentGoal && (
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Parent: {g.parentGoal.title} ({g.parentGoal.planningType})
                  </p>
                )}
                {g.targetValue && (
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Target: {g.currentValue ?? 0} / {g.targetValue} {g.unit ?? ''}
                  </p>
                )}
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Linked activities: {g._count?.activities ?? 0} • Sub-goals:{' '}
                  {g._count?.subGoals ?? 0}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                <Button
                  size="sm"
                  variant={g.completed ? 'outline' : 'secondary'}
                  disabled={toggleMutation.isPending}
                  onClick={() =>
                    toggleMutation.mutate({ id: g.id, completed: g.completed })
                  }
                >
                  {g.completed ? 'Reopen Goal' : 'Complete Goal'}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-rose-600"
                  disabled={deleteMutation.isPending}
                  aria-label={`Delete goal ${g.title}`}
                  onClick={() => deleteMutation.mutate(g.id)}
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

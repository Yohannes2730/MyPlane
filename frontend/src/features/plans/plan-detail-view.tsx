'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Check, Pencil, Play, Plus, Trash2, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  ActivityStatusBadge,
  PlanningTypeBadge,
  PriorityBadge,
} from '@/components/shared/status-badge';
import { Button, Card, Input, StatePanel } from '@/components/ui/primitives';
import { useAuthUser } from '@/hooks/use-auth-user';
import { api } from '@/lib/api/client';
import {
  formatDateTimeInLocale,
  formatLocalDateString,
  getDefaultPeriodKey,
} from '@/lib/utils/format';
import { useI18n } from '@/providers/i18n-provider';
import type { ActivityItem, PriorityLevel } from '@/types/myplane';

export function PlanDetailView({ planId }: { planId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { locale, t } = useI18n();
  const { user } = useAuthUser();

  const planQuery = useQuery({
    queryKey: ['plan', planId],
    queryFn: () => api.getPlan(planId),
  });

  const goalsQuery = useQuery({
    queryKey: ['goals'],
    queryFn: () => api.listGoals(),
  });

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.listCategories(),
  });

  // Activity form state
  const [actTitle, setActTitle] = useState('');
  const [actDate, setActDate] = useState(() =>
    getDefaultPeriodKey('DAILY', user?.profile.timezone ?? 'UTC'),
  );
  const [actStart, setActStart] = useState('');
  const [actEnd, setActEnd] = useState('');
  const [actPriority, setActPriority] = useState<PriorityLevel>('MEDIUM');
  const [actGoalId, setActGoalId] = useState('');
  const [actCategoryId, setActCategoryId] = useState('');
  const [actReminders, setActReminders] = useState('10, 5, 1');
  const [actError, setActError] = useState<string | null>(null);

  // Goal form state
  const [goalTitle, setGoalTitle] = useState('');
  const [goalParentId, setGoalParentId] = useState('');
  const [goalError, setGoalError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Edit plan state
  const [editingPlan, setEditingPlan] = useState(false);
  const [editPlanTitle, setEditPlanTitle] = useState('');
  const [editPlanDesc, setEditPlanDesc] = useState('');
  const [editPlanNotes, setEditPlanNotes] = useState('');
  const [editPlanPriorities, setEditPlanPriorities] = useState('');

  // Reschedule state
  const [rescheduleTarget, setRescheduleTarget] = useState<ActivityItem | null>(
    null,
  );
  const [rescheduleTitle, setRescheduleTitle] = useState('');
  const [resDate, setResDate] = useState('');
  const [resStart, setResStart] = useState('');
  const [resEnd, setResEnd] = useState('');

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['plan', planId] });
    void queryClient.invalidateQueries({ queryKey: ['plans'] });
    void queryClient.invalidateQueries({ queryKey: ['activities'] });
    void queryClient.invalidateQueries({ queryKey: ['goals'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    void queryClient.invalidateQueries({ queryKey: ['reminders'] });
  };

  const confirmPlanMutation = useMutation({
    mutationFn: () => api.confirmPlan(planId),
    onMutate: () => setActionError(null),
    onSuccess: invalidate,
    onError: (err) =>
      setActionError(err instanceof Error ? err.message : t('common.error')),
  });

  const updatePlanMutation = useMutation({
    mutationFn: () =>
      api.updatePlan(planId, {
        title: editPlanTitle.trim(),
        description: editPlanDesc.trim() || null,
        notes: editPlanNotes.trim() || null,
        priorities: editPlanPriorities
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    onMutate: () => setActionError(null),
    onSuccess: () => {
      setEditingPlan(false);
      invalidate();
    },
    onError: (err) =>
      setActionError(err instanceof Error ? err.message : t('common.error')),
  });

  const deletePlanMutation = useMutation({
    mutationFn: () => api.deletePlan(planId),
    onMutate: () => setActionError(null),
    onSuccess: () => {
      invalidate();
      router.replace('/plans');
    },
    onError: (err) =>
      setActionError(err instanceof Error ? err.message : t('common.error')),
  });

  const createGoalMutation = useMutation({
    mutationFn: () =>
      api.createGoal({
        planId,
        planningType: planQuery.data!.planningType,
        title: goalTitle.trim(),
        parentGoalId: goalParentId || undefined,
      }),
    onSuccess: () => {
      setGoalTitle('');
      setGoalParentId('');
      setGoalError(null);
      invalidate();
    },
    onError: (err) => {
      setGoalError(err instanceof Error ? err.message : t('common.error'));
    },
  });

  const toggleGoalMutation = useMutation({
    mutationFn: (g: { id: string; completed: boolean }) =>
      api.updateGoal(g.id, { completed: !g.completed }),
    onMutate: () => setActionError(null),
    onSuccess: invalidate,
    onError: (err) =>
      setActionError(err instanceof Error ? err.message : t('common.error')),
  });

  const createActivityMutation = useMutation({
    mutationFn: () => {
      const parsedMinutes = actReminders
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isInteger(n) && n > 0);

      return api.createActivity({
        planId,
        title: actTitle.trim(),
        scheduledDate: actDate,
        startTime: actStart || undefined,
        endTime: actEnd || undefined,
        priority: actPriority,
        goalId: actGoalId || undefined,
        categoryId: actCategoryId || undefined,
        reminderMinutes: parsedMinutes.length > 0 ? parsedMinutes : undefined,
      });
    },
    onSuccess: () => {
      setActTitle('');
      setActStart('');
      setActEnd('');
      setActError(null);
      invalidate();
    },
    onError: (err) => {
      setActError(err instanceof Error ? err.message : t('common.error'));
    },
  });

  const activityActionMutation = useMutation({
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
    mutationFn: () => {
      if (!rescheduleTarget) {
        throw new Error('Choose an activity to edit.');
      }
      return api.updateActivity(rescheduleTarget.id, {
        title: rescheduleTitle.trim(),
        scheduledDate: resDate,
        startTime: resStart || null,
        endTime: resEnd || null,
      });
    },
    onSuccess: () => {
      setRescheduleTarget(null);
      invalidate();
    },
    onError: (err) =>
      setActionError(err instanceof Error ? err.message : t('common.error')),
  });

  if (planQuery.isLoading) {
    return <StatePanel variant="loading" message={t('common.loading')} />;
  }
  if (planQuery.error || !planQuery.data) {
    return (
      <StatePanel
        variant="error"
        message={
          planQuery.error instanceof Error
            ? planQuery.error.message
            : 'Plan not found'
        }
      />
    );
  }

  const plan = planQuery.data;
  const tz = user?.profile.timezone ?? 'UTC';
  const eligibleActivityGoals =
    goalsQuery.data?.filter(
      (g) =>
        g.planningType === plan.planningType ||
        (plan.planningType === 'DAILY' && g.planningType === 'WEEKLY'),
    ) ?? [];
  const eligibleParentGoals =
    goalsQuery.data?.filter(
      (g) =>
        g.planningType === plan.planningType ||
        (plan.planningType === 'WEEKLY' && g.planningType === 'MONTHLY') ||
        (plan.planningType === 'MONTHLY' && g.planningType === 'ANNUAL'),
    ) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/plans"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Plans
        </Link>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={updatePlanMutation.isPending}
            onClick={() => {
              setEditPlanTitle(plan.title);
              setEditPlanDesc(plan.description ?? '');
              setEditPlanNotes(plan.notes ?? '');
              setEditPlanPriorities((plan.priorities ?? []).join(', '));
              setEditingPlan((v) => !v);
            }}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit Plan
          </Button>
          {!plan.confirmedAt && (
            <Button
              variant="outline"
              size="sm"
              disabled={confirmPlanMutation.isPending || deletePlanMutation.isPending}
              onClick={() => confirmPlanMutation.mutate()}
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              {t('plans.confirmPlan')}
            </Button>
          )}
          <Button
            variant="danger"
            size="sm"
            disabled={confirmPlanMutation.isPending || deletePlanMutation.isPending}
            onClick={() => {
              if (window.confirm('Delete this plan and all its activities?')) {
                deletePlanMutation.mutate();
              }
            }}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            {t('actions.delete')}
          </Button>
        </div>
      </div>

      {actionError && <StatePanel variant="error" message={actionError} />}

      <Card>
        <div className="flex flex-wrap items-center gap-2">
          <PlanningTypeBadge type={plan.planningType} />
          <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {plan.periodKey}
          </span>
          {plan.confirmedAt && (
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200">
              {t('plans.confirmedAt')}:{' '}
              {formatDateTimeInLocale(plan.confirmedAt, locale, tz)}
            </span>
          )}
        </div>
        <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{plan.title}</h1>
        {plan.description && (
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{plan.description}</p>
        )}
        {plan.notes && (
          <div className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {t('plans.notes')}
            </p>
            <p className="mt-1 whitespace-pre-wrap">{plan.notes}</p>
          </div>
        )}
        {editingPlan && (
          <form
            className="mt-4 grid gap-3 rounded-lg border border-sky-200 bg-sky-50/50 p-4 sm:grid-cols-2 dark:border-sky-800 dark:bg-sky-950/30"
            onSubmit={(e) => {
              e.preventDefault();
              if (!editPlanTitle.trim()) return;
              updatePlanMutation.mutate();
            }}
          >
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Title
              </label>
              <Input
                value={editPlanTitle}
                onChange={(e) => setEditPlanTitle(e.target.value)}
                placeholder="e.g. Focus Sprint Plan"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Description
              </label>
              <Input
                value={editPlanDesc}
                onChange={(e) => setEditPlanDesc(e.target.value)}
                placeholder="e.g. A focused plan for this week's priorities."
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t('plans.priorities')}
              </label>
              <Input
                value={editPlanPriorities}
                onChange={(e) => setEditPlanPriorities(e.target.value)}
                placeholder="e.g. Deep Work, Reading, Exercise"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t('plans.notes')}
              </label>
              <textarea
                rows={2}
                value={editPlanNotes}
                onChange={(e) => setEditPlanNotes(e.target.value)}
                placeholder="e.g. Reserve mornings for focused work."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div className="flex gap-2 sm:col-span-2">
              <Button
                type="submit"
                size="sm"
                disabled={updatePlanMutation.isPending}
              >
                {t('actions.save')}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setEditingPlan(false)}
              >
                {t('actions.close')}
              </Button>
            </div>
          </form>
        )}
      </Card>

      {/* Plan Goals */}
      <Card>
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Plan Goals</h2>
        {goalError && (
          <div className="mt-2">
            <StatePanel variant="error" message={goalError} />
          </div>
        )}
        <form
          className="mt-3 flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            if (!goalTitle.trim()) return;
            createGoalMutation.mutate();
          }}
        >
          <Input
            aria-label="Goal title"
            placeholder="e.g. Finish the project proposal"
            value={goalTitle}
            onChange={(e) => setGoalTitle(e.target.value)}
            required
          />
          <select
            aria-label={t('goals.parentGoal')}
            value={goalParentId}
            onChange={(e) => setGoalParentId(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            <option value="">No parent goal</option>
            {eligibleParentGoals.map((g) => (
              <option key={g.id} value={g.id}>
                [{g.planningType}] {g.title}
              </option>
            ))}
          </select>
          <Button type="submit" disabled={createGoalMutation.isPending}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            {createGoalMutation.isPending ? t('common.loading') : 'Add Goal'}
          </Button>
        </form>

        <ul className="mt-4 space-y-2">
          {plan.goals.length === 0 ? (
            <StatePanel variant="empty" message="No goals added to this plan yet." />
          ) : (
            plan.goals.map((g) => (
              <li
                key={g.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-2.5 text-sm dark:border-slate-800"
              >
                <div>
                  <span
                    className={
                      g.completed
                        ? 'font-medium text-slate-500 line-through dark:text-slate-500'
                        : 'font-medium text-slate-900 dark:text-slate-100'
                    }
                  >
                    {g.title}
                  </span>
                  {g.parentGoal && (
                    <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                      → {g.parentGoal.title} ({g.parentGoal.planningType})
                    </span>
                  )}
                </div>
                <Button
                  size="sm"
                  variant={g.completed ? 'outline' : 'secondary'}
                  disabled={toggleGoalMutation.isPending}
                  onClick={() =>
                    toggleGoalMutation.mutate({
                      id: g.id,
                      completed: g.completed,
                    })
                  }
                >
                  {g.completed ? 'Completed' : 'Mark Goal Done'}
                </Button>
              </li>
            ))
          )}
        </ul>
      </Card>

      {/* Add Activity */}
      <Card>
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          {t('activities.createActivity')}
        </h2>
        {actError && (
          <div className="mt-3">
            <StatePanel variant="error" message={actError} />
          </div>
        )}
        <form
          className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!actTitle.trim()) return;
            createActivityMutation.mutate();
          }}
        >
          <div className="sm:col-span-2 lg:col-span-3">
            <label
              htmlFor="act-title"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Activity Title
            </label>
            <Input
              id="act-title"
              value={actTitle}
              onChange={(e) => setActTitle(e.target.value)}
              placeholder="e.g. Write SRS architecture review"
              required
            />
          </div>

          <div>
            <label
              htmlFor="act-date"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              {t('activities.scheduledDate')}
            </label>
            <Input
              id="act-date"
              type="date"
              placeholder="2026-12-18"
              value={actDate}
              onChange={(e) => setActDate(e.target.value)}
              required
            />
          </div>

          <div>
            <label
              htmlFor="act-start"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              {t('activities.startTime')}
            </label>
            <Input
              id="act-start"
              type="time"
              placeholder="09:30"
              value={actStart}
              onChange={(e) => setActStart(e.target.value)}
            />
          </div>

          <div>
            <label
              htmlFor="act-end"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              {t('activities.endTime')}
            </label>
            <Input
              id="act-end"
              type="time"
              placeholder="10:30"
              value={actEnd}
              onChange={(e) => setActEnd(e.target.value)}
            />
          </div>

          <div>
            <label
              htmlFor="act-priority"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Priority
            </label>
            <select
              id="act-priority"
              value={actPriority}
              onChange={(e) => setActPriority(e.target.value as PriorityLevel)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="act-category"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Category (Optional)
            </label>
            <select
              id="act-category"
              value={actCategoryId}
              onChange={(e) => setActCategoryId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="">None</option>
              {categoriesQuery.data?.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="act-goal"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Associated Goal (Optional)
            </label>
            <select
              id="act-goal"
              value={actGoalId}
              onChange={(e) => setActGoalId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="">None</option>
              {eligibleActivityGoals.map((g) => (
                <option key={g.id} value={g.id}>
                  [{g.planningType}] {g.title}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="act-reminders"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              {t('activities.reminderOffsets')}
            </label>
            <Input
              id="act-reminders"
              value={actReminders}
              onChange={(e) => setActReminders(e.target.value)}
              placeholder="10, 5, 1"
            />
          </div>

          <div className="flex items-end">
            <Button
              type="submit"
              className="w-full"
              disabled={createActivityMutation.isPending}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {createActivityMutation.isPending
                ? t('common.loading')
                : t('activities.createActivity')}
            </Button>
          </div>
        </form>
      </Card>

      {/* Edit Activity */}
      {rescheduleTarget && (
        <Card className="border-sky-300 bg-sky-50/70 dark:border-sky-800 dark:bg-sky-950/40">
          <h3 className="font-semibold text-slate-900 dark:text-white">
            Edit activity
          </h3>
          <form
            className="mt-3 grid gap-3 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!rescheduleTitle.trim()) return;
              rescheduleMutation.mutate();
            }}
          >
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Activity
              </label>
              <Input
                aria-label="Activity title"
                value={rescheduleTitle}
                onChange={(e) => setRescheduleTitle(e.target.value)}
                placeholder="e.g. Finish the project proposal"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t('activities.scheduledDate')}
              </label>
              <Input
                aria-label={t('activities.scheduledDate')}
                type="date"
                placeholder="2026-12-18"
                value={resDate}
                onChange={(e) => setResDate(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t('activities.startTime')}
              </label>
              <Input
                aria-label={t('activities.startTime')}
                type="time"
                placeholder="09:30"
                value={resStart}
                onChange={(e) => setResStart(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t('activities.endTime')}
              </label>
              <Input
                aria-label={t('activities.endTime')}
                type="time"
                placeholder="10:30"
                value={resEnd}
                onChange={(e) => setResEnd(e.target.value)}
              />
            </div>
            {rescheduleMutation.error && (
              <div className="sm:col-span-2">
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
            <div className="flex gap-2 sm:col-span-2">
              <Button type="submit" disabled={rescheduleMutation.isPending}>
                {rescheduleMutation.isPending
                  ? t('common.loading')
                  : t('actions.save')}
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

      {/* Plan Activities List */}
      <Card>
        <h2 className="mb-3 text-base font-semibold text-slate-900 dark:text-white">
          Activities ({plan.activities.length})
        </h2>
        {plan.activities.length === 0 ? (
          <StatePanel
            variant="empty"
            message="No activities in this plan yet. Create one above."
          />
        ) : (
          <ul className="space-y-3">
            {plan.activities.map((act) => (
              <li
                key={act.id}
                className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 p-3.5 sm:flex-row sm:items-center dark:border-slate-800"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {act.title}
                    </span>
                    <ActivityStatusBadge status={act.status} />
                    <PriorityBadge priority={act.priority} />
                    {act.category && (
                      <span
                        className="rounded px-2 py-0.5 text-xs font-medium text-white"
                        style={{ backgroundColor: act.category.color }}
                      >
                        {act.category.name}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {formatLocalDateString(act.scheduledDate, locale)}
                    {act.startTime ? ` • ${act.startTime}` : ''}
                    {act.endTime ? `–${act.endTime}` : ''}
                    {act.goal ? ` • Goal: ${act.goal.title}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {act.status === 'PENDING' && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={activityActionMutation.isPending}
                      onClick={() =>
                        activityActionMutation.mutate({
                          action: 'confirm',
                          id: act.id,
                        })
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
                      disabled={activityActionMutation.isPending}
                      onClick={() =>
                        activityActionMutation.mutate({
                          action: 'start',
                          id: act.id,
                        })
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
                        disabled={activityActionMutation.isPending}
                        onClick={() =>
                          activityActionMutation.mutate({
                            action: 'complete',
                            id: act.id,
                          })
                        }
                      >
                        {t('actions.complete')}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={activityActionMutation.isPending}
                        onClick={() =>
                          activityActionMutation.mutate({
                            action: 'cancel',
                            id: act.id,
                          })
                        }
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('actions.cancel')}
                      </Button>
                    </>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={activityActionMutation.isPending}
                    onClick={() => {
                      rescheduleMutation.reset();
                      setRescheduleTarget(act);
                      setRescheduleTitle(act.title);
                      setResDate(act.scheduledDate);
                      setResStart(act.startTime ?? '');
                      setResEnd(act.endTime ?? '');
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </Button>
                  {(act.status === 'COMPLETED' ||
                    act.status === 'CANCELLED' ||
                    act.status === 'MISSED') && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={activityActionMutation.isPending}
                      onClick={() =>
                        activityActionMutation.mutate({
                          action: 'reopen',
                          id: act.id,
                        })
                      }
                    >
                      {t('actions.reopen')}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-rose-600"
                    disabled={activityActionMutation.isPending}
                    aria-label={`Delete activity ${act.title}`}
                    onClick={() =>
                      activityActionMutation.mutate({
                        action: 'delete',
                        id: act.id,
                      })
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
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

type ActivityDraft = {
  id: number;
  title: string;
  scheduledDate: string;
  startTime: string;
  endTime: string;
};

class PartialPlanCreationError extends Error {
  constructor(
    readonly planId: string,
    cause: unknown,
  ) {
    const reason = cause instanceof Error ? ` ${cause.message}` : '';
    super(
      `The plan was saved, but an activity could not be saved.${reason} Open the plan to review its activities.`,
    );
    this.name = 'PartialPlanCreationError';
  }
}

function getPeriodStartDate(type: PlanningType, periodKey: string): string {
  if (type === 'DAILY' && /^\d{4}-\d{2}-\d{2}$/.test(periodKey)) {
    return periodKey;
  }
  if (type === 'MONTHLY' && /^\d{4}-\d{2}$/.test(periodKey)) {
    return `${periodKey}-01`;
  }
  if (type === 'ANNUAL' && /^\d{4}$/.test(periodKey)) {
    return `${periodKey}-01-01`;
  }

  const match = /^(\d{4})-W(\d{2})$/.exec(periodKey);
  if (type !== 'WEEKLY' || !match) {
    return getDefaultPeriodKey('DAILY');
  }

  const year = Number(match[1]);
  const week = Number(match[2]);
  if (week < 1 || week > 53) return getDefaultPeriodKey('DAILY');
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const mondayOffset = (jan4.getUTCDay() + 6) % 7;
  jan4.setUTCDate(jan4.getUTCDate() - mondayOffset + (week - 1) * 7);
  return jan4.toISOString().slice(0, 10);
}

function getPeriodEndDate(type: PlanningType, periodKey: string): string {
  const start = getPeriodStartDate(type, periodKey);
  if (type === 'DAILY') return start;
  if (type === 'ANNUAL' && /^\d{4}$/.test(periodKey)) {
    return `${periodKey}-12-31`;
  }

  const end = new Date(`${start}T00:00:00.000Z`);
  if (type === 'WEEKLY') {
    end.setUTCDate(end.getUTCDate() + 6);
  } else if (type === 'MONTHLY' && /^\d{4}-\d{2}$/.test(periodKey)) {
    const [year, month] = periodKey.split('-').map(Number);
    end.setUTCFullYear(year, month, 0);
  }
  return end.toISOString().slice(0, 10);
}

export function PlansView() {
  const { locale, t } = useI18n();
  const { user } = useAuthUser();
  const router = useRouter();
  const queryClient = useQueryClient();

  const enabledTypes =
    user?.planningPreferences
      .filter((p) => p.enabled)
      .map((p) => p.planningType) ?? (['DAILY', 'WEEKLY', 'MONTHLY', 'ANNUAL'] as PlanningType[]);
  const initialPlanningType = enabledTypes[0] ?? 'DAILY';

  const [filterType, setFilterType] = useState<PlanningType | 'ALL'>('ALL');
  const [planningType, setPlanningType] =
    useState<PlanningType>(initialPlanningType);
  const [title, setTitle] = useState('');
  const [periodKey, setPeriodKey] = useState(() =>
    getDefaultPeriodKey(initialPlanningType, user?.profile.timezone ?? 'UTC'),
  );
  const [description, setDescription] = useState('');
  const [prioritiesText, setPrioritiesText] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [partialPlanId, setPartialPlanId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [activityDrafts, setActivityDrafts] = useState<ActivityDraft[]>([
    {
      id: 0,
      title: '',
      scheduledDate: getPeriodStartDate(
        initialPlanningType,
        getDefaultPeriodKey(
          initialPlanningType,
          user?.profile.timezone ?? 'UTC',
        ),
      ),
      startTime: '',
      endTime: '',
    },
  ]);
  const nextActivityDraftId = useRef(1);

  const plansQuery = useQuery({
    queryKey: ['plans', filterType],
    queryFn: () =>
      api.listPlans({
        planningType: filterType === 'ALL' ? undefined : filterType,
        limit: 50,
      }),
  });

  const createMutation = useMutation({
    mutationFn: async (input: {
      planningType: PlanningType;
      title: string;
      periodKey: string;
      description?: string;
      notes?: string;
      priorities: string[];
      activities: Array<Omit<ActivityDraft, 'id'>>;
    }) => {
      const { activities, ...planInput } = input;
      const plan = await api.createPlan(planInput);
      try {
        for (const activity of activities) {
          await api.createActivity({
            planId: plan.id,
            title: activity.title,
            scheduledDate: activity.scheduledDate,
            startTime: activity.startTime || undefined,
            endTime: activity.endTime || undefined,
            reminderMinutes: [10, 5, 1],
          });
        }
      } catch (error) {
        throw new PartialPlanCreationError(plan.id, error);
      }
      return plan;
    },
    onSuccess: (plan) => {
      setTitle('');
      setDescription('');
      setPrioritiesText('');
      setNotes('');
      setFormError(null);
      setShowCreate(false);
      void queryClient.invalidateQueries({ queryKey: ['plans'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['calendar'] });
      void queryClient.invalidateQueries({ queryKey: ['activities'] });
      router.push(`/plans/${plan.id}`);
    },
    onError: (err) => {
      if (err instanceof PartialPlanCreationError) {
        setPartialPlanId(err.planId);
        void queryClient.invalidateQueries({ queryKey: ['plans'] });
        void queryClient.invalidateQueries({ queryKey: ['activities'] });
        void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      }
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
    const previousStart = getPeriodStartDate(planningType, periodKey);
    const nextPeriodKey = getDefaultPeriodKey(
      next,
      user?.profile.timezone ?? 'UTC',
    );
    const nextStart = getPeriodStartDate(next, nextPeriodKey);
    const nextEnd = getPeriodEndDate(next, nextPeriodKey);
    setPlanningType(next);
    setPeriodKey(nextPeriodKey);
    setActivityDrafts((drafts) =>
      drafts.map((draft) => ({
        ...draft,
        scheduledDate:
          draft.scheduledDate === previousStart ||
          draft.scheduledDate < nextStart ||
          draft.scheduledDate > nextEnd
            ? nextStart
            : draft.scheduledDate,
      })),
    );
  };

  const handlePeriodChange = (nextPeriodKey: string) => {
    const previousStart = getPeriodStartDate(planningType, periodKey);
    const nextStart = getPeriodStartDate(planningType, nextPeriodKey);
    const nextEnd = getPeriodEndDate(planningType, nextPeriodKey);
    setPeriodKey(nextPeriodKey);
    setActivityDrafts((drafts) =>
      drafts.map((draft) => ({
        ...draft,
        scheduledDate:
          draft.scheduledDate === previousStart ||
          draft.scheduledDate < nextStart ||
          draft.scheduledDate > nextEnd
            ? nextStart
            : draft.scheduledDate,
      })),
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t('plans.title')}
        </h1>
        <Button
          onClick={() => {
            setPartialPlanId(null);
            setFormError(null);
            setShowCreate((v) => !v);
          }}
        >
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
              if (!periodKey.trim()) {
                setFormError('Choose a day or planning period.');
                return;
              }
              const hasIncompleteActivity = activityDrafts.some(
                (activity) =>
                  (activity.title.trim() ||
                    activity.startTime ||
                    activity.endTime) &&
                  (!activity.title.trim() ||
                    Boolean(activity.startTime) !==
                      Boolean(activity.endTime) ||
                    (activity.startTime &&
                      activity.endTime <= activity.startTime)),
              );
              const periodStart = getPeriodStartDate(planningType, periodKey);
              const periodEnd = getPeriodEndDate(planningType, periodKey);
              const hasOutOfPeriodActivity = activityDrafts.some(
                (activity) =>
                  activity.title.trim() &&
                  (activity.scheduledDate < periodStart ||
                    activity.scheduledDate > periodEnd),
              );
              if (hasIncompleteActivity || hasOutOfPeriodActivity) {
                setFormError(
                  hasOutOfPeriodActivity
                    ? 'Schedule dates must be inside the selected plan period.'
                    : 'Each schedule item needs a title and either both times or no times. End time must be after start time.',
                );
                return;
              }
              setFormError(null);
              createMutation.mutate({
                planningType,
                title: title.trim(),
                periodKey: periodKey.trim(),
                description: description.trim() || undefined,
                notes: notes.trim() || undefined,
                priorities: prioritiesText
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean),
                activities: activityDrafts
                  .filter((activity) => activity.title.trim())
                  .map((activity) => ({
                    title: activity.title.trim(),
                    scheduledDate: activity.scheduledDate,
                    startTime: activity.startTime,
                    endTime: activity.endTime,
                  })),
              });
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
                {planningType === 'DAILY'
                  ? 'Plan date'
                  : `${t(`planningType.${planningType}`)} period`}
              </label>
              <Input
                id="plan-period"
                type={
                  planningType === 'DAILY'
                    ? 'date'
                    : planningType === 'WEEKLY'
                      ? 'week'
                      : planningType === 'MONTHLY'
                        ? 'month'
                        : 'number'
                }
                placeholder={
                  planningType === 'DAILY'
                    ? '2026-12-18'
                    : planningType === 'WEEKLY'
                      ? '2026-W51'
                      : planningType === 'MONTHLY'
                        ? '2026-12'
                        : '2026'
                }
                min={planningType === 'ANNUAL' ? 1900 : undefined}
                max={planningType === 'ANNUAL' ? 9999 : undefined}
                step={planningType === 'ANNUAL' ? 1 : undefined}
                value={periodKey}
                onChange={(e) => handlePeriodChange(e.target.value)}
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

            <div className="space-y-3 sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Schedule items
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Add activities such as reading or a break. You can edit them later.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setActivityDrafts((drafts) => [
                      ...drafts,
                      {
                        id: nextActivityDraftId.current++,
                        title: '',
                        scheduledDate: getPeriodStartDate(
                          planningType,
                          periodKey,
                        ),
                        startTime: '',
                        endTime: '',
                      },
                    ])
                  }
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add activity
                </Button>
              </div>
              {activityDrafts.map((activity, index) => (
                <div
                  key={activity.id}
                  className="grid gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800 sm:grid-cols-2 lg:grid-cols-4"
                >
                  <div className="sm:col-span-2 lg:col-span-4">
                    <label
                      htmlFor={`activity-title-${activity.id}`}
                      className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Activity {index + 1}
                    </label>
                    <Input
                      id={`activity-title-${activity.id}`}
                      value={activity.title}
                      placeholder="e.g. Read biology"
                      onChange={(e) =>
                        setActivityDrafts((drafts) =>
                          drafts.map((draft) =>
                            draft.id === activity.id
                              ? { ...draft, title: e.target.value }
                              : draft,
                          ),
                        )
                      }
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`activity-date-${activity.id}`}
                      className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Date
                    </label>
                    <Input
                      id={`activity-date-${activity.id}`}
                      type="date"
                      placeholder="2026-12-18"
                      value={activity.scheduledDate}
                      min={getPeriodStartDate(planningType, periodKey)}
                      max={getPeriodEndDate(planningType, periodKey)}
                      required={Boolean(activity.title.trim())}
                      onChange={(e) =>
                        setActivityDrafts((drafts) =>
                          drafts.map((draft) =>
                            draft.id === activity.id
                              ? { ...draft, scheduledDate: e.target.value }
                              : draft,
                          ),
                        )
                      }
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`activity-start-${activity.id}`}
                      className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Start time
                    </label>
                    <Input
                      id={`activity-start-${activity.id}`}
                      type="time"
                      placeholder="09:30"
                      value={activity.startTime}
                      onChange={(e) =>
                        setActivityDrafts((drafts) =>
                          drafts.map((draft) =>
                            draft.id === activity.id
                              ? { ...draft, startTime: e.target.value }
                              : draft,
                          ),
                        )
                      }
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`activity-end-${activity.id}`}
                      className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      End time
                    </label>
                    <Input
                      id={`activity-end-${activity.id}`}
                      type="time"
                      placeholder="10:30"
                      value={activity.endTime}
                      onChange={(e) =>
                        setActivityDrafts((drafts) =>
                          drafts.map((draft) =>
                            draft.id === activity.id
                              ? { ...draft, endTime: e.target.value }
                              : draft,
                          ),
                        )
                      }
                    />
                  </div>
                  <div className="flex items-end">
                    {activityDrafts.length > 1 && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        aria-label={`Remove activity ${index + 1}`}
                        onClick={() =>
                          setActivityDrafts((drafts) =>
                            drafts.filter((draft) => draft.id !== activity.id),
                          )
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Remove
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-2 sm:col-span-2">
              <Button
                type="submit"
                disabled={createMutation.isPending || Boolean(partialPlanId)}
              >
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
            {partialPlanId && (
              <div className="sm:col-span-2">
                <Link
                  href={`/plans/${partialPlanId}`}
                  className="font-medium text-sky-700 underline dark:text-sky-400"
                >
                  Open the saved plan
                </Link>
              </div>
            )}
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

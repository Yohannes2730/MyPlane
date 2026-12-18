'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Eye, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { PlanningTypeBadge } from '@/components/shared/status-badge';
import { Button, Card, Input, StatePanel } from '@/components/ui/primitives';
import { useAuthUser } from '@/hooks/use-auth-user';
import { usePushNotifications } from '@/hooks/use-push-notifications';
import { api } from '@/lib/api/client';
import { COMMON_TIMEZONES } from '@/lib/utils/format';
import { useI18n } from '@/providers/i18n-provider';
import { useTheme, type ThemePreference } from '@/providers/theme-provider';
import type { PlanDetail, PlanningType, UserProfileResponse } from '@/types/myplane';

export function SettingsView() {
  const { user } = useAuthUser();
  if (!user) return null;
  return <SettingsContent key={user.id} user={user} />;
}

function SettingsContent({ user }: { user: UserProfileResponse }) {
  const { setLocale, t } = useI18n();
  const { preference, setTheme } = useTheme();
  const { invalidateAll } = useAuthUser();
  const queryClient = useQueryClient();
  const push = usePushNotifications();

  const [name, setName] = useState(user.name);
  const [localeInput, setLocaleInput] = useState(user.profile.locale);
  const [timezone, setTimezone] = useState(user.profile.timezone);

  const [inApp, setInApp] = useState(user.profile.inAppNotifications);
  const [pushPref, setPushPref] = useState(user.profile.pushNotifications);
  const [emailPref, setEmailPref] = useState(user.profile.emailNotifications);

  const [dailyEnabled, setDailyEnabled] = useState(user.profile.dailyRemindersEnabled);
  const [dailyMinutes, setDailyMinutes] = useState(user.profile.dailyReminderMinutes.join(', '));
  const [weeklyEnabled, setWeeklyEnabled] = useState(user.profile.weeklyRemindersEnabled);
  const [weeklyPrepTime, setWeeklyPrepTime] = useState(user.profile.weeklyPrepTime);
  const [weeklyStartTime, setWeeklyStartTime] = useState(user.profile.weeklyStartTime);
  const [monthlyEnabled, setMonthlyEnabled] = useState(user.profile.monthlyRemindersEnabled);
  const [monthlyPrepDays, setMonthlyPrepDays] = useState(user.profile.monthlyPrepDays.join(', '));
  const [monthlyPrepTime, setMonthlyPrepTime] = useState(user.profile.monthlyPrepTime);
  const [monthlyStartTime, setMonthlyStartTime] = useState(user.profile.monthlyStartTime);
  const [annualEnabled, setAnnualEnabled] = useState(user.profile.annualRemindersEnabled);
  const [annualPrepMonths, setAnnualPrepMonths] = useState(String(user.profile.annualPrepMonths));
  const [annualPrepDays, setAnnualPrepDays] = useState(user.profile.annualPrepDays.join(', '));
  const [annualPrepTime, setAnnualPrepTime] = useState(user.profile.annualPrepTime);
  const [annualStartTime, setAnnualStartTime] = useState(user.profile.annualStartTime);

  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState('#2563eb');

  const [statusMsg, setStatusMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [preservedPreview, setPreservedPreview] = useState<{
    planningType: PlanningType;
    plans: PlanDetail[];
  } | null>(null);
  const [preservedLoading, setPreservedLoading] = useState<PlanningType | null>(
    null,
  );
  const [preservedError, setPreservedError] = useState<string | null>(null);

  const prefsQuery = useQuery({
    queryKey: ['planning-preferences'],
    queryFn: () => api.getPlanningPreferences(),
  });

  const localesQuery = useQuery({
    queryKey: ['locales'],
    queryFn: () => api.locales(),
  });

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.listCategories(),
  });

  const profileMutation = useMutation({
    mutationFn: () =>
      api.updateProfile({
        name: name.trim(),
        locale: localeInput,
        timezone: timezone.trim(),
        onboardingCompleted: true,
      }),
    onSuccess: (updated) => {
      setLocale(updated.profile.locale);
      setStatusMsg({ type: 'success', text: t('common.saved') });
      invalidateAll();
    },
    onError: (err) => {
      setStatusMsg({
        type: 'error',
        text: err instanceof Error ? err.message : t('common.error'),
      });
    },
  });

  const prefMutation = useMutation({
    mutationFn: (
      preferences: Array<{ planningType: PlanningType; enabled: boolean }>,
    ) => api.updatePlanningPreferences(preferences),
    onSuccess: () => {
      setStatusMsg({ type: 'success', text: t('common.saved') });
      void queryClient.invalidateQueries({ queryKey: ['planning-preferences'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['plans'] });
      void queryClient.invalidateQueries({ queryKey: ['calendar'] });
      void queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
    onError: (err) => {
      setStatusMsg({
        type: 'error',
        text: err instanceof Error ? err.message : t('common.error'),
      });
    },
  });

  const reminderMutation = useMutation({
    mutationFn: () => {
      const parseInts = (raw: string, min: number, max: number) =>
        raw
          .split(',')
          .map((s) => Number(s.trim()))
          .filter((n) => Number.isInteger(n) && n >= min && n <= max);

      return api.updateNotificationSettings({
        inAppNotifications: inApp,
        pushNotifications: pushPref,
        emailNotifications: emailPref,
        dailyRemindersEnabled: dailyEnabled,
        dailyReminderMinutes: parseInts(dailyMinutes, 1, 1440),
        weeklyRemindersEnabled: weeklyEnabled,
        weeklyPrepTime,
        weeklyStartTime,
        monthlyRemindersEnabled: monthlyEnabled,
        monthlyPrepDays: parseInts(monthlyPrepDays, 1, 28),
        monthlyPrepTime,
        monthlyStartTime,
        annualRemindersEnabled: annualEnabled,
        annualPrepMonths: Number(annualPrepMonths) || 1,
        annualPrepDays: parseInts(annualPrepDays, 1, 30),
        annualPrepTime,
        annualStartTime,
      });
    },
    onSuccess: () => {
      setStatusMsg({ type: 'success', text: t('common.saved') });
      invalidateAll();
    },
    onError: (err) => {
      setStatusMsg({
        type: 'error',
        text: err instanceof Error ? err.message : t('common.error'),
      });
    },
  });

  const createCatMutation = useMutation({
    mutationFn: () =>
      api.createCategory({ name: newCatName.trim(), color: newCatColor }),
    onSuccess: () => {
      setNewCatName('');
      setStatusMsg({ type: 'success', text: t('common.saved') });
      void queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
    onError: (err) => {
      setStatusMsg({
        type: 'error',
        text: err instanceof Error ? err.message : t('common.error'),
      });
    },
  });

  const deleteCatMutation = useMutation({
    mutationFn: (id: string) => api.deleteCategory(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
    onError: (err) => {
      setStatusMsg({
        type: 'error',
        text: err instanceof Error ? err.message : t('common.error'),
      });
    },
  });

  const handleToggleType = (targetType: PlanningType, nextEnabled: boolean) => {
    if (!prefsQuery.data) return;
    const enabledCount = prefsQuery.data.filter((p) => p.enabled).length;
    if (!nextEnabled && enabledCount <= 1) {
      setStatusMsg({
        type: 'error',
        text: 'At least one planning type must remain enabled.',
      });
      return;
    }
    const nextPrefs = prefsQuery.data.map((p) => ({
      planningType: p.planningType,
      enabled: p.planningType === targetType ? nextEnabled : p.enabled,
    }));
    prefMutation.mutate(nextPrefs);
  };

  const handleViewPreserved = async (type: PlanningType) => {
    setPreservedLoading(type);
    setPreservedError(null);
    try {
      const res = await api.getPreservedTypeData(type);
      setPreservedPreview({ planningType: res.planningType, plans: res.plans });
    } catch (err) {
      setPreservedError(
        err instanceof Error ? err.message : t('common.error'),
      );
    } finally {
      setPreservedLoading(null);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
        {t('settings.title')}
      </h1>

      {statusMsg && (
        <StatePanel
          variant={statusMsg.type}
          message={statusMsg.text}
        />
      )}

      {/* Theme Appearance */}
      <Card>
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          {t('theme.label')}
        </h2>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t('theme.label')}>
          {(['light', 'dark', 'system'] as ThemePreference[]).map((mode) => (
            <Button
              key={mode}
              size="sm"
              variant={preference === mode ? 'primary' : 'outline'}
              onClick={() => setTheme(mode)}
            >
              {t(`theme.${mode}`)}
            </Button>
          ))}
        </div>
      </Card>

      {/* Profile, Language, Timezone */}
      <Card>
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          {t('settings.profileSection')}
        </h2>
        <form
          className="mt-4 grid gap-4 sm:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault();
            profileMutation.mutate();
          }}
        >
          <div>
            <label
              htmlFor="set-name"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              {t('auth.name')}
            </label>
            <Input
              id="set-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('settings.namePlaceholder')}
              required
            />
          </div>

          <div>
            <label
              htmlFor="set-locale"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              {t('common.language')}
            </label>
            <select
              id="set-locale"
              value={localeInput}
              onChange={(e) => setLocaleInput(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="" disabled hidden>
                {t('settings.languagePlaceholder')}
              </option>
              {(localesQuery.data ?? [
                { code: 'en', name: 'English', nativeName: 'English' },
                { code: 'am', name: 'Amharic', nativeName: 'አማርኛ' },
              ]).map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeName} ({lang.name})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="set-tz"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              {t('common.timezone')}
            </label>
            <Input
              id="set-tz"
              list="common-tz-list"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              placeholder={t('settings.timezonePlaceholder')}
              required
            />
            <datalist id="common-tz-list">
              {COMMON_TIMEZONES.map((tz) => (
                <option key={tz} value={tz} />
              ))}
            </datalist>
          </div>

          <div className="sm:col-span-3">
            <Button type="submit" disabled={profileMutation.isPending}>
            {profileMutation.isPending
              ? t('common.loading')
              : t('actions.save')}
            </Button>
          </div>
        </form>
      </Card>

      {/* Planning Type Preferences */}
      <Card>
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          {t('settings.planningTypesSection')}
        </h2>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          {t('settings.planningTypesRule')}
        </p>

        {prefsQuery.isLoading ? (
          <div className="mt-3">
            <StatePanel variant="loading" message={t('common.loading')} />
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {prefsQuery.data?.map((pref) => (
              <div
                key={pref.planningType}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <PlanningTypeBadge type={pref.planningType} />
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {pref.planCount} preserved plan(s)
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {!pref.enabled && (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={preservedLoading !== null}
                      onClick={() => void handleViewPreserved(pref.planningType)}
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      {preservedLoading === pref.planningType
                        ? t('common.loading')
                        : t('actions.viewPreserved')}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant={pref.enabled ? 'secondary' : 'outline'}
                    disabled={prefMutation.isPending}
                    onClick={() =>
                      handleToggleType(pref.planningType, !pref.enabled)
                    }
                  >
                    {pref.enabled ? 'Enabled' : 'Disabled'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {preservedPreview && (
          <div className="mt-4 rounded-xl border border-slate-300 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Preserved {preservedPreview.planningType} Plans (
                {preservedPreview.plans.length})
              </h3>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setPreservedPreview(null)}
              >
                {t('actions.close')}
              </Button>
            </div>
            {preservedPreview.plans.length === 0 ? (
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                No plans stored for this planning type.
              </p>
            ) : (
              <ul className="mt-2 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                {preservedPreview.plans.map((p) => (
                  <li key={p.id}>
                    <strong>{p.title}</strong> ({p.periodKey}) —{' '}
                    {p.activities.length} activities, {p.goals.length} goals
                  </li>
                ))}
              </ul>
            )}
            {preservedError && (
              <div className="mt-4">
                <StatePanel variant="error" message={preservedError} />
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Reminder & Notification Channels */}
      <Card>
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          {t('settings.remindersSection')}
        </h2>

        {/* Browser Push Widget */}
        <div className="mt-3 flex flex-col justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-800/50">
          <div className="space-y-0.5">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              <Bell className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
              {t('settings.pushBrowser')}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {!push.supported
                ? 'Browser push is not supported in this browser. In-app notifications will remain active.'
                : push.permission === 'denied'
                  ? 'Browser push permission is denied. In-app notifications remain active.'
                  : push.subscribed
                    ? 'Browser push is active for this device.'
                    : 'Allow browser push permission to receive background alerts.'}
            </p>
            {push.error && (
              <p className="text-xs text-rose-600">{push.error}</p>
            )}
          </div>
          {push.supported && push.permission !== 'denied' && (
            <Button
              size="sm"
              variant={push.subscribed ? 'outline' : 'secondary'}
              disabled={push.busy}
              onClick={() =>
                void (push.subscribed ? push.unsubscribe() : push.subscribe())
              }
            >
              {push.subscribed
                ? t('settings.disablePush')
                : t('settings.enablePush')}
            </Button>
          )}
        </div>

        <form
          className="mt-4 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            reminderMutation.mutate();
          }}
        >
          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={inApp}
                onChange={(e) => setInApp(e.target.checked)}
              />
              In-App Notifications
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={pushPref}
                onChange={(e) => setPushPref(e.target.checked)}
              />
              Web Push Channel
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={emailPref}
                onChange={(e) => setEmailPref(e.target.checked)}
              />
              Email Notifications (when SMTP configured)
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={dailyEnabled}
                  onChange={(e) => setDailyEnabled(e.target.checked)}
                />
                Daily Activity Reminders
              </label>
              <label className="mt-2 block text-xs text-slate-600 dark:text-slate-400">
                Minutes before start (default 10, 5, 1)
                <Input
                  className="mt-1"
                  value={dailyMinutes}
                  onChange={(e) => setDailyMinutes(e.target.value)}
                  placeholder="e.g. 10, 5, 1"
                />
              </label>
            </div>

            <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={weeklyEnabled}
                  onChange={(e) => setWeeklyEnabled(e.target.checked)}
                />
                Weekly Plan Reminders (Sun prep / Mon start)
              </label>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <label className="text-xs text-slate-600 dark:text-slate-400">
                  Sunday Prep
                  <Input
                    type="time"
                    className="mt-1"
                    placeholder="09:30"
                    value={weeklyPrepTime}
                    onChange={(e) => setWeeklyPrepTime(e.target.value)}
                  />
                </label>
                <label className="text-xs text-slate-600 dark:text-slate-400">
                  Monday Start
                  <Input
                    type="time"
                    className="mt-1"
                    placeholder="09:30"
                    value={weeklyStartTime}
                    onChange={(e) => setWeeklyStartTime(e.target.value)}
                  />
                </label>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={monthlyEnabled}
                  onChange={(e) => setMonthlyEnabled(e.target.checked)}
                />
                Monthly Plan Reminders
              </label>
              <div className="mt-2 grid grid-cols-3 gap-2">
                <label className="text-xs text-slate-600 dark:text-slate-400">
                  Days Before
                  <Input
                    className="mt-1"
                    value={monthlyPrepDays}
                    onChange={(e) => setMonthlyPrepDays(e.target.value)}
                    placeholder="e.g. 3, 1"
                  />
                </label>
                <label className="text-xs text-slate-600 dark:text-slate-400">
                  Prep Time
                  <Input
                    type="time"
                    className="mt-1"
                    placeholder="09:30"
                    value={monthlyPrepTime}
                    onChange={(e) => setMonthlyPrepTime(e.target.value)}
                  />
                </label>
                <label className="text-xs text-slate-600 dark:text-slate-400">
                  Day-1 Start
                  <Input
                    type="time"
                    className="mt-1"
                    placeholder="09:30"
                    value={monthlyStartTime}
                    onChange={(e) => setMonthlyStartTime(e.target.value)}
                  />
                </label>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={annualEnabled}
                  onChange={(e) => setAnnualEnabled(e.target.checked)}
                />
                Annual Plan Reminders
              </label>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <label className="text-xs text-slate-600 dark:text-slate-400">
                  Months Before
                  <Input
                    type="number"
                    min="0"
                    max="6"
                    className="mt-1"
                    value={annualPrepMonths}
                    onChange={(e) => setAnnualPrepMonths(e.target.value)}
                    placeholder="e.g. 2"
                  />
                </label>
                <label className="text-xs text-slate-600 dark:text-slate-400">
                  Days Before
                  <Input
                    className="mt-1"
                    value={annualPrepDays}
                    onChange={(e) => setAnnualPrepDays(e.target.value)}
                    placeholder="e.g. 7, 1"
                  />
                </label>
                <label className="text-xs text-slate-600 dark:text-slate-400">
                  Prep Time
                  <Input
                    type="time"
                    className="mt-1"
                    placeholder="09:30"
                    value={annualPrepTime}
                    onChange={(e) => setAnnualPrepTime(e.target.value)}
                  />
                </label>
                <label className="text-xs text-slate-600 dark:text-slate-400">
                  Jan-1 Start
                  <Input
                    type="time"
                    className="mt-1"
                    placeholder="09:30"
                    value={annualStartTime}
                    onChange={(e) => setAnnualStartTime(e.target.value)}
                  />
                </label>
              </div>
            </div>
          </div>

          <Button type="submit" disabled={reminderMutation.isPending}>
            {reminderMutation.isPending
              ? t('common.loading')
              : 'Save Reminder Preferences'}
          </Button>
        </form>
      </Card>

      {/* Categories */}
      <Card>
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          {t('settings.categoriesSection')}
        </h2>
        <form
          className="mt-3 flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!newCatName.trim()) return;
            createCatMutation.mutate();
          }}
        >
          <Input
            className="max-w-xs"
            aria-label="Category name"
            placeholder="Category name (e.g. Deep Work)"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            required
          />
          <input
            type="color"
            aria-label="Category color"
            value={newCatColor}
            onChange={(e) => setNewCatColor(e.target.value)}
            className="h-9 w-12 cursor-pointer rounded border border-slate-300 bg-white p-1 dark:border-slate-700 dark:bg-slate-950"
          />
          <Button type="submit" disabled={createCatMutation.isPending}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            {createCatMutation.isPending ? t('common.loading') : 'Add Category'}
          </Button>
        </form>

        <div className="mt-4 flex flex-wrap gap-2">
          {categoriesQuery.data?.map((cat) => (
            <span
              key={cat.id}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: cat.color }}
              />
              {cat.name}
              <button
                type="button"
                aria-label={`Delete category ${cat.name}`}
                onClick={() => deleteCatMutation.mutate(cat.id)}
                className="text-slate-400 hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      </Card>
    </div>
  );
}

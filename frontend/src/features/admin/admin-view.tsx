'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Shield } from 'lucide-react';
import { useState } from 'react';
import { Button, Card, Input, StatePanel } from '@/components/ui/primitives';
import { useAuthUser } from '@/hooks/use-auth-user';
import { api } from '@/lib/api/client';
import { useI18n } from '@/providers/i18n-provider';

export function AdminView() {
  const { t } = useI18n();
  const { user } = useAuthUser();
  const queryClient = useQueryClient();

  const [langCode, setLangCode] = useState('');
  const [langName, setLangName] = useState('');
  const [langNative, setLangNative] = useState('');
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const isAdmin = user?.role?.toLowerCase() === 'admin';

  const overviewQuery = useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: () => api.adminOverview(),
    enabled: isAdmin,
  });

  const usersQuery = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: () => api.adminUsers(1),
    enabled: isAdmin,
  });

  const languagesQuery = useQuery({
    queryKey: ['admin', 'languages'],
    queryFn: () => api.adminLanguages(),
    enabled: isAdmin,
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin'] });
    void queryClient.invalidateQueries({ queryKey: ['locales'] });
  };

  const userMutation = useMutation({
    mutationFn: (vars: {
      id: string;
      role?: 'user' | 'admin';
      banned?: boolean;
    }) =>
      api.adminUpdateUser(vars.id, {
        role: vars.role,
        banned: vars.banned,
      }),
    onMutate: () => setErrMsg(null),
    onSuccess: invalidate,
    onError: (err) =>
      setErrMsg(err instanceof Error ? err.message : t('common.error')),
  });

  const addLangMutation = useMutation({
    mutationFn: () =>
      api.adminAddLanguage({
        code: langCode.trim(),
        name: langName.trim(),
        nativeName: langNative.trim(),
      }),
    onMutate: () => setErrMsg(null),
    onSuccess: () => {
      setLangCode('');
      setLangName('');
      setLangNative('');
      setErrMsg(null);
      invalidate();
    },
    onError: (err) =>
      setErrMsg(err instanceof Error ? err.message : t('common.error')),
  });

  const toggleLangMutation = useMutation({
    mutationFn: (vars: { code: string; enabled: boolean }) =>
      api.adminUpdateLanguage(vars.code, { enabled: vars.enabled }),
    onMutate: () => setErrMsg(null),
    onSuccess: invalidate,
    onError: (err) =>
      setErrMsg(err instanceof Error ? err.message : t('common.error')),
  });

  const adminQueries = [overviewQuery, usersQuery, languagesQuery];
  const queryError = adminQueries.find((query) => query.error)?.error;

  if (!isAdmin) {
    return (
      <StatePanel
        variant="forbidden"
        title="Administrator access required"
        message="You do not have administrator permissions to view platform management."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Shield className="h-6 w-6 text-slate-900 dark:text-sky-400" aria-hidden="true" />
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Platform Administration
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Privacy-preserving platform monitoring and account/language
            management (FR-004: no personal plan or activity content exposed).
          </p>
        </div>
      </div>

      {errMsg && <StatePanel variant="error" message={errMsg} />}

      {adminQueries.some((query) => query.isLoading) && (
        <StatePanel variant="loading" message={t('common.loading')} />
      )}
      {queryError && (
        <StatePanel
          variant="error"
          message={
            queryError instanceof Error
              ? queryError.message
              : t('common.error')
          }
        />
      )}

      {overviewQuery.data && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <p className="text-xs text-slate-500 dark:text-slate-400">Registered Users</p>
            <p className="mt-1 text-2xl font-bold">
              {overviewQuery.data.users.total}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Banned: {overviewQuery.data.users.banned}
            </p>
          </Card>
          <Card>
            <p className="text-xs text-slate-500 dark:text-slate-400">Total Plans</p>
            <p className="mt-1 text-2xl font-bold">
              {overviewQuery.data.planning.totalPlans}
            </p>
          </Card>
          <Card>
            <p className="text-xs text-slate-500 dark:text-slate-400">Total Activities</p>
            <p className="mt-1 text-2xl font-bold">
              {overviewQuery.data.planning.totalActivities}
            </p>
          </Card>
          <Card>
            <p className="text-xs text-slate-500 dark:text-slate-400">Reminders Queue</p>
            <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-200">
              Pending: {overviewQuery.data.reminders.pending} • Sent:{' '}
              {overviewQuery.data.reminders.sent} • Failed:{' '}
              {overviewQuery.data.reminders.failed}
            </p>
          </Card>
        </div>
      )}

      {/* Supported Languages */}
      <Card>
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Supported Application Languages
        </h2>
        <form
          className="mt-3 grid gap-2 sm:grid-cols-4"
          onSubmit={(e) => {
            e.preventDefault();
            addLangMutation.mutate();
          }}
        >
          <Input
            aria-label="Language code"
            placeholder="e.g. fr"
            value={langCode}
            onChange={(e) => setLangCode(e.target.value)}
            required
          />
          <Input
            aria-label="Language name in English"
            placeholder="e.g. French"
            value={langName}
            onChange={(e) => setLangName(e.target.value)}
            required
          />
          <Input
            aria-label="Language native name"
            placeholder="e.g. Français"
            value={langNative}
            onChange={(e) => setLangNative(e.target.value)}
            required
          />
          <Button type="submit" disabled={addLangMutation.isPending}>
            Add Language
          </Button>
        </form>

        <ul className="mt-4 space-y-2">
          {languagesQuery.data?.map((lang) => (
            <li
              key={lang.code}
              className="flex items-center justify-between rounded-lg border border-slate-200 p-2.5 text-sm dark:border-slate-800"
            >
              <span>
                <strong>{lang.nativeName}</strong> ({lang.name}) —{' '}
                <code>{lang.code}</code>
                {lang.isDefault ? ' [Default Fallback]' : ''}
              </span>
              {!lang.isDefault && (
                <Button
                  size="sm"
                  variant={lang.enabled ? 'secondary' : 'outline'}
                  disabled={toggleLangMutation.isPending}
                  onClick={() =>
                    toggleLangMutation.mutate({
                      code: lang.code,
                      enabled: !lang.enabled,
                    })
                  }
                >
                  {lang.enabled ? 'Enabled' : 'Disabled'}
                </Button>
              )}
            </li>
          ))}
        </ul>
      </Card>

      {/* Users */}
      <Card>
        <h2 className="mb-3 text-base font-semibold text-slate-900 dark:text-white">
          User Accounts
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <tr>
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Role</th>
                <th className="py-2 pr-4">Locale / TZ</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {usersQuery.data?.items.map((u) => (
                <tr key={u.id}>
                  <td className="py-2 pr-4 font-medium">{u.name}</td>
                  <td className="py-2 pr-4 text-slate-600 dark:text-slate-400">{u.email}</td>
                  <td className="py-2 pr-4 uppercase text-xs font-semibold">
                    {u.role ?? 'user'}
                  </td>
                  <td className="py-2 pr-4 text-xs text-slate-600 dark:text-slate-400">
                    {u.profile?.locale ?? 'en'} / {u.profile?.timezone ?? 'UTC'}
                  </td>
                  <td className="flex gap-2 py-2">
                    {u.id !== user?.id && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={userMutation.isPending}
                          onClick={() =>
                            userMutation.mutate({
                              id: u.id,
                              role:
                                (u.role ?? 'user').toLowerCase() === 'admin'
                                  ? 'user'
                                  : 'admin',
                            })
                          }
                        >
                          {(u.role ?? 'user').toLowerCase() === 'admin'
                            ? 'Demote'
                            : 'Make Admin'}
                        </Button>
                        <Button
                          size="sm"
                          variant={u.banned ? 'secondary' : 'danger'}
                          disabled={userMutation.isPending}
                          onClick={() =>
                            userMutation.mutate({
                              id: u.id,
                              banned: !u.banned,
                            })
                          }
                        >
                          {u.banned ? 'Unban' : 'Ban'}
                        </Button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

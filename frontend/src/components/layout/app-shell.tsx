'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  BarChart3,
  Bell,
  Calendar,
  CheckSquare,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Shield,
  Target,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { LanguageSelector } from '@/components/shared/language-selector';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { Button, StatePanel } from '@/components/ui/primitives';
import { useAuthUser } from '@/hooks/use-auth-user';
import { api } from '@/lib/api/client';
import { authClient } from '@/lib/auth/auth-client';
import { useI18n } from '@/providers/i18n-provider';

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t } = useI18n();
  const { user, isLoading, isUnauthenticated, error, invalidateAll } =
    useAuthUser();
  const [openMenuPath, setOpenMenuPath] = useState<string | null>(null);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [onboardingError, setOnboardingError] = useState<string | null>(null);
  const [isCompletingOnboarding, setIsCompletingOnboarding] = useState(false);
  const mobileMenuOpen = openMenuPath === pathname;

  const { data: notifData } = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: () => api.listNotifications(true),
    enabled: Boolean(user),
    refetchInterval: 30_000,
  });

  useEffect(() => {
    if (isUnauthenticated) {
      router.replace('/login');
    }
  }, [isUnauthenticated, router]);

  const handleLogout = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    setLogoutError(null);
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setLogoutError(result.error.message || t('common.error'));
        return;
      }
      queryClient.clear();
      router.replace('/login');
    } catch (err) {
      setLogoutError(err instanceof Error ? err.message : t('common.error'));
    } finally {
      setIsSigningOut(false);
    }
  };

  const handleCompleteOnboarding = async () => {
    if (isCompletingOnboarding) return;
    setIsCompletingOnboarding(true);
    setOnboardingError(null);
    const detectedTz =
      Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    try {
      await api.updateProfile({
        timezone: detectedTz,
        onboardingCompleted: true,
      });
      invalidateAll();
    } catch (err) {
      setOnboardingError(
        err instanceof Error ? err.message : t('common.error'),
      );
    } finally {
      setIsCompletingOnboarding(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
        <div className="w-full max-w-sm">
          <StatePanel variant="loading" message={t('common.loading')} />
        </div>
      </div>
    );
  }

  if (isUnauthenticated || !user) {
    if (error && !isUnauthenticated) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
          <div className="w-full max-w-md">
            <StatePanel
              variant="error"
              title="Connection error"
              message={error.message}
              action={
                <Button onClick={() => router.replace('/login')}>
                  {t('auth.signIn')}
                </Button>
              }
            />
          </div>
        </div>
      );
    }
    return null;
  }

  const unreadCount = notifData?.unreadCount ?? 0;

  const navItems = [
    { href: '/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard },
    { href: '/plans', label: t('nav.plans'), icon: CheckSquare },
    { href: '/goals', label: t('nav.goals'), icon: Target },
    { href: '/activities', label: t('nav.activities'), icon: Activity },
    { href: '/calendar', label: t('nav.calendar'), icon: Calendar },
    {
      href: '/notifications',
      label: t('nav.notifications'),
      icon: Bell,
      badge: unreadCount,
    },
    { href: '/progress', label: t('nav.progress'), icon: BarChart3 },
    { href: '/settings', label: t('nav.settings'), icon: Settings },
    ...(user.role?.toLowerCase() === 'admin'
      ? [{ href: '/admin', label: t('nav.admin'), icon: Shield }]
      : []),
  ];

  const navList = (
    <nav aria-label="Main navigation" className="flex flex-col gap-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              active
                ? 'bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950'
                : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </span>
            {item.badge !== undefined && item.badge > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                  active
                    ? 'bg-sky-400 text-slate-950 dark:bg-slate-950 dark:text-sky-300'
                    : 'bg-sky-600 text-white'
                }`}
              >
                {item.badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpenMenuPath(mobileMenuOpen ? null : pathname)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
            <Link
              href="/dashboard"
              className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900 dark:text-white"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-sky-400 dark:bg-sky-500 dark:text-slate-950">
                MP
              </span>
              <span>{t('app.name')}</span>
            </Link>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 md:inline-block dark:bg-slate-800 dark:text-slate-300">
              {user.profile.timezone}
            </span>
            <ThemeToggle />
            <LanguageSelector
              persistToProfile
              onChanged={() => invalidateAll()}
            />
            <Link
              href="/notifications"
              aria-label={t('nav.notifications')}
              className="relative rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </Link>
            <Button
              variant="outline"
              size="sm"
              disabled={isSigningOut}
              onClick={() => void handleLogout()}
              aria-label={t('nav.logout')}
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">
                {isSigningOut ? t('common.loading') : t('nav.logout')}
              </span>
            </Button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="border-b border-slate-200 bg-white p-4 lg:hidden dark:border-slate-800 dark:bg-slate-900">
          {navList}
        </div>
      )}

      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6 sm:px-6">
        {/* Desktop Sidebar */}
        <aside className="hidden w-60 shrink-0 lg:block">
          <div className="sticky top-24 rounded-xl border border-slate-200 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 border-b border-slate-100 px-3 pb-3 dark:border-slate-800">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {user.name}
              </p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {user.email}
              </p>
            </div>
            {navList}
          </div>
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1 space-y-6">
          {logoutError && <StatePanel variant="error" message={logoutError} />}
          {!user.profile.onboardingCompleted && (
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-950 sm:flex-row sm:items-center dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-100">
              <div>
                <p className="font-semibold">
                  Confirm your timezone &amp; planning setup
                </p>
                <p className="text-xs text-sky-800 dark:text-sky-300">
                  Reminders use your configured IANA timezone (currently{' '}
                  <strong>{user.profile.timezone}</strong>). You can sync your
                  browser timezone now or customize everything in Settings.
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={isCompletingOnboarding}
                  onClick={() => void handleCompleteOnboarding()}
                >
                  {isCompletingOnboarding
                    ? t('common.loading')
                    : 'Use Browser Timezone'}
                </Button>
                <Link
                  href="/settings"
                  className="inline-flex items-center rounded-lg border border-sky-300 bg-white px-3 py-1.5 text-xs font-medium text-sky-900 hover:bg-sky-100 dark:border-sky-700 dark:bg-slate-900 dark:text-sky-200 dark:hover:bg-slate-800"
                >
                  {t('nav.settings')}
                </Link>
              </div>
              {onboardingError && (
                <div className="basis-full">
                  <StatePanel variant="error" message={onboardingError} />
                </div>
              )}
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}

'use client';

import { Calendar, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { LanguageSelector } from '@/components/shared/language-selector';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { useI18n } from '@/providers/i18n-provider';

export function LandingView() {
  const { t } = useI18n();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <header className="border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 text-lg font-bold">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-sky-400 dark:bg-sky-500 dark:text-slate-950">
              MP
            </span>
            <span>{t('app.name')}</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <LanguageSelector />
            <ThemeToggle />
            <Link
              href="/login"
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              {t('auth.signIn')}
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              {t('auth.signUp')}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <section className="mx-auto max-w-3xl text-center">
          <span className="inline-block rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
            {t('landing.badge')}
          </span>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
            {t('landing.heroTitle')}
          </h1>
          <p className="mt-4 text-lg text-slate-600 dark:text-slate-300">
            {t('landing.heroSubtitle')}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/register"
              className="rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              {t('landing.getStarted')}
            </Link>
            <Link
              href="/dashboard"
              className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              {t('landing.openWorkspace')}
            </Link>
          </div>
        </section>

        <section className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <Calendar
              className="h-6 w-6 text-sky-600 dark:text-sky-400"
              aria-hidden="true"
            />
            <h2 className="mt-3 font-semibold text-slate-900 dark:text-slate-100">
              {t('landing.feature1Title')}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {t('landing.feature1Desc')}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <CheckCircle2
              className="h-6 w-6 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            <h2 className="mt-3 font-semibold text-slate-900 dark:text-slate-100">
              {t('landing.feature2Title')}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {t('landing.feature2Desc')}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <Clock
              className="h-6 w-6 text-violet-600 dark:text-violet-400"
              aria-hidden="true"
            />
            <h2 className="mt-3 font-semibold text-slate-900 dark:text-slate-100">
              {t('landing.feature3Title')}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {t('landing.feature3Desc')}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <ShieldCheck
              className="h-6 w-6 text-amber-600 dark:text-amber-400"
              aria-hidden="true"
            />
            <h2 className="mt-3 font-semibold text-slate-900 dark:text-slate-100">
              {t('landing.feature4Title')}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {t('landing.feature4Desc')}
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

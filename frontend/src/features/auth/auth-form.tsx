
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { LanguageSelector } from '@/components/shared/language-selector';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import {
  Button,
  Card,
  Input,
  StatePanel,
} from '@/components/ui/primitives';
import { api } from '@/lib/api/client';
import { authClient } from '@/lib/auth/auth-client';
import { useI18n } from '@/providers/i18n-provider';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

const registerSchema = z.object({
  name: z.string().trim().min(1),
  email: z.string().email(),
  password: z.string().min(8),
});

type LoginValues = z.infer<typeof loginSchema>;
type RegisterValues = z.infer<typeof registerSchema>;
type AuthValues = LoginValues | RegisterValues;

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { locale, t } = useI18n();

  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<RegisterValues>({
    resolver: zodResolver(
      mode === 'register' ? registerSchema : loginSchema,
    ) as never,
    defaultValues: {
      name: '',
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: AuthValues) => {
    setServerError(null);

    try {
      if (mode === 'register') {
        const registerValues = values as RegisterValues;

        const res = await authClient.signUp.email({
          name: registerValues.name.trim(),
          email: registerValues.email.trim(),
          password: registerValues.password,
        });

        if (res.error) {
          setServerError(res.error.message || t('common.error'));
          return;
        }

        // Apply browser timezone and current UI locale after registration.
        const detectedTz =
          Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

        try {
          await api.updateProfile({
            timezone: detectedTz,
            locale: locale || 'en',
            onboardingCompleted: true,
          });
        } catch {
          // Non-fatal: users can update these settings later.
        }
      } else {
        const loginValues = values as LoginValues;

        const res = await authClient.signIn.email({
          email: loginValues.email.trim(),
          password: loginValues.password,
        });

        if (res.error) {
          setServerError(res.error.message || t('common.error'));
          return;
        }
      }

      // Clear cached user-specific data after authentication.
      queryClient.clear();

      router.replace('/dashboard');
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : t('common.error'),
      );
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12 dark:bg-slate-950">
      <div className="mb-6 flex w-full max-w-md items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-sky-400 dark:bg-sky-500 dark:text-slate-950">
            MP
          </span>
          <span>{t('app.name')}</span>
        </Link>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <LanguageSelector />
        </div>
      </div>

      <Card className="w-full max-w-md">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">
          {mode === 'register'
            ? t('auth.registerTitle')
            : t('auth.loginTitle')}
        </h1>

        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {mode === 'register'
            ? t('auth.registerSubtitle')
            : t('auth.loginSubtitle')}
        </p>

        {serverError && (
          <div className="mt-4">
            <StatePanel
              variant="error"
              message={serverError}
            />
          </div>
        )}

        <form
          method="post"
          onSubmit={form.handleSubmit(onSubmit)}
          className="mt-5 space-y-4"
          noValidate
        >
          {mode === 'register' && (
            <div>
              <label
                htmlFor="auth-name"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                {t('auth.name')}
              </label>

              <Input
                id="auth-name"
                type="text"
                autoComplete="name"
                {...form.register('name')}
              />

              {form.formState.errors.name && (
                <p className="mt-1 text-xs text-rose-600">
                  {t('auth.validation.nameRequired')}
                </p>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              {t('auth.email')}
            </label>

            <Input
              id="auth-email"
              type="email"
              autoComplete="email"
              {...form.register('email')}
            />

            {form.formState.errors.email && (
              <p className="mt-1 text-xs text-rose-600">
                {t('auth.validation.emailInvalid')}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              {t('auth.password')}
            </label>

            <Input
              id="auth-password"
              type="password"
              autoComplete={
                mode === 'register'
                  ? 'new-password'
                  : 'current-password'
              }
              {...form.register('password')}
            />

            {form.formState.errors.password && (
              <p className="mt-1 text-xs text-rose-600">
                {t('auth.validation.passwordMin')}
              </p>
            )}
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={form.formState.isSubmitting}
          >
            {form.formState.isSubmitting
              ? t('common.loading')
              : mode === 'register'
                ? t('auth.signUp')
                : t('auth.signIn')}
          </Button>
        </form>

        <div className="mt-5 border-t border-slate-100 pt-4 text-center text-sm dark:border-slate-800">
          {mode === 'register' ? (
            <Link
              href="/login"
              className="font-medium text-sky-700 hover:underline dark:text-sky-400"
            >
              {t('auth.switchToLogin')}
            </Link>
          ) : (
            <Link
              href="/register"
              className="font-medium text-sky-700 hover:underline dark:text-sky-400"
            >
              {t('auth.switchToRegister')}
            </Link>
          )}
        </div>
      </Card>
    </div>
  );
}

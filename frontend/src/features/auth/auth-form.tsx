
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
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

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { locale, t } = useI18n();

  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [registrationReady, setRegistrationReady] = useState(false);
  const submissionInFlight = useRef(false);

  const authSchema = z
    .object({
      name: z.string().trim(),
      email: z.string().trim().email(),
      password: z.string().min(8).max(128),
    })
    .superRefine((values, ctx) => {
      if (mode === 'register' && !values.name) {
        ctx.addIssue({
          code: 'custom',
          path: ['name'],
          message: t('auth.validation.nameRequired'),
        });
      }
    });

  const form = useForm<z.infer<typeof authSchema>>({
    resolver: zodResolver(authSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
    },
  });

  useEffect(() => {
    if (!successMessage || !registrationReady) return;

    const timeoutId = window.setTimeout(() => {
      queryClient.clear();
      router.replace('/dashboard');
    }, 2400);

    return () => window.clearTimeout(timeoutId);
  }, [queryClient, registrationReady, router, successMessage]);

  const onSubmit = async (values: z.infer<typeof authSchema>) => {
    setServerError(null);
    setSuccessMessage(null);

    try {
      if (mode === 'register') {
        const res = await authClient.signUp.email({
          name: values.name,
          email: values.email,
          password: values.password,
        });

        if (res.error) {
          setServerError(res.error.message || t('common.error'));
          return;
        }

        setSuccessMessage(t('auth.registrationSuccess'));

        // Apply browser timezone and current UI locale after registration.
        const detectedTz =
          Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

        void api
          .updateProfile({
            timezone: detectedTz,
            locale: locale || 'en',
            onboardingCompleted: true,
          })
          .then(() => {
            void queryClient.invalidateQueries({ queryKey: ['profile'] });
          })
          .catch(() => setServerError(t('auth.profileSetupWarning')));

        setRegistrationReady(true);
        return;
      } else {
        const res = await authClient.signIn.email({
          email: values.email,
          password: values.password,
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
    } finally {
      submissionInFlight.current = false;
    }
  };

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (submissionInFlight.current || successMessage) {
      event.preventDefault();
      return;
    }

    submissionInFlight.current = true;
    void form.handleSubmit(onSubmit, () => {
      submissionInFlight.current = false;
    })(event);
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

        {successMessage && (
          <div className="mt-4">
            <StatePanel variant="success" message={successMessage} />
          </div>
        )}

        <form
          method="post"
          onSubmit={handleFormSubmit}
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
                placeholder={t('auth.namePlaceholder')}
                required
                aria-invalid={Boolean(form.formState.errors.name)}
                aria-describedby={
                  form.formState.errors.name ? 'auth-name-error' : undefined
                }
                {...form.register('name')}
              />

              {form.formState.errors.name && (
                <p id="auth-name-error" className="mt-1 text-xs text-rose-600">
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
              placeholder={t('auth.emailPlaceholder')}
              required
              aria-invalid={Boolean(form.formState.errors.email)}
              aria-describedby={
                form.formState.errors.email ? 'auth-email-error' : undefined
              }
              {...form.register('email')}
            />

            {form.formState.errors.email && (
              <p id="auth-email-error" className="mt-1 text-xs text-rose-600">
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
              placeholder={t('auth.passwordPlaceholder')}
              required
              maxLength={128}
              aria-invalid={Boolean(form.formState.errors.password)}
              aria-describedby={
                form.formState.errors.password
                  ? 'auth-password-error'
                  : undefined
              }
              {...form.register('password')}
            />

            {form.formState.errors.password && (
              <p id="auth-password-error" className="mt-1 text-xs text-rose-600">
                {form.formState.errors.password.type === 'too_big'
                  ? t('auth.validation.passwordMax')
                  : t('auth.validation.passwordMin')}
              </p>
            )}
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={form.formState.isSubmitting || Boolean(successMessage)}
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

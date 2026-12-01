"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { apiErrorMessageKey, apiRequest } from "@/lib/api";

type AuthMode = "login" | "register" | "forgot-password" | "reset-password";

const authSchema = z.object({
  email: z.string(),
  password: z.string(),
  displayName: z.string(),
  confirmPassword: z.string(),
  resetToken: z.string(),
});

type AuthValues = z.infer<typeof authSchema>;

const fieldsByMode: Record<AuthMode, Array<keyof AuthValues>> = {
  login: ["email", "password"],
  register: ["displayName", "email", "password", "confirmPassword"],
  "forgot-password": ["email"],
  "reset-password": ["resetToken", "password", "confirmPassword"],
};

function getValidationSchema(mode: AuthMode) {
  return authSchema.superRefine((values, context) => {
    if (fieldsByMode[mode].includes("email") && !z.string().trim().email().safeParse(values.email).success) {
      context.addIssue({ code: "custom", path: ["email"], message: "invalidEmail" });
    }
    if (
      (mode === "login" || mode === "register" || mode === "reset-password") &&
      values.password.length < 10
    ) {
      context.addIssue({ code: "custom", path: ["password"], message: "passwordLength" });
    }
    if (mode === "register" && !values.displayName.trim()) {
      context.addIssue({ code: "custom", path: ["displayName"], message: "required" });
    }
    if (
      (mode === "register" || mode === "reset-password") &&
      values.password !== values.confirmPassword
    ) {
      context.addIssue({ code: "custom", path: ["confirmPassword"], message: "passwordMismatch" });
    }
    if (mode === "reset-password" && !values.resetToken.trim()) {
      context.addIssue({ code: "custom", path: ["resetToken"], message: "required" });
    }
  });
}

function errorKey(error: unknown) {
  return `errors.${apiErrorMessageKey(error)}` as
    | "errors.configuration"
    | "errors.unauthorized"
    | "errors.forbidden"
    | "errors.notFound"
    | "errors.validation"
    | "errors.request";
}

export function AuthForm({ mode }: { mode: AuthMode }) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const fields = fieldsByMode[mode];
  const mutation = useMutation({
    mutationFn: async (values: AuthValues) => {
      const body =
        mode === "login"
          ? { email: values.email, password: values.password }
          : mode === "register"
            ? {
                displayName: values.displayName,
                email: values.email,
                password: values.password,
              }
            : mode === "forgot-password"
              ? { email: values.email }
              : { password: values.password, token: values.resetToken };
      const endpoint =
        mode === "login"
          ? "/auth/login"
          : mode === "register"
            ? "/auth/register"
            : mode === "forgot-password"
              ? "/auth/forgot-password"
              : "/auth/reset-password";
      await apiRequest(endpoint, z.unknown(), { method: "POST", body });
    },
    onSuccess: () => {
      if (mode !== "forgot-password") {
        router.replace(`/${locale}/${mode === "login" ? "dashboard" : "login"}`);
        router.refresh();
      }
    },
  });

  const form = useForm<AuthValues>({
    resolver: zodResolver(getValidationSchema(mode)),
    defaultValues: {
      email: "",
      password: "",
      displayName: "",
      confirmPassword: "",
      resetToken: "",
    },
  });

  const title =
    mode === "login"
      ? t("forms.welcomeBack")
      : mode === "register"
        ? t("forms.createAccount")
        : mode === "forgot-password"
          ? t("forms.forgotPassword")
          : t("forms.resetPassword");

  function fieldLabel(field: keyof AuthValues) {
    switch (field) {
      case "displayName":
        return t("forms.displayName");
      case "email":
        return t("forms.email");
      case "password":
        return t("forms.password");
      case "confirmPassword":
        return t("forms.confirmPassword");
      case "resetToken":
        return t("forms.resetToken");
    }
  }

  return (
    <main className="auth-wrap">
      <section className="card auth-card" aria-labelledby="auth-title">
        <Link className="brand" href={`/${locale}/dashboard`}>
          <span className="brand-mark">M</span>
          <span>{t("common.appName")}</span>
        </Link>
        <h1 id="auth-title">{title}</h1>
        <p>{t("dashboard.subtitle")}</p>
        {mutation.isError && (
          <div className="error-box auth-banner" role="alert">
            {t(errorKey(mutation.error))}
          </div>
        )}
        {mutation.isSuccess && mode === "forgot-password" && (
          <div className="api-banner auth-banner" role="status">{t("forms.resetRequestSent")}</div>
        )}
        <form onSubmit={form.handleSubmit((values) => mutation.mutate(values))} noValidate>
          {fields.map((field) => {
            const inputType =
              field === "email"
                ? "email"
                : field === "password" || field === "confirmPassword"
                  ? "password"
                  : "text";
            const error = form.formState.errors[field];
            return (
              <div className="field" key={field}>
                <label htmlFor={`auth-${field}`}>{fieldLabel(field)}</label>
                <input
                  id={`auth-${field}`}
                  type={inputType}
                  autoComplete={
                    field === "email"
                      ? "email"
                      : field === "password"
                        ? mode === "login"
                          ? "current-password"
                          : "new-password"
                        : "off"
                  }
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? `auth-${field}-error` : undefined}
                  {...form.register(field)}
                />
                {error?.message && (
                  <p className="field-error" id={`auth-${field}-error`}>
                    {t(`errors.${error.message}` as "errors.required")}
                  </p>
                )}
              </div>
            );
          })}
          <button className="button button-primary" type="submit" disabled={mutation.isPending}>
            {mutation.isPending
              ? t("common.loading")
              : mode === "login"
                ? t("forms.signIn")
                : mode === "register"
                  ? t("forms.signUp")
                  : mode === "forgot-password"
                    ? t("forms.continue")
                    : t("forms.resetPassword")}
          </button>
        </form>
        <div className="auth-footer">
          {mode === "login" ? (
            <>
              <Link href={`/${locale}/forgot-password`}>{t("forms.forgotPassword")}</Link>
              <p>{t("forms.signUp")}? <Link href={`/${locale}/register`}>{t("forms.createAccount")}</Link></p>
            </>
          ) : (
            <Link href={`/${locale}/login`}>{t("forms.signIn")}</Link>
          )}
        </div>
      </section>
    </main>
  );
}

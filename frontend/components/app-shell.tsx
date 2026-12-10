"use client";

import {
  Activity,
  Bell,
  CalendarDays,
  CheckSquare2,
  CircleHelp,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Moon,
  Search,
  Settings,
  Sun,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, apiRequest, isApiError } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import { CurrentUserSchema, type CurrentUser } from "@/lib/types";
import { z } from "zod";

const primaryNavigation = [
  { path: "dashboard", label: "dashboard", icon: LayoutDashboard },
  { path: "plans", label: "plans", icon: ClipboardList },
  { path: "activities", label: "activities", icon: CheckSquare2 },
  { path: "calendar", label: "calendar", icon: CalendarDays },
  { path: "notifications", label: "notifications", icon: Bell },
  { path: "progress", label: "progress", icon: TrendingUp },
] as const;

const secondaryNavigation = [
  { path: "settings", label: "settings", icon: Settings },
  { path: "planning-types", label: "planningTypes", icon: Activity },
  { path: "reminders", label: "reminders", icon: Bell },
  { path: "profile", label: "profile", icon: CircleHelp },
] as const;

export function useCurrentUser() {
  return useQuery({
    queryKey: queryKeys.currentUser,
    queryFn: ({ signal }) =>
      apiRequest<CurrentUser>("/me", CurrentUserSchema, { signal }),
  });
}

function NavigationLink({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  active: boolean;
}) {
  return (
    <Link className={`nav-item${active ? " active" : ""}`} href={href} aria-current={active ? "page" : undefined}>
      <Icon size={17} aria-hidden="true" />
      <span>{label}</span>
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const t = useTranslations();
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const userQuery = useCurrentUser();
  const previousAccount = useRef<string | null>(null);
  const [darkMode, setDarkMode] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("myplane-theme");
    const prefersDark =
      savedTheme === "dark" ||
      (savedTheme === null && window.matchMedia("(prefers-color-scheme: dark)").matches);
    setDarkMode(prefersDark);
    document.documentElement.classList.toggle("dark", prefersDark);
  }, []);

  useEffect(() => {
    const currentAccount = userQuery.data?.id ?? null;
    if (previousAccount.current && currentAccount && previousAccount.current !== currentAccount) {
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] === "account" });
    }
    if (currentAccount) previousAccount.current = currentAccount;
  }, [queryClient, userQuery.data?.id]);

  useEffect(() => {
    if (isApiError(userQuery.error) && userQuery.error.code === "unauthorized") {
      router.replace(`/${locale}/login`);
    }
  }, [locale, router, userQuery.error]);

  const currentPath = pathname.replace(new RegExp(`^/${locale}`), "") || "/dashboard";
  const isActive = (path: string) =>
    currentPath === `/${path}` || currentPath.startsWith(`/${path}/`);

  function changeLocale(nextLocale: string) {
    const supportedLocale = nextLocale === "am" ? "am" : "en";
    router.push(`/${supportedLocale}${currentPath}`);
  }

  function toggleTheme() {
    const nextTheme = !darkMode;
    setDarkMode(nextTheme);
    document.documentElement.classList.toggle("dark", nextTheme);
    window.localStorage.setItem("myplane-theme", nextTheme ? "dark" : "light");
  }

  async function logout() {
    try {
      await apiRequest("/auth/logout", z.unknown(), { method: "POST" });
      queryClient.clear();
      router.replace(`/${locale}/login`);
    } catch (error) {
      if (error instanceof ApiError && error.code === "unauthorized") {
        queryClient.clear();
        router.replace(`/${locale}/login`);
        return;
      }
      window.alert(t("errors.request"));
    }
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = search.trim();
    router.push(`/${locale}/activities${query ? `?q=${encodeURIComponent(query)}` : ""}`);
  }

  const apiNotConfigured =
    userQuery.error instanceof ApiError && userQuery.error.code === "configuration";
  const apiUnavailable =
    userQuery.error instanceof ApiError && userQuery.error.code === "request";
  const displayName = userQuery.data?.displayName || t("common.account");
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase(locale))
    .join("");

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" href={`/${locale}/dashboard`}>
          <span className="brand-mark"><CheckSquare2 size={18} aria-hidden="true" /></span>
          <span>{t("common.appName")}</span>
        </Link>
        <nav className="nav-list" aria-label={t("common.menu")}>
          {primaryNavigation.map(({ path, label, icon }) => (
            <NavigationLink
              key={path}
              href={`/${locale}/${path}`}
              label={t(`nav.${label}`)}
              icon={icon}
              active={isActive(path)}
            />
          ))}
        </nav>
        <div className="sidebar-bottom">
          <nav className="nav-list" aria-label={t("nav.settings")}>
            {secondaryNavigation.map(({ path, label, icon }) => (
              <NavigationLink
                key={path}
                href={`/${locale}/${path}`}
                label={t(`nav.${label}`)}
                icon={icon}
                active={isActive(path)}
              />
            ))}
            {userQuery.data?.role === "admin" && (
              <NavigationLink
                href={`/${locale}/admin`}
                label={t("nav.admin")}
                icon={Settings}
                active={isActive("admin")}
              />
            )}
          </nav>
          <div className="profile-row">
            <div className="avatar" aria-hidden="true">{initials || "M"}</div>
            <div className="profile-copy">
              <strong>{displayName}</strong>
              <span>{userQuery.data?.email || t("common.account")}</span>
            </div>
            <button className="icon-button" type="button" onClick={logout} aria-label={t("nav.logout")}>
              <LogOut size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <form className="topbar-search" role="search" onSubmit={submitSearch}>
            <Search size={16} aria-hidden="true" />
            <input
              aria-label={t("common.search")}
              placeholder={t("common.search")}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </form>
          <div className="topbar-actions">
            <button
              className="icon-button"
              type="button"
              aria-label={t("common.darkMode")}
              aria-pressed={darkMode}
              onClick={toggleTheme}
            >
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <Link className="icon-button" href={`/${locale}/notifications`} aria-label={t("common.notifications")}>
              <Bell size={18} aria-hidden="true" />
            </Link>
            <label className="sr-only" htmlFor="locale-picker">{t("common.language")}</label>
            <select
              id="locale-picker"
              className="locale-select"
              value={locale}
              onChange={(event) => changeLocale(event.target.value)}
              aria-label={t("common.language")}
            >
              <option value="en">English</option>
              <option value="am">አማርኛ</option>
            </select>
          </div>
        </header>

        {userQuery.isError && userQuery.error instanceof ApiError && userQuery.error.code !== "unauthorized" && (
          <div className="api-banner" role="status">
            <CircleHelp size={17} aria-hidden="true" />
            <div>
              <strong>{apiNotConfigured ? t("common.apiUnavailable") : apiUnavailable ? t("errors.request") : t("errors.forbidden")}</strong>
              {apiNotConfigured && <p>{t("common.apiSetup")}</p>}
            </div>
          </div>
        )}

        <main className="page-content">{children}</main>
      </div>

      <nav className="mobile-nav" aria-label={t("common.menu")}>
        {primaryNavigation.slice(0, 5).map(({ path, label, icon: Icon }) => (
          <Link
            key={path}
            href={`/${locale}/${path}`}
            className={isActive(path) ? "active" : ""}
            aria-current={isActive(path) ? "page" : undefined}
          >
            <Icon size={18} aria-hidden="true" />
            <span>{t(`nav.${label}`)}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { translateMessage } from '@/lib/i18n/messages';

interface I18nContextValue {
  locale: string;
  setLocale: (next: string) => void;
  t: (key: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

const STORAGE_KEY = 'myplane.locale';
const LOCALE_EVENT = 'myplane:locale-change';

function subscribeLocale(callback: () => void): () => void {
  window.addEventListener('storage', callback);
  window.addEventListener(LOCALE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(LOCALE_EVENT, callback);
  };
}

function getClientLocale(): string {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) return saved;
    const nav = window.navigator.language?.split('-')[0]?.toLowerCase();
    if (nav === 'am' || nav === 'en') return nav;
  } catch {
    // Ignore storage access errors
  }
  return 'en';
}

function getServerLocale(): string {
  return 'en';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const locale = useSyncExternalStore(
    subscribeLocale,
    getClientLocale,
    getServerLocale,
  );

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: string) => {
    const normalized = next.toLowerCase();
    try {
      window.localStorage.setItem(STORAGE_KEY, normalized);
      window.dispatchEvent(new Event(LOCALE_EVENT));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const t = useCallback(
    (key: string) => translateMessage(locale, key),
    [locale],
  );

  const value = useMemo(
    () => ({ locale, setLocale, t }),
    [locale, setLocale, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used inside I18nProvider');
  }
  return ctx;
}

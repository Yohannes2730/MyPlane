'use client';

import { useQuery } from '@tanstack/react-query';
import { Globe } from 'lucide-react';
import { api } from '@/lib/api/client';
import { useI18n } from '@/providers/i18n-provider';

export function LanguageSelector({
  persistToProfile = false,
  onChanged,
}: {
  persistToProfile?: boolean;
  onChanged?: (locale: string) => void;
}) {
  const { locale, setLocale, t } = useI18n();

  const { data: languages } = useQuery({
    queryKey: ['locales'],
    queryFn: () => api.locales(),
    staleTime: 300_000,
  });

  const list =
    languages && languages.length > 0
      ? languages
      : [
          { code: 'en', name: 'English', nativeName: 'English', enabled: true, isDefault: true },
          { code: 'am', name: 'Amharic', nativeName: 'አማርኛ', enabled: true, isDefault: false },
        ];

  const handleChange = async (nextLocale: string) => {
    setLocale(nextLocale);
    if (persistToProfile) {
      try {
        await api.updateProfile({ locale: nextLocale });
      } catch {
        // Non-fatal if unauthenticated
      }
    }
    onChanged?.(nextLocale);
  };

  return (
    <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
      <Globe className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
      <span className="sr-only">{t('common.language')}</span>
      <select
        aria-label={t('common.language')}
        value={locale}
        onChange={(e) => void handleChange(e.target.value)}
        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
      >
        {list.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.nativeName} ({lang.code.toUpperCase()})
          </option>
        ))}
      </select>
    </label>
  );
}

'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { api, ApiError } from '@/lib/api/client';
import { useI18n } from '@/providers/i18n-provider';

export function useAuthUser() {
  const { setLocale } = useI18n();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['profile'],
    queryFn: () => api.getProfile(),
    retry: (failureCount, err) => {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        return false;
      }
      return failureCount < 1;
    },
  });

  useEffect(() => {
    if (query.data?.profile?.locale) {
      setLocale(query.data.profile.locale);
    }
  }, [query.data?.profile?.locale, setLocale]);

  const invalidateAll = () => {
    void queryClient.invalidateQueries();
  };

  return {
    ...query,
    user: query.data ?? null,
    isUnauthenticated:
      query.error instanceof ApiError && query.error.status === 401,
    invalidateAll,
  };
}

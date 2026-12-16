'use client';

import { Button } from '@/components/ui/primitives';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
      <div className="max-w-md rounded-xl border border-rose-200 bg-white p-6 shadow-xs dark:border-rose-900 dark:bg-slate-900">
        <h2 className="text-lg font-semibold text-rose-900 dark:text-rose-200">
          Unexpected application error
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          {error.message}
        </p>
        <div className="mt-4">
          <Button onClick={reset}>Try again</Button>
        </div>
      </div>
    </div>
  );
}

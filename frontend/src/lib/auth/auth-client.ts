import { createAuthClient } from 'better-auth/react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '');

export const authClient = createAuthClient({
  ...(API_BASE ? { baseURL: `${API_BASE}/api/auth` } : {}),
  fetchOptions: {
    credentials: 'include',
  },
});

import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '@/services/api';
import type { User } from '@/types';

interface AuthCtx {
  user: User | null;
  loading: boolean;
  setUser: (u: User | null) => void;
  logout: () => Promise<void>;
  refresh: () => Promise<unknown>;
}
const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const me = useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      try {
        return (await api.get<{ user: User }>('/auth/me')).user;
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return null;
        throw e;
      }
    },
    staleTime: 60_000,
    retry: false,
  });

  // Mark the user signed out first (so route guards redirect at once), then drop every other
  // cached query. qc.clear() would also drop ['me'] itself and leave the screen on the old user.
  const signOutLocally = () => {
    qc.setQueryData(['me'], null);
    qc.cancelQueries({ predicate: (q) => q.queryKey[0] !== 'me' });
    qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' });
  };

  useEffect(() => {
    const onUnauthorized = () => {
      qc.setQueryData(['me'], null);
    };
    window.addEventListener('proofr:unauthorized', onUnauthorized);
    return () => window.removeEventListener('proofr:unauthorized', onUnauthorized);
  }, [qc]);

  const value: AuthCtx = {
    user: me.data ?? null,
    loading: me.isLoading,
    setUser: (u) => qc.setQueryData(['me'], u),
    logout: async () => {
      await api.post('/auth/logout').catch(() => undefined);
      signOutLocally();
    },
    refresh: () => me.refetch(),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth outside AuthProvider');
  return c;
}

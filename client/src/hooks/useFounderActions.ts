import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '@/services/api';
import type { Draft } from '@/types';

/** Shared mutations for founder actions, with consistent cache invalidation and toasts. */
export function useFounderActions() {
  const qc = useQueryClient();
  const nav = useNavigate();
  const invalidate = () => {
    for (const k of ['founders', 'founder', 'matches', 'saved', 'outreach', 'analytics', 'startup', 'emails']) qc.invalidateQueries({ queryKey: [k] });
  };
  const onError = (e: Error) => toast.error(e.message);

  const save = useMutation({
    mutationFn: ({ id, saved }: { id: string; saved: boolean }) => (saved ? api.del(`/saved-founders/${id}`) : api.put(`/saved-founders/${id}`)),
    onSuccess: (_d, v) => {
      toast.success(v.saved ? 'Removed from saved' : 'Founder saved');
      invalidate();
    },
    onError,
  });
  const dismiss = useMutation({
    mutationFn: ({ id, dismissed }: { id: string; dismissed: boolean }) => (dismissed ? api.del(`/founders/${id}/dismiss`) : api.post(`/founders/${id}/dismiss`)),
    onSuccess: (_d, v) => {
      toast.success(v.dismissed ? 'Restored to your matches' : 'Marked as not relevant — hidden from matches');
      invalidate();
    },
    onError,
  });
  const addToOutreach = useMutation({
    mutationFn: (founderId: string) => api.post<{ created: boolean }>('/outreach', { founderId }),
    onSuccess: (d) => {
      toast.success(d.created ? 'Added to outreach pipeline' : 'Already in your pipeline');
      invalidate();
    },
    onError,
  });
  const generate = useMutation({
    mutationFn: (founderId: string) => api.post<Draft>('/emails', { founderId }),
    onSuccess: (d) => {
      invalidate();
      nav(`/app/emails/${d.id}`);
    },
    onError,
  });
  return { save, dismiss, addToOutreach, generate };
}

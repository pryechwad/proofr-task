import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Trash2 } from 'lucide-react';
import { api } from '@/services/api';
import { useAuth } from '@/context/auth';
import { Badge, Card, CardHeader, FieldError, Input, Label } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { PageHeader } from '@/components/ui/states';
import { fmtDate } from '@/lib/utils';
import type { Weight } from '@/types';

const pwSchema = z
  .object({ currentPassword: z.string().min(1, 'Required'), newPassword: z.string().min(8, 'Use at least 8 characters'), confirm: z.string() })
  .refine((v) => v.newPassword === v.confirm, { path: ['confirm'], message: 'Passwords do not match' });

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const mail = useQuery({ queryKey: ['emails', 'config'], queryFn: () => api.get<{ mode: string; smtpConfigured: boolean; accountEmail: string; allowlist: string[] }>('/emails/config') });
  const weights = useQuery({ queryKey: ['weights'], queryFn: () => api.get<Weight[]>('/matches/weights') });
  const statuses = useQuery({ queryKey: ['contact-statuses'], queryFn: () => api.get<Record<string, { label: string; description: string; implemented: boolean }>>('/founders/contact-statuses') });
  const f = useForm<z.infer<typeof pwSchema>>({ resolver: zodResolver(pwSchema) });
  const e = f.formState.errors;

  return (
    <>
      <PageHeader title="Settings" description="Account, email sending and how the system makes decisions." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Account" />
          <dl className="space-y-2 px-5 py-4 text-[13px]">
            <div className="flex justify-between"><dt className="text-muted">Name</dt><dd>{user?.name}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Email</dt><dd>{user?.email}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Member since</dt><dd>{fmtDate(user?.createdAt)}</dd></div>
          </dl>
        </Card>

        <Card>
          <CardHeader title="Test sending" description="Enforced on the server, not just in this UI" />
          <div className="space-y-2 px-5 py-4 text-[13px]">
            <div className="flex items-center justify-between">
              <span className="text-muted">Mode</span>
              <Badge tone={mail.data?.mode === 'smtp' || mail.data?.mode === 'brevo' ? 'accent' : mail.data?.mode === 'ethereal' ? 'info' : 'warn'}>
                {mail.data?.mode === 'brevo' ? 'Brevo' : mail.data?.mode === 'smtp' ? 'SMTP' : mail.data?.mode === 'ethereal' ? 'Ethereal sandbox' : mail.data?.mode === 'disabled' ? 'Disabled' : '…'}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted">Allowed recipients</span>
              <span className="text-right">{[mail.data?.accountEmail, ...(mail.data?.allowlist ?? [])].filter(Boolean).join(', ')}</span>
            </div>
            <p className="pt-1 text-[12px] text-faint">Founders can never be a recipient. To use real SMTP, set SMTP_HOST/USER/PASS on the server.</p>
          </div>
        </Card>

        <Card>
          <CardHeader title="Change password" />
          <form
            className="space-y-3 px-5 py-4"
            noValidate
            onSubmit={f.handleSubmit(async (v) => {
              try {
                await api.post('/users/me/password', { currentPassword: v.currentPassword, newPassword: v.newPassword });
                toast.success('Password updated');
                f.reset();
              } catch (ex) {
                toast.error((ex as Error).message);
              }
            })}
          >
            <div>
              <Label>Current password</Label>
              <Input type="password" autoComplete="current-password" {...f.register('currentPassword')} />
              <FieldError>{e.currentPassword?.message}</FieldError>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>New password</Label>
                <Input type="password" autoComplete="new-password" {...f.register('newPassword')} />
                <FieldError>{e.newPassword?.message}</FieldError>
              </div>
              <div>
                <Label>Confirm</Label>
                <Input type="password" autoComplete="new-password" {...f.register('confirm')} />
                <FieldError>{e.confirm?.message}</FieldError>
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" loading={f.formState.isSubmitting}>Update password</Button>
            </div>
          </form>
        </Card>

        <Card>
          <CardHeader title="Matching weights" description="Configurable in the server's matching service (DEFAULT_WEIGHTS)" />
          <ul className="space-y-2 px-5 py-4 text-[13px]">
            {weights.data?.map((w) => (
              <li key={w.key} className="flex items-center gap-3">
                <span className="w-44 text-ink-2">{w.label}</span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-subtle">
                  <span className="block h-full rounded-full bg-accent" style={{ width: `${(w.weight / 30) * 100}%` }} />
                </span>
                <span className="w-10 text-right tabular">{w.weight}%</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Contact verification statuses" description="What each status means, and which checks are actually implemented" />
          <ul className="divide-y divide-line">
            {statuses.data &&
              Object.entries(statuses.data).map(([k, s]) => (
                <li key={k} className="flex flex-col gap-1 px-5 py-2.5 text-[13px] sm:flex-row sm:items-center sm:gap-4">
                  <span className="w-40 font-medium">{s.label}</span>
                  <span className="flex-1 text-muted">{s.description}</span>
                  <Badge tone={s.implemented ? 'accent' : 'outline'}>{s.implemented ? 'Implemented' : 'Proposed'}</Badge>
                </li>
              ))}
          </ul>
        </Card>

        <Card className="border-danger/25 lg:col-span-2">
          <CardHeader title="Danger zone" />
          <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[13px] text-muted">Delete your account, profile, drafts, outreach and private imports. This can't be undone.</p>
            <ConfirmDialog
              title="Delete your account?"
              description="All your data will be permanently deleted."
              confirmLabel="Delete account"
              trigger={<Button variant="danger"><Trash2 /> Delete account</Button>}
              onConfirm={async () => {
                await api.del('/users/me');
                await logout();
                nav('/');
              }}
            />
          </div>
        </Card>
      </div>
    </>
  );
}

import { useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { CheckCircle2 } from 'lucide-react';
import { api } from '@/services/api';
import { useAuth } from '@/context/auth';
import { Button } from '@/components/ui/button';
import { FieldError, Input, Label } from '@/components/ui/primitives';
import { Logo } from '@/layouts/AppShell';
import type { User } from '@/types';

function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="flex h-16 items-center px-6">
        <Link to="/">
          <Logo />
        </Link>
      </header>
      <div className="flex flex-1 items-start justify-center px-4 pb-16 pt-6 sm:items-center sm:pt-0">
        <div className="w-full max-w-[380px]">
          <div className="rounded-2xl bg-surface p-7 shadow-panel sm:p-8">
            <h1 className="text-[20px] font-semibold">{title}</h1>
            <p className="mt-1 text-[13px] text-muted">{subtitle}</p>
            <div className="mt-6">{children}</div>
          </div>
          {footer && <div className="mt-5 text-center text-[13px] text-muted">{footer}</div>}
          <p className="mt-8 flex items-center justify-center gap-1.5 text-center text-[11.5px] text-faint">
            <CheckCircle2 className="size-3.5" /> Emails are only ever test-sent to you, never to founders.
          </p>
        </div>
      </div>
    </div>
  );
}

const loginSchema = z.object({ email: z.string().email('Enter a valid email'), password: z.string().min(1, 'Enter your password') });

export function LoginPage() {
  const { setUser } = useAuth();
  const nav = useNavigate();
  const loc = useLocation() as { state?: { from?: string } };
  const [err, setErr] = useState('');
  const f = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });
  const submit = f.handleSubmit(async (v) => {
    setErr('');
    try {
      const { user } = await api.post<{ user: User }>('/auth/login', v);
      setUser(user);
      nav(user.onboarded ? loc.state?.from ?? '/app' : '/onboarding', { replace: true });
    } catch (e) {
      setErr((e as Error).message);
    }
  });
  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to continue your outreach." footer={<>New here? <Link to="/register" className="font-medium text-accent-ink hover:underline">Create an account</Link></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" aria-invalid={!!f.formState.errors.email} {...f.register('email')} />
          <FieldError>{f.formState.errors.email?.message}</FieldError>
        </div>
        <div>
          <div className="flex items-baseline justify-between">
            <Label htmlFor="password">Password</Label>
            <Link to="/forgot-password" className="text-[12px] text-muted hover:text-ink">Forgot password?</Link>
          </div>
          <Input id="password" type="password" autoComplete="current-password" aria-invalid={!!f.formState.errors.password} {...f.register('password')} />
          <FieldError>{f.formState.errors.password?.message}</FieldError>
        </div>
        {err && <div className="rounded-md border border-danger/20 bg-danger-soft px-3 py-2 text-[13px] text-danger">{err}</div>}
        <Button type="submit" variant="primary" className="w-full" size="lg" loading={f.formState.isSubmitting}>
          Sign in
        </Button>
      </form>
    </AuthLayout>
  );
}

const registerSchema = z
  .object({
    name: z.string().trim().min(1, 'Enter your name'),
    email: z.string().email('Enter a valid email'),
    password: z.string().min(8, 'Use at least 8 characters'),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Passwords do not match' });

export function RegisterPage() {
  const { setUser } = useAuth();
  const nav = useNavigate();
  const [err, setErr] = useState('');
  const f = useForm<z.infer<typeof registerSchema>>({ resolver: zodResolver(registerSchema) });
  const e = f.formState.errors;
  const submit = f.handleSubmit(async ({ confirm: _c, ...v }) => {
    setErr('');
    try {
      const { user } = await api.post<{ user: User }>('/auth/register', v);
      setUser(user);
      nav('/onboarding', { replace: true });
    } catch (ex) {
      setErr((ex as Error).message);
    }
  });
  return (
    <AuthLayout title="Create your account" subtitle="It takes about three minutes to set up your profile." footer={<>Already have an account? <Link to="/login" className="font-medium text-accent-ink hover:underline">Sign in</Link></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <Label htmlFor="name">Full name</Label>
          <Input id="name" autoComplete="name" aria-invalid={!!e.name} {...f.register('name')} />
          <FieldError>{e.name?.message}</FieldError>
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" aria-invalid={!!e.email} {...f.register('email')} />
          <FieldError>{e.email?.message}</FieldError>
          <p className="mt-1 text-[12px] text-faint">Test emails can only be sent to this address.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" autoComplete="new-password" aria-invalid={!!e.password} {...f.register('password')} />
            <FieldError>{e.password?.message}</FieldError>
          </div>
          <div>
            <Label htmlFor="confirm">Confirm</Label>
            <Input id="confirm" type="password" autoComplete="new-password" aria-invalid={!!e.confirm} {...f.register('confirm')} />
            <FieldError>{e.confirm?.message}</FieldError>
          </div>
        </div>
        {err && <div className="rounded-md border border-danger/20 bg-danger-soft px-3 py-2 text-[13px] text-danger">{err}</div>}
        <Button type="submit" variant="primary" className="w-full" size="lg" loading={f.formState.isSubmitting}>
          Create account
        </Button>
      </form>
    </AuthLayout>
  );
}

export function ForgotPasswordPage() {
  const [sent, setSent] = useState<{ message: string; previewUrl?: string | null } | null>(null);
  const f = useForm<{ email: string }>({ resolver: zodResolver(z.object({ email: z.string().email('Enter a valid email') })) });
  const submit = f.handleSubmit(async (v) => {
    try {
      setSent(await api.post('/auth/forgot-password', v));
    } catch (e) {
      toast.error((e as Error).message);
    }
  });
  return (
    <AuthLayout title="Reset your password" subtitle="We'll email you a link that's valid for 30 minutes." footer={<Link to="/login" className="font-medium text-accent-ink hover:underline">Back to sign in</Link>}>
      {sent ? (
        <div className="rounded-lg border border-line bg-surface p-4 text-[13px]">
          <p>{sent.message}</p>
          {sent.previewUrl && (
            <p className="mt-2 text-muted">
              Dev sandbox:{' '}
              <a className="text-accent-ink underline" href={sent.previewUrl} target="_blank" rel="noreferrer">
                open the email in Ethereal
              </a>
            </p>
          )}
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" {...f.register('email')} />
            <FieldError>{f.formState.errors.email?.message}</FieldError>
          </div>
          <Button type="submit" variant="primary" className="w-full" size="lg" loading={f.formState.isSubmitting}>
            Send reset link
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const token = params.get('token') ?? '';
  const f = useForm<{ password: string }>({ resolver: zodResolver(z.object({ password: z.string().min(8, 'Use at least 8 characters') })) });
  const submit = f.handleSubmit(async (v) => {
    try {
      await api.post('/auth/reset-password', { token, password: v.password });
      toast.success('Password updated. Please sign in.');
      nav('/login');
    } catch (e) {
      toast.error((e as Error).message);
    }
  });
  return (
    <AuthLayout title="Choose a new password" subtitle="Use at least 8 characters.">
      {!token ? (
        <p className="text-[13px] text-danger">This link is missing its token. Request a new one.</p>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div>
            <Label htmlFor="password">New password</Label>
            <Input id="password" type="password" autoComplete="new-password" {...f.register('password')} />
            <FieldError>{f.formState.errors.password?.message}</FieldError>
          </div>
          <Button type="submit" variant="primary" className="w-full" size="lg" loading={f.formState.isSubmitting}>
            Update password
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}

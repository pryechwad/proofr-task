import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { AlertTriangle, ArrowLeft, ArrowRight, Check, CheckCircle2, FileUp, FileText, Loader2, PartyPopper, Sparkles } from 'lucide-react';
import { api } from '@/services/api';
import { useAuth } from '@/context/auth';
import { Logo } from '@/layouts/AppShell';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/primitives';
import { ProfileEditor, emptyProfile, type ProfileForm } from '@/components/ProfileEditor';
import { PreferencesForm, emptyPreference } from '@/components/PreferencesForm';
import { cn } from '@/lib/utils';
import { ResumeInsights } from '@/components/ResumeInsights';
import type { ParsedResume, Preference, ProfileResponse } from '@/types';
import { profileToForm } from '@/utils/profile';

const STEPS = ['Welcome', 'Resume', 'Extraction', 'Review', 'Preferences', 'Done'];

export default function OnboardingPage() {
  const { user, setUser } = useAuth();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [step, setStep] = useState(() => Math.min(Math.max(user?.onboardingStep ?? 0, 0), 4));
  const [parsed, setParsed] = useState<{ fileName: string; characters: number; parsed: ParsedResume } | null>(null);
  const [form, setForm] = useState<ProfileForm | null>(null);
  const [matchCount, setMatchCount] = useState(0);
  const [aiHeadline, setAiHeadline] = useState<string | null>(null);
  const profile = useQuery({ queryKey: ['profile'], queryFn: () => api.get<ProfileResponse>('/profile') });

  const go = (s: number) => {
    setStep(s);
    api.post('/profile/onboarding-step', { step: s }).catch(() => undefined);
    window.scrollTo({ top: 0 });
  };

  const reviewInitial: ProfileForm =
    form ?? (profile.data?.profile ? profileToForm(profile.data.profile) : { ...emptyProfile, fullName: user?.name ?? '', email: user?.email ?? '' });

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-10 border-b border-line bg-canvas/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-5">
          <Logo />
          <span className="text-[12.5px] text-muted">
            Step {step + 1} of {STEPS.length}
          </span>
        </div>
        <div className="mx-auto hidden max-w-4xl px-5 pb-3 sm:block">
          <ol className="flex items-center gap-2">
            {STEPS.map((s, i) => (
              <li key={s} className="flex flex-1 items-center gap-2">
                <span
                  className={cn(
                    'grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-semibold',
                    i < step ? 'bg-accent text-white' : i === step ? 'bg-ink text-white' : 'bg-subtle text-faint',
                  )}
                >
                  {i < step ? <Check className="size-3" /> : i + 1}
                </span>
                <span className={cn('text-[12px]', i === step ? 'font-medium text-ink' : 'text-muted')}>{s}</span>
                {i < STEPS.length - 1 && <span className="h-px flex-1 bg-line" />}
              </li>
            ))}
          </ol>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 py-8 sm:py-12">
        {step === 0 && (
          <div className="mx-auto max-w-xl text-center animate-slide-up">
            <div className="mx-auto mb-6 grid size-12 place-items-center rounded-xl bg-accent-soft text-accent">
              <Sparkles className="size-6" />
            </div>
            <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.03em]">Hi {user?.name.split(' ')[0]}, let's find your founders.</h1>
            <p className="mt-4 text-[14.5px] text-ink-2">
              We'll read your resume, let you correct anything we got wrong, and ask a few questions about what you're looking for. Then we rank founders at Indian startups by how well they match <em>you</em>, and explain every match.
            </p>
            <div className="mx-auto mt-8 grid max-w-md gap-2 text-left text-[13px]">
              {['Nothing is invented. You review every extracted fact.', 'Your profile is private to your account.', 'Emails are test-sent only to you, never to founders.'].map((t) => (
                <div key={t} className="flex items-center gap-2.5 rounded-md border border-line bg-surface px-3 py-2">
                  <Check className="size-4 text-accent" /> {t}
                </div>
              ))}
            </div>
            <Button variant="primary" size="lg" className="mt-8" onClick={() => go(1)}>
              Get started <ArrowRight />
            </Button>
          </div>
        )}

        {step === 1 && (
          <UploadStep
            onParsed={(r) => {
              setParsed(r);
              setForm(null);
              setAiHeadline(null);
              toast.success('Resume uploaded successfully');
              go(2);
            }}
            onSkip={() => go(3)}
            onBack={() => go(0)}
          />
        )}

        {step === 2 && (
          <ExtractionStep
            data={parsed}
            aiHeadline={aiHeadline}
            onUseHeadline={(h) => {
              setAiHeadline(h);
              toast.success('Headline added. You can edit it on the next step.');
            }}
            onBack={() => go(1)}
            onNext={() => {
              if (parsed) {
                const p = parsed.parsed;
                setForm({
                  fullName: p.fullName || user?.name || '',
                  email: p.email || user?.email || '',
                  phone: p.phone,
                  headline: aiHeadline ?? p.headline,
                  summary: p.summary,
                  location: p.location,
                  skills: p.skills,
                  interests: p.interests,
                  achievements: p.achievements,
                  education: p.education,
                  experiences: p.experiences,
                  projects: p.projects,
                });
              }
              go(3);
            }}
          />
        )}

        {step === 3 && (
          <div className="animate-slide-up">
            <h1 className="text-[20px] font-semibold">Review your profile</h1>
            <p className="mb-6 mt-1 text-[13.5px] text-muted">Fix anything we got wrong and add what we missed. Matching and emails use only what you confirm here.</p>
            {profile.isLoading && !form ? (
              <Loader2 className="mx-auto size-5 animate-spin text-muted" />
            ) : (
              <ProfileEditor
                key={form ? 'parsed' : 'saved'}
                initial={reviewInitial}
                submitLabel="Confirm profile"
                secondary={
                  <Button type="button" variant="ghost" onClick={() => go(1)}>
                    <ArrowLeft /> Back
                  </Button>
                }
                onSubmit={async (v) => {
                  try {
                    await api.put('/profile', { ...v, confirm: true });
                    await qc.invalidateQueries({ queryKey: ['profile'] });
                    go(4);
                  } catch (e) {
                    toast.error((e as Error).message);
                  }
                }}
              />
            )}
          </div>
        )}

        {step === 4 && (
          <div className="animate-slide-up">
            <h1 className="text-[20px] font-semibold">What are you looking for?</h1>
            <p className="mb-6 mt-1 text-[13.5px] text-muted">These preferences feed directly into match scores. You can change them any time.</p>
            <Card className="p-5 sm:p-6">
              <PreferencesForm
                initial={profile.data?.preference ? { ...emptyPreference, ...profile.data.preference } : emptyPreference}
                skillSuggestions={profile.data?.profile?.skills.map((s) => s.name).slice(0, 12) ?? []}
                submitLabel="Finish & find founders"
                secondary={
                  <Button type="button" variant="ghost" onClick={() => go(3)}>
                    <ArrowLeft /> Back
                  </Button>
                }
                onSubmit={async (p: Preference) => {
                  try {
                    const r = await api.put<{ matchesComputed: number }>('/profile/preferences?complete=true', p);
                    setMatchCount(r.matchesComputed);
                    if (user) setUser({ ...user, onboarded: true, onboardingStep: 6 });
                    qc.invalidateQueries();
                    setStep(5);
                  } catch (e) {
                    toast.error((e as Error).message);
                  }
                }}
              />
            </Card>
          </div>
        )}

        {step === 5 && (
          <div className="mx-auto max-w-lg text-center animate-slide-up">
            <div className="mx-auto mb-6 grid size-12 place-items-center rounded-xl bg-accent-soft text-accent">
              <PartyPopper className="size-6" />
            </div>
            <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.03em]">You're all set.</h1>
            <p className="mt-3 text-[14.5px] text-ink-2">
              We scored <strong>{matchCount}</strong> founders against your profile. Your best matches are waiting.
            </p>
            <div className="mt-8 flex justify-center gap-2">
              <Button variant="secondary" size="lg" onClick={() => nav('/app')}>
                Go to overview
              </Button>
              <Button variant="primary" size="lg" onClick={() => nav('/app/matches')}>
                See my matches <ArrowRight />
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function UploadStep({ onParsed, onSkip, onBack }: { onParsed: (r: { fileName: string; characters: number; parsed: ParsedResume }) => void; onSkip: () => void; onBack: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState('');
  const upload = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    if (!/\.(pdf|docx)$/i.test(file.name)) return setError('Please choose a .pdf or .docx file.');
    if (file.size > 5 * 1024 * 1024) return setError('That file is larger than 5 MB.');
    const fd = new FormData();
    fd.append('resume', file);
    setBusy(true);
    try {
      onParsed(await api.post('/resume', fd));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mx-auto max-w-xl animate-slide-up">
      <h1 className="text-[20px] font-semibold">Upload your resume</h1>
      <p className="mt-1 text-[13.5px] text-muted">PDF or DOCX, up to 5 MB. It's parsed on our server with open-source libraries; no third-party AI sees it.</p>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          upload(e.dataTransfer.files[0]);
        }}
        onClick={() => !busy && input.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && input.current?.click()}
        className={cn(
          'mt-6 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-14 text-center transition-colors',
          drag ? 'border-accent bg-accent-soft/50' : 'border-line-strong bg-surface hover:border-accent/60',
        )}
      >
        {busy ? (
          <>
            <Loader2 className="size-7 animate-spin text-accent" />
            <p className="mt-3 text-[13.5px] font-medium">Reading your resume…</p>
          </>
        ) : (
          <>
            <FileUp className="size-7 text-muted" />
            <p className="mt-3 text-[13.5px] font-medium">Drop your resume here, or click to browse</p>
            <p className="mt-1 text-[12px] text-faint">.pdf · .docx</p>
          </>
        )}
        <input ref={input} type="file" accept=".pdf,.docx" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
      </div>
      {error && (
        <div className="mt-3 flex items-start gap-2 rounded-md border border-danger/20 bg-danger-soft px-3 py-2 text-[13px] text-danger">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" /> {error}
        </div>
      )}
      <div className="mt-6 flex items-center justify-between">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft /> Back
        </Button>
        <Button variant="link" onClick={onSkip}>
          Skip, I'll fill it in manually
        </Button>
      </div>
    </div>
  );
}

function Fact({ label, values }: { label: string; values: string[] }) {
  return (
    <div className="grid grid-cols-[120px_1fr] gap-3 border-b border-line py-2.5 last:border-0">
      <div className="text-[12.5px] text-muted">{label}</div>
      <div className="flex flex-wrap gap-1.5 text-[13px]">
        {values.length ? values.map((v, i) => <Badge key={i} tone="outline">{v}</Badge>) : <span className="text-faint">Not found</span>}
      </div>
    </div>
  );
}

function ExtractionStep({ data, aiHeadline, onUseHeadline, onBack, onNext }: { data: { fileName: string; characters: number; parsed: ParsedResume } | null; aiHeadline: string | null; onUseHeadline: (h: string) => void; onBack: () => void; onNext: () => void }) {
  if (!data) {
    return (
      <div className="text-center">
        <p className="text-[13.5px] text-muted">No resume parsed in this session.</p>
        <Button className="mt-4" onClick={onBack}>
          Upload a resume
        </Button>
      </div>
    );
  }
  const p = data.parsed;
  return (
    <div className="animate-slide-up">
      <div className="mb-5 flex items-center gap-3 rounded-xl border border-accent/20 bg-accent-soft px-4 py-3">
        <CheckCircle2 className="size-5 shrink-0 text-accent" />
        <div>
          <div className="text-[14px] font-semibold text-accent-ink">Resume uploaded successfully</div>
          <div className="text-[12.5px] text-accent-ink/80">We read {data.fileName}. Check the details below, then review and edit.</div>
        </div>
      </div>
      <h1 className="text-[20px] font-semibold">Here's what we read</h1>
      <p className="mt-1 text-[13.5px] text-muted">
        <FileText className="mr-1 inline size-3.5" />
        {data.fileName} · {data.characters.toLocaleString()} characters extracted. Next you can edit all of it.
      </p>
      {p.warnings.length > 0 && (
        <div className="mt-5 space-y-1.5 rounded-lg border border-warn/20 bg-warn-soft px-4 py-3 text-[13px] text-warn">
          {p.warnings.map((w) => (
            <div key={w} className="flex gap-2">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" /> {w}
            </div>
          ))}
        </div>
      )}
      <Card className="mt-5 px-5 py-2">
        <Fact label="Name" values={p.fullName ? [p.fullName] : []} />
        <Fact label="Email" values={p.email ? [p.email] : []} />
        <Fact label="Location" values={p.location ? [p.location] : []} />
        <Fact label="Education" values={p.education.map((e) => [e.degree, e.institution].filter(Boolean).join(', '))} />
        <Fact label="Companies" values={p.experiences.map((e) => [e.title, e.company].filter(Boolean).join(' · '))} />
        <Fact label="Skills" values={p.skills} />
        <Fact label="Projects" values={p.projects.map((x) => x.name)} />
        <Fact label="Interests" values={p.interests} />
        <Fact label="Achievements" values={p.achievements.slice(0, 6)} />
      </Card>
      <ResumeInsights className="mt-5" version={`${data.fileName}:${data.characters}`} onUseHeadline={onUseHeadline} usedHeadline={aiHeadline} />
      <div className="mt-6 flex items-center justify-between">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft /> Upload a different file
        </Button>
        <Button variant="primary" onClick={onNext}>
          Review & edit <ArrowRight />
        </Button>
      </div>
    </div>
  );
}

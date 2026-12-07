import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Tabs from '@radix-ui/react-tabs';
import { toast } from 'sonner';
import { FileText, Upload } from 'lucide-react';
import { api } from '@/services/api';
import { Card, Skeleton } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { ErrorState, PageHeader } from '@/components/ui/states';
import { ResumeInsights, useAssist } from '@/components/ResumeInsights';
import { ProfileEditor, type ProfileForm } from '@/components/ProfileEditor';
import { PreferencesForm, emptyPreference } from '@/components/PreferencesForm';
import { fmtDate } from '@/lib/utils';
import { profileToForm } from '@/utils/profile';
import type { ParsedResume, ProfileResponse } from '@/types';

export default function ProfilePage() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['profile'], queryFn: () => api.get<ProfileResponse>('/profile') });
  const [override, setOverride] = useState<ProfileForm | null>(null);
  const [formKey, setFormKey] = useState(0);
  const file = useRef<HTMLInputElement>(null);
  const [parsing, setParsing] = useState(false);
  const assist = useAssist();

  if (q.isError) return <Card><ErrorState error={q.error} onRetry={() => q.refetch()} /></Card>;
  if (!q.data) return <Skeleton className="h-96" />;
  const p = q.data.profile;

  const reupload = async (f?: File) => {
    if (!f) return;
    const fd = new FormData();
    fd.append('resume', f);
    setParsing(true);
    try {
      const r = await api.post<{ parsed: ParsedResume }>('/resume', fd);
      const x = r.parsed;
      setOverride({
        fullName: x.fullName || p?.fullName || '',
        email: x.email || p?.email || '',
        phone: x.phone,
        headline: x.headline,
        summary: x.summary,
        location: x.location,
        skills: x.skills,
        interests: x.interests,
        achievements: x.achievements,
        education: x.education,
        experiences: x.experiences,
        projects: x.projects,
      });
      setFormKey((k) => k + 1);
      qc.invalidateQueries({ queryKey: ['profile'] });
      toast.success('Resume uploaded successfully. Review the fields below, then save.');
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setParsing(false);
      if (file.current) file.current.value = '';
    }
  };

  return (
    <>
      <PageHeader
        title="My profile"
        description="This is the only information matching and emails use. Saving re-scores every founder."
        actions={
          <>
            {p?.resumeFileName && (
              <span className="hidden items-center gap-1 text-[12px] text-muted sm:flex">
                <FileText className="size-3.5" /> {p.resumeFileName} · {fmtDate(p.parsedAt)}
              </span>
            )}
            <Button onClick={() => file.current?.click()} loading={parsing}>
              <Upload /> Re-upload resume
            </Button>
            <input ref={file} type="file" accept=".pdf,.docx" className="hidden" onChange={(e) => reupload(e.target.files?.[0])} />
          </>
        }
      />
      <Tabs.Root defaultValue="profile">
        <Tabs.List className="mb-5 flex gap-1 border-b border-line">
          {[
            ['profile', 'Background'],
            ['prefs', 'Preferences'],
            ...(assist.enabled && p?.hasResumeText ? [['assist', 'Resume suggestions']] : []),
          ].map(([v, l]) => (
            <Tabs.Trigger key={v} value={v} className="-mb-px border-b-2 border-transparent px-3 py-2 text-[13px] font-medium text-muted data-[state=active]:border-ink data-[state=active]:text-ink">
              {l}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <Tabs.Content value="profile">
          {override && (
            <div className="mb-4 rounded-md border border-warn/20 bg-warn-soft px-4 py-2.5 text-[13px] text-warn">
              Showing fields from your new resume. Nothing is saved until you click Save profile.
            </div>
          )}
          <ProfileEditor
            key={formKey}
            initial={override ?? (p ? profileToForm(p) : profileToForm({ fullName: '', email: '', phone: '', headline: '', summary: '', location: '', interests: [], achievements: [], education: [], experiences: [], skills: [], projects: [] } as never))}
            submitLabel="Save profile"
            onSubmit={async (v) => {
              try {
                await api.put('/profile', { ...v, confirm: true });
                setOverride(null);
                await qc.invalidateQueries();
                toast.success('Profile saved and matches re-scored');
              } catch (e) {
                toast.error((e as Error).message);
              }
            }}
          />
        </Tabs.Content>
        <Tabs.Content value="assist">
          <ResumeInsights
            version={p?.parsedAt ?? 'none'}
            onUseHeadline={(h) => {
              setOverride({ ...(override ?? (p ? profileToForm(p) : ({} as never))), headline: h });
              setFormKey((k) => k + 1);
              toast.success('Headline added to the Background tab. Save your profile to keep it.');
            }}
            usedHeadline={override?.headline ?? null}
          />
        </Tabs.Content>
        <Tabs.Content value="prefs">
          <Card className="p-5 sm:p-6">
            <PreferencesForm
              initial={q.data.preference ? { ...emptyPreference, ...q.data.preference } : emptyPreference}
              skillSuggestions={p?.skills.map((s) => s.name).slice(0, 12) ?? []}
              submitLabel="Save preferences"
              onSubmit={async (pref) => {
                try {
                  await api.put('/profile/preferences', pref);
                  await qc.invalidateQueries();
                  toast.success('Preferences saved and matches re-scored');
                } catch (e) {
                  toast.error((e as Error).message);
                }
              }}
            />
          </Card>
        </Tabs.Content>
      </Tabs.Root>
    </>
  );
}

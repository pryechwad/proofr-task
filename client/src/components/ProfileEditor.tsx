import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash2, GraduationCap, Briefcase, FolderGit2, UserRound, Tags } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Card, FieldError, Input, Label, Textarea } from '@/components/ui/primitives';
import { TagInput } from '@/components/ui/tag-input';

const schema = z.object({
  fullName: z.string().trim().min(1, 'Your name is required'),
  email: z.union([z.literal(''), z.string().trim().email('Enter a valid email')]),
  phone: z.string(),
  headline: z.string().max(200),
  summary: z.string().max(2000),
  location: z.string(),
  skills: z.array(z.string()),
  interests: z.array(z.string()),
  achievements: z.array(z.string()),
  education: z.array(z.object({ institution: z.string().trim().min(1, 'Institution is required'), degree: z.string(), field: z.string(), startYear: z.string(), endYear: z.string() })),
  experiences: z.array(z.object({ company: z.string().trim().min(1, 'Company is required'), title: z.string(), startDate: z.string(), endDate: z.string(), description: z.string() })),
  projects: z.array(z.object({ name: z.string().trim().min(1, 'Project name is required'), description: z.string(), technologies: z.array(z.string()) })),
});
export type ProfileForm = z.infer<typeof schema>;

export const emptyProfile: ProfileForm = {
  fullName: '', email: '', phone: '', headline: '', summary: '', location: '',
  skills: [], interests: [], achievements: [], education: [], experiences: [], projects: [],
};

function Section({ icon: Icon, title, hint, children, action }: { icon: typeof UserRound; title: string; hint?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <Card>
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
        <div className="flex items-center gap-2">
          <Icon className="size-4 text-muted" />
          <h3 className="text-[13.5px] font-semibold">{title}</h3>
          {hint && <span className="hidden text-[12px] text-faint sm:inline">· {hint}</span>}
        </div>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </Card>
  );
}

export function ProfileEditor({
  initial,
  onSubmit,
  submitLabel,
  secondary,
}: {
  initial: ProfileForm;
  onSubmit: (v: ProfileForm) => Promise<void>;
  submitLabel: string;
  secondary?: ReactNode;
}) {
  const f = useForm<ProfileForm>({ resolver: zodResolver(schema), defaultValues: initial });
  const edu = useFieldArray({ control: f.control, name: 'education' });
  const exp = useFieldArray({ control: f.control, name: 'experiences' });
  const proj = useFieldArray({ control: f.control, name: 'projects' });
  const e = f.formState.errors;

  return (
    <form onSubmit={f.handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <Section icon={UserRound} title="Basics">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label>Full name</Label>
            <Input aria-invalid={!!e.fullName} {...f.register('fullName')} />
            <FieldError>{e.fullName?.message}</FieldError>
          </div>
          <div>
            <Label>Headline</Label>
            <Input placeholder="e.g. Final-year CS student building full-stack apps" {...f.register('headline')} />
          </div>
          <div>
            <Label>Email on resume</Label>
            <Input aria-invalid={!!e.email} {...f.register('email')} />
            <FieldError>{e.email?.message}</FieldError>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Phone</Label>
              <Input {...f.register('phone')} />
            </div>
            <div>
              <Label>Location</Label>
              <Input placeholder="Pune" {...f.register('location')} />
            </div>
          </div>
          <div className="sm:col-span-2">
            <Label>Summary</Label>
            <Textarea rows={3} placeholder="Two or three lines about you" {...f.register('summary')} />
          </div>
        </div>
      </Section>

      <Section icon={Tags} title="Skills & interests" hint="press Enter to add">
        <div className="space-y-4">
          <div>
            <Label>Skills</Label>
            <Controller control={f.control} name="skills" render={({ field }) => <TagInput value={field.value} onChange={field.onChange} placeholder="React, Python, SQL…" />} />
          </div>
          <div>
            <Label>Interests</Label>
            <Controller
              control={f.control}
              name="interests"
              render={({ field }) => <TagInput value={field.value} onChange={field.onChange} placeholder="fintech, open source, chess…" suggestions={['fintech', 'developer tools', 'ai', 'climate', 'healthtech', 'edtech', 'consumer', 'saas', 'open source', 'spacetech']} />}
            />
          </div>
          <div>
            <Label>Achievements & certifications</Label>
            <Controller control={f.control} name="achievements" render={({ field }) => <TagInput value={field.value} onChange={field.onChange} placeholder="Add one at a time" />} />
          </div>
        </div>
      </Section>

      <Section
        icon={GraduationCap}
        title="Education"
        action={
          <Button type="button" size="sm" variant="ghost" onClick={() => edu.append({ institution: '', degree: '', field: '', startYear: '', endYear: '' })}>
            <Plus /> Add
          </Button>
        }
      >
        {edu.fields.length === 0 && <p className="text-[13px] text-muted">No education added.</p>}
        <div className="space-y-3">
          {edu.fields.map((row, i) => (
            <div key={row.id} className="grid gap-3 rounded-md border border-line bg-canvas/60 p-3 sm:grid-cols-[2fr_1fr_1fr_80px_80px_auto]">
              <div>
                <Label className="sm:hidden">Institution</Label>
                <Input placeholder="Institution" aria-invalid={!!e.education?.[i]?.institution} {...f.register(`education.${i}.institution`)} />
                <FieldError>{e.education?.[i]?.institution?.message}</FieldError>
              </div>
              <Input placeholder="Degree" {...f.register(`education.${i}.degree`)} />
              <Input placeholder="Field" {...f.register(`education.${i}.field`)} />
              <Input placeholder="From" {...f.register(`education.${i}.startYear`)} />
              <Input placeholder="To" {...f.register(`education.${i}.endYear`)} />
              <Button type="button" size="icon" variant="ghost" aria-label="Remove education" onClick={() => edu.remove(i)}>
                <Trash2 className="text-muted" />
              </Button>
            </div>
          ))}
        </div>
      </Section>

      <Section
        icon={Briefcase}
        title="Experience"
        action={
          <Button type="button" size="sm" variant="ghost" onClick={() => exp.append({ company: '', title: '', startDate: '', endDate: '', description: '' })}>
            <Plus /> Add
          </Button>
        }
      >
        {exp.fields.length === 0 && <p className="text-[13px] text-muted">No experience added. Internships and freelance work count.</p>}
        <div className="space-y-3">
          {exp.fields.map((row, i) => (
            <div key={row.id} className="space-y-3 rounded-md border border-line bg-canvas/60 p-3">
              <div className="grid gap-3 sm:grid-cols-[1.4fr_1.4fr_1fr_1fr_auto]">
                <div>
                  <Input placeholder="Company" aria-invalid={!!e.experiences?.[i]?.company} {...f.register(`experiences.${i}.company`)} />
                  <FieldError>{e.experiences?.[i]?.company?.message}</FieldError>
                </div>
                <Input placeholder="Title" {...f.register(`experiences.${i}.title`)} />
                <Input placeholder="Start" {...f.register(`experiences.${i}.startDate`)} />
                <Input placeholder="End" {...f.register(`experiences.${i}.endDate`)} />
                <Button type="button" size="icon" variant="ghost" aria-label="Remove experience" onClick={() => exp.remove(i)}>
                  <Trash2 className="text-muted" />
                </Button>
              </div>
              <Textarea rows={2} placeholder="What you did" {...f.register(`experiences.${i}.description`)} />
            </div>
          ))}
        </div>
      </Section>

      <Section
        icon={FolderGit2}
        title="Projects"
        action={
          <Button type="button" size="sm" variant="ghost" onClick={() => proj.append({ name: '', description: '', technologies: [] })}>
            <Plus /> Add
          </Button>
        }
      >
        {proj.fields.length === 0 && <p className="text-[13px] text-muted">No projects added. Projects strongly improve matching.</p>}
        <div className="space-y-3">
          {proj.fields.map((row, i) => (
            <div key={row.id} className="space-y-3 rounded-md border border-line bg-canvas/60 p-3">
              <div className="flex gap-3">
                <div className="flex-1">
                  <Input placeholder="Project name" aria-invalid={!!e.projects?.[i]?.name} {...f.register(`projects.${i}.name`)} />
                  <FieldError>{e.projects?.[i]?.name?.message}</FieldError>
                </div>
                <Button type="button" size="icon" variant="ghost" aria-label="Remove project" onClick={() => proj.remove(i)}>
                  <Trash2 className="text-muted" />
                </Button>
              </div>
              <Textarea rows={2} placeholder="What it does and what you built" {...f.register(`projects.${i}.description`)} />
              <Controller control={f.control} name={`projects.${i}.technologies`} render={({ field }) => <TagInput value={field.value} onChange={field.onChange} placeholder="Technologies used" />} />
            </div>
          ))}
        </div>
      </Section>

      <div className="sticky bottom-0 -mx-1 flex items-center justify-end gap-2 border-t border-line bg-canvas/90 px-1 py-3 backdrop-blur">
        {secondary}
        <Button type="submit" variant="primary" loading={f.formState.isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

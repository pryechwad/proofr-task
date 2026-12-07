import { z } from 'zod';

const str = (max = 300) => z.string().trim().max(max);
const strArr = (maxItems = 50, max = 120) => z.array(str(max)).max(maxItems).default([]);

export const registerSchema = z.object({
  name: str(80).min(1, 'Name is required'),
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(8, 'Use at least 8 characters').max(128),
});
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(128),
});
export const forgotSchema = z.object({ email: z.string().trim().toLowerCase().email() });
export const resetSchema = z.object({ token: z.string().min(20).max(200), password: z.string().min(8).max(128) });
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(8).max(128) });

export const profileSchema = z.object({
  fullName: str(120).default(''),
  email: z.union([z.literal(''), z.string().trim().email()]).default(''),
  phone: str(40).default(''),
  headline: str(200).default(''),
  summary: str(2000).default(''),
  location: str(120).default(''),
  interests: strArr(30),
  achievements: strArr(30, 300),
  skills: strArr(80, 60),
  education: z
    .array(z.object({ institution: str(200).min(1), degree: str(120).default(''), field: str(120).default(''), startYear: str(20).default(''), endYear: str(20).default('') }))
    .max(10)
    .default([]),
  experiences: z
    .array(z.object({ company: str(200).min(1), title: str(200).default(''), startDate: str(40).default(''), endDate: str(40).default(''), description: str(2000).default('') }))
    .max(20)
    .default([]),
  projects: z
    .array(z.object({ name: str(200).min(1), description: str(2000).default(''), technologies: strArr(30, 60) }))
    .max(20)
    .default([]),
  confirm: z.boolean().optional(),
});

export const preferenceSchema = z.object({
  industries: strArr(20),
  roles: strArr(20),
  stages: strArr(10),
  locations: strArr(20),
  skillsToUse: strArr(30),
  companyTypes: strArr(20),
  purpose: str(200).default('Explore roles and internships'),
});

const csvList = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((v) => (v === undefined ? [] : Array.isArray(v) ? v : v.split(',')).map((s) => s.trim()).filter(Boolean));

export const startupQuery = z.object({
  q: str(100).optional(),
  industry: csvList,
  stage: csvList,
  location: csvList,
  sort: z.enum(['name', 'founded_desc', 'founded_asc', 'recent']).default('name'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const founderQuery = z.object({
  q: str(100).optional(),
  industry: csvList,
  stage: csvList,
  location: csvList,
  minScore: z.coerce.number().int().min(0).max(100).optional(),
  contact: z.enum(['any', 'available', 'none']).default('any'),
  recentDays: z.coerce.number().int().min(1).max(365).optional(),
  includeDismissed: z.coerce.boolean().default(false),
  sort: z.enum(['score', 'name', 'recent']).default('score'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const draftCreateSchema = z.object({
  founderId: z.string().min(1),
  purpose: str(200).optional(),
  variant: z.coerce.number().int().min(0).max(50).optional(),
});
export const draftUpdateSchema = z.object({
  subject: str(200).min(1, 'Subject is required'),
  body: z.string().trim().min(1, 'Body is required').max(5000),
});
export const regenerateSchema = z.object({ purpose: str(200).optional() });
export const aiRewriteSchema = z.object({ tone: z.enum(['natural', 'concise', 'warm', 'confident']).optional() });
export const testSendSchema = z.object({ to: z.string().trim().toLowerCase().email().optional() });

export const OUTREACH_STATUSES = ['DISCOVERED', 'SAVED', 'DRAFT', 'APPROVED', 'TEST_SENT', 'CONTACTED', 'REPLIED', 'FOLLOW_UP', 'CLOSED'] as const;
export const outreachCreateSchema = z.object({ founderId: z.string().min(1), notes: str(5000).optional() });
export const outreachUpdateSchema = z.object({
  status: z.enum(OUTREACH_STATUSES).optional(),
  notes: str(5000).optional(),
  followUpAt: z.union([z.string().datetime({ offset: true }), z.string().date(), z.null()]).optional(),
});
export const outreachNoteSchema = z.object({ message: str(2000).min(1) });
export const outreachQuery = z.object({
  q: str(100).optional(),
  status: csvList,
  sort: z.enum(['recent', 'followup', 'name']).default('recent'),
});

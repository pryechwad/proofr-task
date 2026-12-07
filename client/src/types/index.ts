export interface User {
  id: string;
  email: string;
  name: string;
  onboardingStep: number;
  onboarded: boolean;
  createdAt: string;
}

export interface Education { institution: string; degree: string; field: string; startYear: string; endYear: string }
export interface Experience { company: string; title: string; startDate: string; endDate: string; description: string }
export interface ProjectT { name: string; description: string; technologies: string[] }

export interface Profile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  headline: string;
  summary: string;
  location: string;
  interests: string[];
  achievements: string[];
  resumeFileName: string | null;
  parsedAt: string | null;
  confirmedAt: string | null;
  hasResumeText: boolean;
  education: Education[];
  experiences: Experience[];
  skills: { name: string; normalized: string }[];
  projects: ProjectT[];
}

export interface Preference {
  industries: string[];
  roles: string[];
  stages: string[];
  locations: string[];
  skillsToUse: string[];
  companyTypes: string[];
  purpose: string;
}

export interface ProfileResponse {
  profile: Profile | null;
  preference: Preference | null;
  onboardingStep: number;
  onboarded: boolean;
}

export interface ParsedResume {
  fullName: string;
  email: string;
  phone: string;
  headline: string;
  summary: string;
  location: string;
  education: Education[];
  experiences: Experience[];
  skills: string[];
  projects: ProjectT[];
  achievements: string[];
  interests: string[];
  warnings: string[];
}

export interface Startup {
  id: string;
  slug: string;
  name: string;
  website: string;
  domain: string;
  description: string;
  industry: string;
  tags: string[];
  techKeywords: string[];
  headquarters: string;
  foundedYear: number | null;
  stage: string;
  sizeRange: string;
  fundingInfo: string;
  isSample: boolean;
  sourceUrl: string;
  ownerId: string | null;
  lastVerifiedAt: string | null;
  websiteStatus: string;
  websiteTitle: string;
  mxStatus: string;
  mxHosts: string[];
  createdAt: string;
  source?: { name: string; description?: string; kind?: string } | null;
}

export type ContactStatus = 'NOT_FOUND' | 'PUBLICLY_LISTED' | 'SYNTAX_VALID' | 'DOMAIN_VALID' | 'MX_CHECKED' | 'UNVERIFIED' | 'PROVIDER_VERIFIED';

export interface FounderContact {
  id: string;
  email: string;
  method: 'PUBLIC_SOURCE' | 'PATTERN_CANDIDATE';
  status: ContactStatus;
  sourceUrl: string | null;
  evidence: string;
  checkedAt: string | null;
  statusInfo?: { label: string; description: string; implemented: boolean };
}

export interface MatchExplanation {
  headline: string;
  reasons: string[];
  sharedSkills: string[];
  sharedEducation: string[];
  sharedCompanies: string[];
  industryOverlap: string[];
  relevantExperience: string[];
  relevantProjects: string[];
  potentialContribution: string;
  outreachAngle: string;
  missingInfo: string[];
}

export type SignalKey = 'skills' | 'experience' | 'education' | 'industry' | 'projects' | 'role' | 'stageLocation';
export interface Match {
  id: string;
  founderId: string;
  score: number;
  breakdown: Record<SignalKey, number>;
  explanation: MatchExplanation;
  dismissed: boolean;
  computedAt: string;
}
export interface Weight { key: SignalKey; label: string; weight: number }

export type OutreachStatus = 'DISCOVERED' | 'SAVED' | 'DRAFT' | 'APPROVED' | 'TEST_SENT' | 'CONTACTED' | 'REPLIED' | 'FOLLOW_UP' | 'CLOSED';

export interface FounderListItem {
  id: string;
  name: string;
  designation: string;
  createdAt: string;
  startup: Pick<Startup, 'id' | 'slug' | 'name' | 'industry' | 'stage' | 'headquarters' | 'description' | 'website'>;
  score: number | null;
  dismissed: boolean;
  headline: string | null;
  contactStatus: ContactStatus;
  contactAvailable: boolean;
  saved: boolean;
  outreach: { id: string; status: OutreachStatus } | null;
}

export interface FounderDetail {
  id: string;
  name: string;
  designation: string;
  bio: string;
  education: string[];
  previousCompanies: string[];
  expertise: string[];
  profileUrl: string | null;
  sourceUrl: string;
  nameOnSite: boolean | null;
  evidenceUrl: string | null;
  lastVerifiedAt: string | null;
  createdAt: string;
  startup: Startup;
  contacts: FounderContact[];
  mailProvider: string;
  match: Match | null;
  saved: boolean;
  outreach: { id: string; status: OutreachStatus } | null;
  drafts: { id: string; subject: string; status: DraftStatus; updatedAt: string }[];
  colleagues: { id: string; name: string; designation: string }[];
}

export interface MatchListItem extends Match {
  rank: number;
  saved: boolean;
  founder: FounderDetail & { startup: Startup; contacts: FounderContact[] };
}

export type DraftStatus = 'DRAFT' | 'APPROVED' | 'TEST_SENT';
export interface Draft {
  id: string;
  founderId: string;
  subject: string;
  body: string;
  status: DraftStatus;
  variant: number;
  facts: Record<string, unknown>;
  approvedAt: string | null;
  testSentAt: string | null;
  testSentTo: string | null;
  createdAt: string;
  updatedAt: string;
  founder: { id: string; name: string; designation: string; startup: { name: string } & Partial<Startup> };
}

export interface OutreachActivity {
  id: string;
  type: string;
  message: string;
  fromStatus: OutreachStatus | null;
  toStatus: OutreachStatus | null;
  createdAt: string;
}
export interface Outreach {
  id: string;
  founderId: string;
  status: OutreachStatus;
  notes: string;
  followUpAt: string | null;
  lastActivityAt: string;
  createdAt: string;
  founder: { id: string; name: string; designation: string; score?: number | null; startup: { id: string; name: string; industry?: string } };
  activities?: OutreachActivity[];
  _count?: { activities: number };
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
}
export interface Facet { value: string; count: number }

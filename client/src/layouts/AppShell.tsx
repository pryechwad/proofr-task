import { Suspense, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import {
  BarChart3,
  Bookmark,
  Building2,
  ChevronRight,
  ChevronsUpDown,
  Grid2x2,
  Home,
  KanbanSquare,
  LayoutDashboard,
  LogOut,
  Mail,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  UserRound,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '@/context/auth';
import { api } from '@/services/api';
import { Avatar } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';
import type { AnalyticsOverview } from '@/pages/Overview';

type CountKey = 'strongMatches' | 'saved' | 'drafts' | 'outreach';
interface NavEntry {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  count?: CountKey;
}

const NAV: { group: string; items: NavEntry[] }[] = [
  {
    group: 'Workspace',
    items: [
      { to: '/app', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/app/matches', label: 'Matches', icon: Sparkles, count: 'strongMatches' },
      { to: '/app/saved', label: 'Saved', icon: Bookmark, count: 'saved' },
    ],
  },
  {
    group: 'Database',
    items: [
      { to: '/app/startups', label: 'Startups', icon: Building2 },
      { to: '/app/founders', label: 'Founders', icon: Users },
    ],
  },
  {
    group: 'Outreach',
    items: [
      { to: '/app/emails', label: 'Emails', icon: Mail, count: 'drafts' },
      { to: '/app/pipeline', label: 'Pipeline', icon: KanbanSquare, count: 'outreach' },
      { to: '/app/analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
];

const ACCOUNT: NavEntry[] = [
  { to: '/app/profile', label: 'Profile', icon: UserRound },
  { to: '/app/settings', label: 'Settings', icon: Settings },
];

/* Mobile bottom tab bar: the four most-used destinations plus "More". */
const TABS: NavEntry[] = [
  { to: '/app', label: 'Home', icon: Home, end: true },
  { to: '/app/matches', label: 'Matches', icon: Sparkles },
  { to: '/app/emails', label: 'Emails', icon: Mail },
  { to: '/app/pipeline', label: 'Pipeline', icon: KanbanSquare },
];

const CRUMBS: Record<string, string> = {
  '': 'Overview',
  matches: 'Matches',
  saved: 'Saved founders',
  startups: 'Startups',
  founders: 'Founders',
  emails: 'Email workspace',
  pipeline: 'Pipeline',
  analytics: 'Analytics',
  profile: 'Profile',
  settings: 'Settings',
};

export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <svg viewBox="0 0 32 32" className="size-6" aria-hidden>
        <rect width="32" height="32" rx="7" fill="#161615" />
        <path d="M11 22.5V9.5h6a4.2 4.2 0 0 1 0 8.4h-6" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="22.6" cy="22" r="2.1" fill="#2dd4bf" />
      </svg>
      <span className="text-[15px] font-semibold tracking-[-0.02em]">Proofr</span>
    </div>
  );
}

function useCounts() {
  const q = useQuery({ queryKey: ['analytics'], queryFn: () => api.get<AnalyticsOverview>('/analytics/overview'), staleTime: 30_000 });
  return q.data?.totals;
}

function NavItem({ it, count, onNavigate }: { it: NavEntry; count?: number; onNavigate?: () => void }) {
  return (
    <NavLink
      to={it.to}
      end={it.end}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'group relative flex h-9 items-center gap-3 rounded-[10px] px-2.5 text-[14px] transition-all duration-150',
          isActive
            ? 'bg-surface font-medium text-ink shadow-[0_1px_2px_rgb(0_0_0/0.06),0_0_0_1px_rgb(0_0_0/0.06)]'
            : 'text-ink-2 hover:bg-black/[0.04] hover:text-ink',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && <span className="absolute -left-3 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-r-full bg-accent" />}
          <it.icon className={cn('size-[17px] shrink-0 transition-colors', isActive ? 'text-accent' : 'text-faint group-hover:text-ink-2')} strokeWidth={isActive ? 2.1 : 1.8} />
          <span className="flex-1">{it.label}</span>
          {count !== undefined && count > 0 && (
            <span className={cn('min-w-5 rounded-md px-1.5 text-center font-mono text-[10.5px] leading-[18px] tabular', isActive ? 'bg-accent-soft text-accent-ink' : 'bg-black/[0.05] text-muted')}>{count}</span>
          )}
        </>
      )}
    </NavLink>
  );
}

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const nav = useNavigate();
  const t = useCounts();
  return (
    <nav className="flex-1 overflow-y-auto px-3 pb-4">
      <button
        onClick={() => {
          onNavigate?.();
          nav('/app/founders');
        }}
        className="group mb-5 flex h-9 w-full items-center gap-2 rounded-lg border border-line-strong/70 bg-surface px-2.5 text-[12.5px] text-faint shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-all hover:border-line-strong hover:text-muted"
      >
        <Search className="size-3.5" />
        <span className="flex-1 text-left">Search founders…</span>
        <kbd className="rounded border border-line bg-subtle px-1.5 font-mono text-[10px] text-muted">/</kbd>
      </button>
      <div className="space-y-5">
        {NAV.map((g) => (
          <div key={g.group}>
            <div className="mb-1.5 px-2.5 text-[12px] font-medium text-faint">{g.group}</div>
            <div className="space-y-0.5">
              {g.items.map((it) => (
                <NavItem key={it.to} it={it} count={it.count && t ? t[it.count] : undefined} onNavigate={onNavigate} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </nav>
  );
}

function UserMenu({ compact }: { compact?: boolean }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  if (!user) return null;
  return (
    <Dropdown.Root>
      <Dropdown.Trigger
        className={cn(
          'flex items-center gap-2.5 rounded-lg text-left transition-colors hover:bg-black/[0.04] focus:outline-none',
          compact ? 'p-0.5' : 'w-full px-2 py-1.5',
        )}
      >
        <Avatar name={user.name} className={cn(compact ? 'size-8 text-[11px]' : 'size-7 text-[10.5px]', 'bg-ink text-white border-ink')} />
        {!compact && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12.5px] font-medium leading-tight">{user.name}</span>
              <span className="block truncate text-[11px] leading-tight text-faint">{user.email}</span>
            </span>
            <ChevronsUpDown className="size-3.5 text-faint" />
          </>
        )}
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content align={compact ? 'end' : 'start'} side={compact ? 'bottom' : 'top'} sideOffset={6} className="z-50 min-w-[220px] rounded-xl border border-line bg-surface p-1 shadow-pop animate-fade-in">
          <div className="px-2.5 py-2">
            <div className="text-[13px] font-medium">{user.name}</div>
            <div className="truncate text-[12px] text-muted">{user.email}</div>
          </div>
          <Dropdown.Separator className="my-1 h-px bg-line" />
          {ACCOUNT.map((i) => (
            <Dropdown.Item key={i.to} onSelect={() => nav(i.to)} className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] outline-none data-[highlighted]:bg-subtle">
              <i.icon className="size-4 text-muted" /> {i.label}
            </Dropdown.Item>
          ))}
          <Dropdown.Separator className="my-1 h-px bg-line" />
          <Dropdown.Item
            onSelect={async () => {
              await logout();
              nav('/login');
            }}
            className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] text-danger outline-none data-[highlighted]:bg-danger-soft"
          >
            <LogOut className="size-4" /> Sign out
          </Dropdown.Item>
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}

/** Persistent reminder of the safety rule, styled as a status card. */
function SafeModeCard() {
  return (
    <div className="relative overflow-hidden rounded-xl bg-[#121211] p-3.5 text-white">
      <div className="pointer-events-none absolute -right-6 -top-8 size-24 rounded-full bg-[#2dd4bf]/20 blur-2xl" />
      <div className="relative flex items-center gap-2 text-[12px] font-medium">
        <span className="relative flex size-2">
          <span className="absolute inset-0 animate-ping rounded-full bg-[#2dd4bf] opacity-60" />
          <span className="relative size-2 rounded-full bg-[#2dd4bf]" />
        </span>
        Test-send mode
      </div>
      <p className="relative mt-1.5 text-[11.5px] leading-snug text-white/55">Emails only ever go to your own inbox. Founders are never contacted.</p>
      <div className="relative mt-2.5 flex items-center gap-1 text-[11px] text-white/40">
        <ShieldCheck className="size-3" /> Enforced on the server
      </div>
    </div>
  );
}

function SidebarFooter({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="space-y-3 px-3 pb-3">
      <div className="space-y-0.5">
        {ACCOUNT.map((it) => (
          <NavItem key={it.to} it={it} onNavigate={onNavigate} />
        ))}
      </div>
      <SafeModeCard />
      <div className="border-t border-line pt-2">
        <UserMenu />
      </div>
    </div>
  );
}

function Breadcrumb() {
  const loc = useLocation();
  const parts = loc.pathname.replace(/^\/app\/?/, '').split('/').filter(Boolean);
  const section = parts[0] ?? '';
  const label = CRUMBS[section] ?? section;
  return (
    <div className="flex min-w-0 items-center gap-1.5 text-[13px]">
      <span className="hidden text-faint lg:inline">Proofr</span>
      <ChevronRight className="hidden size-3.5 shrink-0 text-line-strong lg:block" />
      {parts.length > 1 ? (
        <>
          <NavLink to={`/app/${section}`} className="text-muted transition-colors hover:text-ink">
            {label}
          </NavLink>
          <ChevronRight className="size-3.5 shrink-0 text-line-strong" />
          <span className="truncate font-medium text-ink">Details</span>
        </>
      ) : (
        <span className="truncate font-medium text-ink">{label}</span>
      )}
    </div>
  );
}

/** "More" sheet on mobile: every destination as a grid, slides up like a native sheet. */
function MoreSheet({ onClose }: { onClose: () => void }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const t = useCounts();
  const all = [...NAV.flatMap((g) => g.items), ...ACCOUNT];
  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div className="absolute inset-0 bg-ink/30 backdrop-blur-[2px] animate-fade-in" onClick={onClose} />
      <div className="absolute inset-x-0 bottom-0 rounded-t-[22px] bg-surface pb-[max(16px,env(safe-area-inset-bottom))] shadow-pop animate-slide-up">
        <div className="mx-auto mt-2.5 h-1 w-9 rounded-full bg-line-strong" />
        <div className="flex items-center justify-between px-5 pb-2 pt-3">
          <div className="flex items-center gap-3">
            {user && <Avatar name={user.name} className="size-9 border-ink bg-ink text-[12px] text-white" />}
            <div>
              <div className="text-[14px] font-semibold">{user?.name}</div>
              <div className="text-[12px] text-muted">{user?.email}</div>
            </div>
          </div>
          <button onClick={onClose} className="grid size-8 place-items-center rounded-full bg-subtle text-muted" aria-label="Close">
            <X className="size-4" />
          </button>
        </div>
        <div className="grid grid-cols-4 gap-1 px-3 py-2">
          {all.map((it) => (
            <NavLink
              key={it.to}
              to={it.to}
              end={it.end}
              onClick={onClose}
              className={({ isActive }) => cn('relative flex flex-col items-center gap-1.5 rounded-2xl py-3 text-[11.5px] transition-colors active:scale-95', isActive ? 'bg-accent-soft text-accent-ink' : 'text-ink-2 active:bg-subtle')}
            >
              <span className="grid size-11 place-items-center rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgb(0_0_0/0.05)]">
                <it.icon className="size-5" strokeWidth={1.8} />
              </span>
              {it.label}
              {it.count && t && t[it.count] > 0 && <span className="absolute right-3 top-2 rounded-full bg-ink px-1.5 font-mono text-[10px] leading-4 text-white">{t[it.count]}</span>}
            </NavLink>
          ))}
        </div>
        <div className="mx-5 mt-2 rounded-xl bg-subtle px-3.5 py-2.5 text-[12px] text-muted">
          <ShieldCheck className="mr-1.5 inline size-3.5 text-accent" /> Test-send mode: founders are never emailed.
        </div>
        <button
          onClick={async () => {
            await logout();
            nav('/login');
          }}
          className="mx-5 mt-3 flex h-11 w-[calc(100%-40px)] items-center justify-center gap-2 rounded-xl border border-line text-[13.5px] font-medium text-danger active:bg-danger-soft"
        >
          <LogOut className="size-4" /> Sign out
        </button>
      </div>
    </div>
  );
}

function BottomTabs({ onMore, moreOpen }: { onMore: () => void; moreOpen: boolean }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
      <div className="grid h-[58px] grid-cols-5">
        {TABS.map((it) => (
          <NavLink key={it.to} to={it.to} end={it.end} className="group flex flex-col items-center justify-center gap-1 text-[10.5px] font-medium">
            {({ isActive }) => (
              <>
                <span className={cn('grid h-7 w-12 place-items-center rounded-full transition-all duration-200', isActive ? 'bg-ink text-white' : 'text-faint group-active:scale-90')}>
                  <it.icon className="size-[18px]" strokeWidth={isActive ? 2.1 : 1.8} />
                </span>
                <span className={isActive ? 'text-ink' : 'text-faint'}>{it.label}</span>
              </>
            )}
          </NavLink>
        ))}
        <button onClick={onMore} className="group flex flex-col items-center justify-center gap-1 text-[10.5px] font-medium">
          <span className={cn('grid h-7 w-12 place-items-center rounded-full transition-all', moreOpen ? 'bg-ink text-white' : 'text-faint group-active:scale-90')}>
            <Grid2x2 className="size-[18px]" strokeWidth={1.8} />
          </span>
          <span className={moreOpen ? 'text-ink' : 'text-faint'}>More</span>
        </button>
      </div>
    </nav>
  );
}

export function AppShell() {
  const [more, setMore] = useState(false);
  const loc = useLocation();
  const nav = useNavigate();
  useEffect(() => {
    setMore(false);
    window.scrollTo({ top: 0 });
  }, [loc.pathname]);
  // "/" jumps to founder search, like most premium tools
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) && !el.isContentEditable) {
        e.preventDefault();
        nav('/app/founders');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [nav]);

  return (
    <div className="min-h-dvh lg:pl-[248px]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col lg:flex">
        <div className="flex h-16 items-center gap-2.5 px-5">
          <Logo />
          <span className="rounded-md border border-line bg-surface px-1.5 py-px text-[10.5px] font-medium text-muted">Outreach</span>
        </div>
        <SidebarNav />
        <SidebarFooter />
      </aside>

      {more && <MoreSheet onClose={() => setMore(false)} />}

      {/* Content panel */}
      <div className="lg:py-2 lg:pr-2">
        <div className="min-h-dvh bg-surface lg:min-h-[calc(100dvh-16px)] lg:rounded-2xl lg:shadow-panel">
          <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-surface/85 px-4 pt-[env(safe-area-inset-top)] backdrop-blur-xl sm:px-6 lg:h-12 lg:rounded-t-2xl">
            <NavLink to="/app" className="lg:hidden" aria-label="Home">
              <Logo className="[&_span]:hidden" />
            </NavLink>
            <Breadcrumb />
            <div className="ml-auto flex items-center gap-2 lg:hidden">
              <button onClick={() => nav('/app/founders')} className="grid size-8 place-items-center rounded-full bg-subtle text-ink-2 active:scale-95" aria-label="Search founders">
                <Search className="size-4" />
              </button>
              <UserMenu compact />
            </div>
          </header>
          <main className="mx-auto w-full max-w-[1180px] px-4 pb-[calc(84px+env(safe-area-inset-bottom))] pt-5 sm:px-6 lg:px-10 lg:py-8">
            <Suspense fallback={<div className="grid h-64 place-items-center"><span className="size-4 animate-spin rounded-full border-2 border-line border-t-ink" /></div>}>
              <Outlet />
            </Suspense>
          </main>
        </div>
      </div>

      <BottomTabs onMore={() => setMore(true)} moreOpen={more} />
    </div>
  );
}

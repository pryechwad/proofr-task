import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { lazy, Suspense, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/context/auth';
import { AppShell } from '@/layouts/AppShell';
import { LoginPage, RegisterPage, ForgotPasswordPage, ResetPasswordPage } from '@/pages/Auth';
const OnboardingPage = lazy(() => import('@/pages/Onboarding'));
const OverviewPage = lazy(() => import('@/pages/Overview'));
const StartupsPage = lazy(() => import('@/pages/Startups'));
const StartupDetailPage = lazy(() => import('@/pages/StartupDetail'));
const FoundersPage = lazy(() => import('@/pages/Founders'));
const FounderDetailPage = lazy(() => import('@/pages/FounderDetail'));
const MatchesPage = lazy(() => import('@/pages/Matches'));
const SavedPage = lazy(() => import('@/pages/Saved'));
const EmailWorkspacePage = lazy(() => import('@/pages/EmailWorkspace'));
const PipelinePage = lazy(() => import('@/pages/Pipeline'));
const AnalyticsPage = lazy(() => import('@/pages/Analytics'));
const ProfilePage = lazy(() => import('@/pages/Profile'));
const SettingsPage = lazy(() => import('@/pages/Settings'));
import LandingPage from '@/pages/Landing';

function Splash() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <Loader2 className="size-5 animate-spin text-muted" />
    </div>
  );
}

function RequireAuth({ children, allowUnonboarded = false }: { children: ReactNode; allowUnonboarded?: boolean }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <Splash />;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />;
  if (!user.onboarded && !allowUnonboarded) return <Navigate to="/onboarding" replace />;
  return <>{children}</>;
}

function GuestOnly({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <Splash />;
  if (user) return <Navigate to={user.onboarded ? '/app' : '/onboarding'} replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Suspense fallback={<Splash />}>
    <Routes>
      <Route path="/" element={<GuestOnly><LandingPage /></GuestOnly>} />
      <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
      <Route path="/register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/onboarding" element={<RequireAuth allowUnonboarded><OnboardingPage /></RequireAuth>} />
      <Route path="/app" element={<RequireAuth><AppShell /></RequireAuth>}>
        <Route index element={<OverviewPage />} />
        <Route path="startups" element={<StartupsPage />} />
        <Route path="startups/:id" element={<StartupDetailPage />} />
        <Route path="founders" element={<FoundersPage />} />
        <Route path="founders/:id" element={<FounderDetailPage />} />
        <Route path="matches" element={<MatchesPage />} />
        <Route path="saved" element={<SavedPage />} />
        <Route path="emails" element={<EmailWorkspacePage />} />
        <Route path="emails/:id" element={<EmailWorkspacePage />} />
        <Route path="pipeline" element={<PipelinePage />} />
        <Route path="analytics" element={<AnalyticsPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  );
}

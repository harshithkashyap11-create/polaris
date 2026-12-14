import { lazy, Suspense } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router';
import { useSession, SessionProvider } from './session';
import { AppShell } from './AppShell';
import { WelcomePage } from '../features/welcome/WelcomePage';
import { LoginPage } from '../features/welcome/LoginPage';
import { WorkspacePage } from '../features/command/WorkspacePage';
import { CommandPage } from '../features/command/CommandPage';
import { LookupPage } from '../features/cargo/LookupPage';
import { LookupDetailPage } from '../features/cargo/LookupDetailPage';
import { EmptyState } from '../shared/ui';
import { canViewCommand } from '../domain/models';
import { PolarScene } from '../shared/PolarScene';
import { WorkspaceErrorBoundary } from '../shared/WorkspaceErrorBoundary';
import { DataState } from '../shared/operational-ui';
import { ModuleFoundationPage } from '../features/command/ModuleFoundationPage';

const ExpeditionsPage = lazy(() => import('../features/expeditions/ExpeditionsPage').then(module => ({ default: module.ExpeditionsPage })));
const PolarSyncPage = lazy(() => import('../features/sync/PolarSyncPage').then(module => ({ default: module.PolarSyncPage })));
const ExpeditionDetailPage = lazy(() => import('../features/expeditions/ExpeditionDetailPage').then(module => ({ default: module.ExpeditionDetailPage })));
const ExpeditionFormPage = lazy(() => import('../features/expeditions/ExpeditionFormPage').then(module => ({ default: module.ExpeditionFormPage })));
const PeopleOverview = lazy(() => import('../features/personnel/PeopleOverview').then(module => ({ default: module.PeopleOverview })));
const PersonnelPage = lazy(() => import('../features/personnel/PersonnelPage').then(module => ({ default: module.PersonnelPage })));
const TeamsPage = lazy(() => import('../features/personnel/TeamsPage').then(module => ({ default: module.TeamsPage })));
const CheckInsPage = lazy(() => import('../features/personnel/CheckInsPage').then(module => ({ default: module.CheckInsPage })));
const PersonDetailPage = lazy(() => import('../features/personnel/PersonnelDetail').then(module => ({ default: module.PersonDetailPage })));
const PersonnelActivity = lazy(() => import('../features/personnel/PersonnelActivity').then(module => ({ default: module.PersonnelActivity })));
function PeopleRoute({ children }: { children: React.ReactNode }) { return <WorkspaceErrorBoundary><Suspense fallback={<DataState state="loading" title="Loading personnel workspace" description="Loading operational personnel and check-in records." />}>{children}</Suspense></WorkspaceErrorBoundary>; }
const ResourcesPage = lazy(() => import('../features/resources/ResourcesPage').then(module => ({ default: module.ResourcesPage })));
const MissionOperationsPage = lazy(() => import('../features/missions/MissionOperationsPage').then(module => ({ default: module.MissionOperationsPage })));
function MissionRoute() { return <WorkspaceErrorBoundary><Suspense fallback={<DataState state="loading" title="Loading mission workspace" description="Loading operations and prerequisite evidence." />}><MissionOperationsPage /></Suspense></WorkspaceErrorBoundary>; }
const IncidentsPage = lazy(() => import('../features/incidents/IncidentsPage').then(module => ({ default: module.IncidentsPage })));
const IncidentDetailPage = lazy(() => import('../features/incidents/IncidentsPage').then(module => ({ default: module.IncidentDetailPage })));
const IncidentReportPage = lazy(() => import('../features/incidents/IncidentsPage').then(module => ({ default: module.IncidentReportPage })));
const AlertsPage = lazy(() => import('../features/incidents/AlertsPage').then(module => ({ default: module.AlertsPage })));
function ExpeditionRoute({ children }: { children: React.ReactNode }) { return <WorkspaceErrorBoundary><Suspense fallback={<DataState state="loading" title="Loading expeditions workspace" description="Loading the expedition interface. Operational assessments are not yet available." />}>{children}</Suspense></WorkspaceErrorBoundary>; }
function SyncRoute({ children }: { children: React.ReactNode }) { return <WorkspaceErrorBoundary><Suspense fallback={<DataState state="loading" title="Loading PolarSync workspace" description="Loading the synchronization interface." />}>{children}</Suspense></WorkspaceErrorBoundary>; }
function ResourceRoute({ children }: { children: React.ReactNode }) { return <WorkspaceErrorBoundary><Suspense fallback={<DataState state="loading" title="Loading resources workspace" description="Loading inventory and asset records." />}>{children}</Suspense></WorkspaceErrorBoundary>; }
function IncidentRoute({ children }: { children: React.ReactNode }) { return <WorkspaceErrorBoundary><Suspense fallback={<DataState state="loading" title="Loading incident workspace" description="Loading fictional incident records." />}>{children}</Suspense></WorkspaceErrorBoundary>; }

function RequireSession({ children }: { children: React.ReactNode }) {
  const { session } = useSession();
  return session ? children : <Navigate to="/login" replace />;
}

function RequireCommand({ children }: { children: React.ReactNode }) {
  const { session } = useSession();
  return session && canViewCommand(session.role) ? children : <Navigate to="/forbidden" replace />;
}

function ForbiddenPage() {
  const { session } = useSession();
  return (
    <div className="utility-page">
      <EmptyState
        title="This view is outside your demo role"
        description="Choose another workspace action, or exit the demo and enter as a commander or admin."
      />
      <Link to={session ? '/app' : '/login'}>Return to {session ? 'workspace' : 'demo entry'}</Link>
    </div>
  );
}

function NotFoundPage() {
  return (
    <div className="utility-page">
      <EmptyState title="We could not find that page" description="Check the link or return to the Polaris welcome page." />
      <Link to="/">Return to welcome</Link>
    </div>
  );
}

export function App() {
  return (
    <SessionProvider>
      <BrowserRouter>
        <PolarScene />
        <Routes>
          <Route path="/" element={<WelcomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forbidden" element={<ForbiddenPage />} />
          <Route path="/app" element={<RequireSession><AppShell /></RequireSession>}>
            <Route index element={<WorkspacePage />} />
            <Route path="command" element={<RequireCommand><CommandPage /></RequireCommand>} />
            <Route path="lookup" element={<LookupPage />} />
            <Route path="lookup/:identifier" element={<LookupDetailPage />} />
            <Route path="people" element={<PeopleRoute><PeopleOverview /></PeopleRoute>} />
            <Route path="people/personnel" element={<PeopleRoute><PersonnelPage /></PeopleRoute>} />
            <Route path="people/personnel/:personId" element={<PeopleRoute><PersonDetailPage /></PeopleRoute>} />
            <Route path="people/teams" element={<PeopleRoute><TeamsPage /></PeopleRoute>} />
            <Route path="people/assignments" element={<PeopleRoute><PersonnelPage /></PeopleRoute>} />
            <Route path="people/activity" element={<PeopleRoute><PersonnelActivity /></PeopleRoute>} />
            <Route path="people/check-ins" element={<PeopleRoute><CheckInsPage /></PeopleRoute>} />
            <Route path="people/check-ins/:view" element={<PeopleRoute><CheckInsPage /></PeopleRoute>} />
            <Route path="people/incidents" element={<IncidentRoute><IncidentsPage /></IncidentRoute>} />
            <Route path="people/incidents/new" element={<IncidentRoute><IncidentReportPage /></IncidentRoute>} />
            <Route path="people/incidents/:incidentId" element={<IncidentRoute><IncidentDetailPage /></IncidentRoute>} />
            <Route path="expeditions" element={<ExpeditionRoute><ExpeditionsPage /></ExpeditionRoute>} />
            <Route path="expeditions/new" element={<ExpeditionRoute><ExpeditionFormPage /></ExpeditionRoute>} />
            <Route path="expeditions/:expeditionId/edit" element={<ExpeditionRoute><ExpeditionFormPage /></ExpeditionRoute>} />
            <Route path="expeditions/:expeditionId" element={<ExpeditionRoute><ExpeditionDetailPage /></ExpeditionRoute>} />
            <Route path="expeditions/:expeditionId/:section" element={<ExpeditionRoute><ExpeditionDetailPage /></ExpeditionRoute>} />
            <Route path="resources" element={<ResourceRoute><ResourcesPage /></ResourceRoute>} />
            <Route path="operations" element={<MissionRoute />} />
            <Route path="operations/:operationId" element={<MissionRoute />} />
            <Route path="alerts" element={<IncidentRoute><AlertsPage /></IncidentRoute>} />
            <Route path="module/:moduleId" element={<ModuleFoundationPage />} />
            <Route path="sync" element={<SyncRoute><PolarSyncPage /></SyncRoute>} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </SessionProvider>
  );
}

import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { AuthGuard } from '@fatnet/auth';
import { AppShell } from './components/layout/AppShell';
import { GlobalModelProvider } from './contexts/GlobalModelContext';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { ChatPage } from './pages/ChatPage';
import { UserCenterPage } from './pages/UserCenterPage';
import { ResumePage } from './features/resume/pages/ResumePage';
import { ResumeDetailPage } from './features/resume/pages/ResumeDetailPage';
import { ResumeEditPage } from './features/resume/pages/ResumeEditPage';
import { ResumePreviewPage } from './features/resume/pages/ResumePreviewPage';
import { ResumeTemplatePage } from './features/resume-template/pages/ResumeTemplatePage';
import { InterviewSetupPage } from './features/interview/pages/InterviewSetupPage';
import { InterviewRoomPage } from './features/interview/pages/InterviewRoomPage';
import { InterviewReportPage } from './features/interview/pages/InterviewReportPage';
import { InterviewDashboardPage } from './features/interview/pages/InterviewDashboardPage';
import { InterviewAdminPage } from './features/interview/pages/InterviewAdminPage';
import { InterviewHistoryPage } from './features/interview/pages/InterviewHistoryPage';
import { DirectionAdminPage } from './features/interview/admin/pages/DirectionAdminPage';
import { CategoryAdminPage } from './features/interview/admin/pages/CategoryAdminPage';
import { PromptAdminPage } from './features/interview/admin/pages/PromptAdminPage';
import { FollowupAdminPage } from './features/interview/admin/pages/FollowupAdminPage';
import { ToneAdminPage } from './features/interview/admin/pages/ToneAdminPage';
import { PhaseAdminPage } from './features/interview/admin/pages/PhaseAdminPage';
import { ModelAdminPage } from './features/interview/admin/pages/ModelAdminPage';
import { AnalyticsAdminPage } from './features/interview/admin/pages/AnalyticsAdminPage';
import { SystemAdminPage } from './features/interview/admin/pages/SystemAdminPage';
import { ModeAdminPage } from './features/interview/admin/pages/ModeAdminPage';
import { SystemPromptAdminPage } from './features/interview/admin/pages/SystemPromptAdminPage';

const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <AppShell>
        <HomePage />
      </AppShell>
    ),
  },
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/chat/:conversationId?',
    element: (
      <AuthGuard>
        <AppShell>
          <ChatPage />
        </AppShell>
      </AuthGuard>
    ),
  },
  {
    path: '/user/center',
    element: (
      <AuthGuard>
        <AppShell>
          <UserCenterPage />
        </AppShell>
      </AuthGuard>
    ),
  },
  {
    path: '/interview/resume',
    element: (
      <AuthGuard>
        <AppShell>
          <ResumePage />
        </AppShell>
      </AuthGuard>
    ),
  },
  {
    path: '/interview/resume/:id',
    element: (
      <AuthGuard>
        <AppShell>
          <ResumeDetailPage />
        </AppShell>
      </AuthGuard>
    ),
  },
  {
    path: '/interview/resume/:id/edit',
    element: (
      <AuthGuard>
        <AppShell>
          <ResumeEditPage />
        </AppShell>
      </AuthGuard>
    ),
  },
  {
    path: '/interview/resume/:id/preview',
    element: (
      <AuthGuard>
        <AppShell>
          <ResumePreviewPage />
        </AppShell>
      </AuthGuard>
    ),
  },
  {
    path: '/interview/admin/templates',
    element: (
      <AuthGuard>
        <AppShell>
          <ResumeTemplatePage />
        </AppShell>
      </AuthGuard>
    ),
  },
  {
    path: '/interview/setup',
    element: (
      <AuthGuard>
        <AppShell>
          <InterviewSetupPage />
        </AppShell>
      </AuthGuard>
    ),
  },
  {
    path: '/interview/room/:sessionId',
    element: (
      <AuthGuard>
        <AppShell>
          <InterviewRoomPage />
        </AppShell>
      </AuthGuard>
    ),
  },
  {
    path: '/interview/report/:sessionId',
    element: (
      <AuthGuard>
        <AppShell>
          <InterviewReportPage />
        </AppShell>
      </AuthGuard>
    ),
  },
  {
    path: '/interview',
    element: (
      <AuthGuard>
        <AppShell>
          <InterviewDashboardPage />
        </AppShell>
      </AuthGuard>
    ),
  },
  {
    path: '/interview/admin',
    element: (
      <AuthGuard>
        <AppShell>
          <InterviewAdminPage />
        </AppShell>
      </AuthGuard>
    ),
    children: [
      { index: true, element: <DirectionAdminPage /> },
      { path: 'directions', element: <DirectionAdminPage /> },
      { path: 'categories', element: <CategoryAdminPage /> },
      { path: 'prompts', element: <PromptAdminPage /> },
      { path: 'followup', element: <FollowupAdminPage /> },
      { path: 'tone', element: <ToneAdminPage /> },
      { path: 'phase', element: <PhaseAdminPage /> },
      { path: 'model', element: <ModelAdminPage /> },
      { path: 'analytics', element: <AnalyticsAdminPage /> },
      { path: 'system', element: <SystemAdminPage /> },
      { path: 'modes', element: <ModeAdminPage /> },
      { path: 'system-prompts', element: <SystemPromptAdminPage /> },
    ],
  },
  {
    path: '/interview/history',
    element: (
      <AuthGuard>
        <AppShell>
          <InterviewHistoryPage />
        </AppShell>
      </AuthGuard>
    ),
  },
]);

export function App() {
  return (
    <GlobalModelProvider>
      <RouterProvider router={router} />
    </GlobalModelProvider>
  );
}

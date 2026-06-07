import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider, createBrowserRouter, Navigate } from 'react-router-dom';
import { setLoginUrl } from '@fatnet/http-client';
import { APP_URLS } from '@fatnet/shared-schemas';
import { App } from './App';
import { DashboardPage } from './pages/DashboardPage';
import { UsersPage } from './pages/UsersPage';
import { AppsPage } from './pages/AppsPage';
import { AppDetailPage } from './pages/AppDetailPage';
import { SystemPage } from './pages/SystemPage';
import { PromptsPage } from './pages/PromptsPage';
import { PromptRegistryPage } from './pages/PromptRegistryPage';
import { ChatManagementPage } from './pages/ChatManagementPage';
import { NotFound } from './components/NotFound';
import './app.css';

setLoginUrl(APP_URLS.webLogin);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

const router = createBrowserRouter(
  [
    {
      element: <App />,
      children: [
        { index: true, element: <DashboardPage /> },
        { path: 'users', element: <UsersPage /> },
        { path: 'apps', element: <AppsPage /> },
        { path: 'apps/:id', element: <AppDetailPage /> },
        { path: 'system', element: <SystemPage /> },
        { path: 'models', element: <Navigate to="/system?tab=models" replace /> },
        { path: 'prompts', element: <PromptsPage /> },
        { path: 'prompt-registry', element: <PromptRegistryPage /> },
        { path: 'chat-management', element: <ChatManagementPage /> },
        { path: '*', element: <NotFound /> },
      ],
    },
  ],
  { basename: '/admin' },
);

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('Root element not found');
createRoot(rootEl).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);

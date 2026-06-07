import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { AuthGuard } from '@fatnet/auth';
import { AppShell } from './components/layout/AppShell';
import { GlobalModelProvider } from './contexts/GlobalModelContext';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { ChatPage } from './pages/ChatPage';
import { UserCenterPage } from './pages/UserCenterPage';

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
]);

export function App() {
  return (
    <GlobalModelProvider>
      <RouterProvider router={router} />
    </GlobalModelProvider>
  );
}

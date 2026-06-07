import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { AuthGuard } from '@fatnet/auth';
import { AppShell } from '@fatnet/ui';
import { APP_URLS } from '@fatnet/shared-schemas';
import { AdminSidebar } from './components/AdminSidebar';
import { AdminHeader } from './components/AdminHeader';

export function App() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <AuthGuard loginUrl={APP_URLS.webLogin} requireAdmin>
      <AppShell
        sidebar={
          <AdminSidebar
            collapsed={sidebarCollapsed}
            onToggle={() => setSidebarCollapsed((v) => !v)}
          />
        }
        header={<AdminHeader />}
        sidebarCollapsed={sidebarCollapsed}
      >
        <div className="p-6">
          <Outlet />
        </div>
      </AppShell>
    </AuthGuard>
  );
}

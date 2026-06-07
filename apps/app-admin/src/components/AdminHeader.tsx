import { useLocation } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { ThemeToggle } from '@fatnet/ui';

const routeLabels: Record<string, string> = {
  '': '概览',
  'users': '用户管理',
  'apps': '应用管理',
  'system': '系统管理',
  'prompt-registry': '提示词管理',
};

export function AdminHeader() {
  const location = useLocation();
  const segments = location.pathname.split('/').filter(Boolean);
  const currentLabel = routeLabels[segments[0] ?? ''] ?? '管理后台';

  const handleLogout = () => {
    document.cookie = 'access_token=; Max-Age=0; path=/';
    document.cookie = 'refresh_token=; Max-Age=0; path=/';
    window.location.href = '/login';
  };

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border px-6">
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">管理后台</span>
        <span className="text-muted-foreground">/</span>
        <span className="text-sm font-medium text-foreground">{currentLabel}</span>
      </div>

      <div className="flex items-center gap-2">
        <ThemeToggle />
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm text-muted-foreground hover:bg-accent hover:text-destructive transition-colors"
        >
          <LogOut className="h-4 w-4" />
          退出登录
        </button>
      </div>
    </header>
  );
}

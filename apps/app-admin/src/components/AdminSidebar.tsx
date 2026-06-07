import { NavLink } from 'react-router-dom';
import { clsx } from 'clsx';
import {
  LayoutDashboard,
  Users,
  AppWindow,
  Settings,
  FileText,
  MessageSquare,
} from 'lucide-react';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: '概览' },
  { to: '/users', icon: Users, label: '用户管理' },
  { to: '/apps', icon: AppWindow, label: '应用管理' },
  { to: '/prompt-registry', icon: FileText, label: '提示词管理' },
  { to: '/chat-management', icon: MessageSquare, label: '聊天管理' },
  { to: '/system', icon: Settings, label: '系统管理' },
];

interface AdminSidebarProps {
  collapsed?: boolean;
  onToggle?: () => void;
}

export function AdminSidebar({ collapsed = false, onToggle }: AdminSidebarProps) {
  return (
    <aside
      className={clsx(
        'flex flex-col border-r border-border bg-background/80 backdrop-blur-xl transition-all duration-200',
        collapsed ? 'w-16' : 'w-56',
      )}
    >
      <div className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/20">
          <span className="text-sm font-bold text-primary-foreground">F</span>
        </div>
        {!collapsed && (
          <span className="text-sm font-semibold text-foreground">FatNet</span>
        )}
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              clsx(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors duration-150',
                isActive
                  ? 'bg-primary/10 text-primary border-l-[3px] border-primary font-medium'
                  : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground border-l-[3px] border-transparent',
              )
            }
          >
            <item.icon className="h-5 w-5 shrink-0" />
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      {onToggle && (
        <button
          onClick={onToggle}
          className="border-t border-border p-3 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          {collapsed ? '▶' : '◀'} {!collapsed && <span>收起</span>}
        </button>
      )}
    </aside>
  );
}

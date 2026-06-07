import type { ReactNode } from 'react';
import { Menu } from 'lucide-react';
import { cn } from './lib/utils';
import { Button } from './components/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './components/tooltip';

export interface AppShellProps {
  header?: ReactNode;
  sidebar?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  sidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
  className?: string;
}

export function AppShell({
  header,
  sidebar,
  children,
  footer,
  sidebarCollapsed = false,
  onToggleSidebar,
  className,
}: AppShellProps) {
  return (
    <div className={cn('flex h-screen flex-col bg-background', className)}>
      {header && (
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          {sidebar && (
            <TooltipProvider delayDuration={300}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={onToggleSidebar}
                    aria-label="Toggle sidebar"
                  >
                    <Menu className="h-5 w-5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>切换侧边栏</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          {header}
        </header>
      )}

      <div className="flex flex-1 overflow-hidden">
        {sidebar && !sidebarCollapsed && (
          <aside className="w-64 shrink-0 border-r overflow-y-auto">{sidebar}</aside>
        )}

        <main className="flex-1 overflow-hidden">{children}</main>
      </div>

      {footer && <footer className="shrink-0 border-t px-4 py-2">{footer}</footer>}
    </div>
  );
}

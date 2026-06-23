import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@fatnet/auth';
import {
  Button,
  Avatar,
  AvatarImage,
  AvatarFallback,
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
} from '@fatnet/ui';
import { cn } from '@fatnet/ui';
import { useHomepage } from '../../features/homepage/hooks/useHomepage';
import { ThemeToggle } from '../ThemeToggle';
import { HeaderModelSelector } from './HeaderModelSelector';
import { User, Sparkles } from 'lucide-react';
import type { ReactNode } from 'react';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const { user, isLoggedIn, logout } = useAuth();
  const { data: homepage } = useHomepage();
  const location = useLocation();
  const isHome = location.pathname === '/';

  const [headerVisible, setHeaderVisible] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [appMenuOpen, setAppMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const siteName = homepage?.branding?.siteName || 'FatNet';
  const apps = homepage?.apps ?? [];

  useEffect(() => {
    const timer = setTimeout(() => setHeaderVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isTransparent = isHome && !scrolled;
  const isMenuOpen = appMenuOpen || userMenuOpen;

  // Transparent: hero-over header with light text
  // Scrolled/menu-open: glass-strong with theme-aware text
  const isTransparentMode = isTransparent && !isMenuOpen;

  return (
    <div className="h-screen overflow-hidden bg-surface-root flex flex-col">
      {/* ── Fixed Header ── */}
      <header
        className={cn(
          'fixed top-0 left-0 right-0 z-50 h-14 transition-all duration-300',
          headerVisible ? 'opacity-100' : 'opacity-0',
          isTransparentMode
            ? 'bg-transparent text-[var(--color-text-inverse)]'
            : 'glass-strong text-foreground',
        )}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between px-4 md:px-6 h-full">
          <Link
            to="/"
            className="flex items-center gap-2 text-xl font-bold font-heading text-inherit"
          >
            <Sparkles className="h-5 w-5" />
            {siteName}
          </Link>

          <nav className="flex items-center gap-1">
            {/* ── App DropdownMenu ── */}
            <DropdownMenu onOpenChange={setAppMenuOpen}>
              <DropdownMenuTrigger asChild>
                <button
                  className={cn(
                    'px-3 py-1.5 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer text-inherit',
                    isTransparentMode ? 'hover:bg-white/10' : 'hover:bg-accent',
                    appMenuOpen && (isTransparentMode ? 'bg-white/10' : 'bg-accent'),
                  )}
                >
                  应用
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="center"
                className="w-[360px] max-w-[520px] p-5 rounded-3xl glass-strong"
              >
                <DropdownMenuLabel className="text-xs font-semibold tracking-wider uppercase mb-4 px-2 text-muted-foreground">
                  全部应用
                </DropdownMenuLabel>
                {apps.length === 0 ? (
                  <p className="text-sm py-8 text-center text-muted-foreground">暂无应用</p>
                ) : (
                  apps.map((app) => (
                    <DropdownMenuItem key={app.id} className="rounded-2xl p-0">
                      <a
                        href={app.route}
                        className="flex items-center gap-4 px-3 py-3 w-full rounded-2xl transition-all duration-200 text-foreground hover:bg-accent"
                      >
                        <div className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 bg-accent">
                          {app.iconUrl ? (
                            <img src={app.iconUrl} alt={app.name} className="w-6 h-6 rounded-lg" />
                          ) : (
                            <span className="text-sm font-bold text-muted-foreground">
                              {app.name.charAt(0)}
                            </span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-left">{app.name}</p>
                          <p className="text-xs truncate text-left text-muted-foreground">
                            {app.description || '探索更多'}
                          </p>
                        </div>
                      </a>
                    </DropdownMenuItem>
                  ))
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* ── Model Selector ── */}
            <HeaderModelSelector />

            {/* ── User Area ── */}
            {isLoggedIn && user ? (
              <DropdownMenu onOpenChange={setUserMenuOpen}>
                <DropdownMenuTrigger asChild>
                  <button
                    className={cn(
                      'flex items-center gap-2 h-9 px-2 rounded-xl transition-all duration-200 cursor-pointer text-inherit',
                      isTransparentMode ? 'hover:bg-white/10' : 'hover:bg-accent',
                      userMenuOpen && (isTransparentMode ? 'bg-white/10' : 'bg-accent'),
                    )}
                  >
                    <Avatar className="h-7 w-7">
                      {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt={user.name} />}
                      <AvatarFallback
                        className={cn(
                          'text-xs text-inherit',
                          isTransparentMode ? 'bg-white/20' : 'bg-accent',
                        )}
                      >
                        {user.name?.[0] || <User className="h-3.5 w-3.5" />}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm font-medium hidden sm:inline">{user.name}</span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-[220px] rounded-3xl glass-strong">
                  {/* User Info Header */}
                  <div className="px-4 py-3 border-b border-border">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt={user.name} />}
                        <AvatarFallback className="text-sm bg-accent text-foreground">
                          {user.name?.[0] || <User className="h-4 w-4" />}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-semibold text-foreground">{user.name}</p>
                        <p className="text-xs text-muted-foreground">{user.email}</p>
                      </div>
                    </div>
                  </div>
                  <DropdownMenuItem className="rounded-none">
                    <Link to="/user/center" className="w-full text-sm text-foreground">
                      个人中心
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="rounded-none" onSelect={() => logout()}>
                    <span className="w-full text-sm text-muted-foreground">退出登录</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button variant="ghost" size="sm" asChild className="text-inherit">
                <Link to="/login">登录</Link>
              </Button>
            )}

            <div>
              <ThemeToggle />
            </div>
          </nav>
        </div>
      </header>

      {/* ── Blur Backdrop (below header only) ── */}
      {isMenuOpen && (
        <div
          className="fixed left-0 right-0 z-40 bottom-0 bg-black/15 backdrop-blur-[24px]"
          style={{ top: '56px' }}
          onClick={() => {
            setAppMenuOpen(false);
            setUserMenuOpen(false);
          }}
        />
      )}

      {/* ── Main Content ── */}
      <main
        className={
          isHome
            ? 'min-h-0 flex-1 overflow-y-auto'
            : 'min-h-0 flex-1 overflow-y-auto pt-14 bg-[#F8F9FE]'
        }
      >
        {children}
      </main>
    </div>
  );
}

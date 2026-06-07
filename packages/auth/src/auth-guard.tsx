import { useAuth } from './use-auth';
import type { ReactNode } from 'react';

interface AuthGuardProps {
  children: ReactNode;
  loginUrl?: string;
  requireAdmin?: boolean;
  adminFallback?: ReactNode;
}

export function AuthGuard({
  children,
  loginUrl = '/login',
  requireAdmin = false,
  adminFallback,
}: AuthGuardProps) {
  const { isLoggedIn, isLoading, isAdmin } = useAuth();

  if (isLoading) {
    return null;
  }

  if (!isLoggedIn) {
    if (typeof window !== 'undefined') {
      window.location.href = loginUrl;
    }
    return null;
  }

  if (requireAdmin && !isAdmin) {
    return <>{adminFallback ?? <AdminDenied />}</>;
  }

  return <>{children}</>;
}

function AdminDenied() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <div className="text-6xl">🔒</div>
      <h2 className="text-xl font-semibold">需要管理员权限</h2>
      <p className="text-muted-foreground text-sm">请联系管理员为你提升权限</p>
    </div>
  );
}

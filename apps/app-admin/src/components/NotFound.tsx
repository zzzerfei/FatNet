import { Link } from 'react-router-dom';

export function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="text-6xl font-bold text-muted-foreground/30">404</div>
      <h3 className="mt-4 text-lg font-semibold text-foreground">页面不存在</h3>
      <p className="mt-2 text-sm text-muted-foreground">您访问的页面可能已被移除或不存在</p>
      <Link
        to="/"
        className="mt-6 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
      >
        返回概览
      </Link>
    </div>
  );
}
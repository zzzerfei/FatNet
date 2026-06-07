import { Link } from 'react-router-dom';
import type { AppItem } from '../api/appsApi';

interface AppListProps {
  items: AppItem[];
  onEdit: (app: AppItem) => void;
  onDelete: (app: AppItem) => void;
  deletePending?: string | null;
}

export function AppList({ items, onEdit, onDelete, deletePending }: AppListProps) {
  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border py-12 text-center text-muted-foreground">
        暂无应用，点击上方按钮创建
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((app) => (
        <div
          key={app.id}
          className="group rounded-xl border border-border bg-accent/20 p-5 transition-all hover:border-primary/30 hover:bg-accent/30"
        >
          <Link to={`/apps/${app.id}`} className="block">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-sm font-bold text-primary">
                {app.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-foreground truncate">{app.name}</div>
                <div className="text-xs text-muted-foreground">/{app.route}</div>
              </div>
              <span
                className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-xs ${
                  app.isActive
                    ? 'bg-success/10 text-success'
                    : 'bg-muted-foreground/20 text-muted-foreground'
                }`}
              >
                {app.isActive ? '启用' : '停用'}
              </span>
            </div>
            {app.description && (
              <p className="mt-3 text-xs text-muted-foreground line-clamp-2">{app.description}</p>
            )}
          </Link>
          <div className="mt-3 flex gap-2 border-t border-border pt-3">
            <button
              onClick={(e) => {
                e.preventDefault();
                onEdit(app);
              }}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              编辑
            </button>
            <button
              onClick={(e) => {
                e.preventDefault();
                onDelete(app);
              }}
              disabled={deletePending === app.id}
              className="text-xs text-destructive/70 hover:text-destructive transition-colors"
            >
              删除
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

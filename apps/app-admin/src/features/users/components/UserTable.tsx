import type { UserItem } from '../api/usersApi';

interface UserTableProps {
  items: UserItem[];
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onRoleChange: (userId: string, role: string) => void;
  onStatusToggle: (userId: string, status: string) => void;
  rolePending?: { id: string; role: string } | null;
  statusPending?: { id: string; status: string } | null;
}

const PAGE_RANGE = 3;

export function UserTable({
  items,
  total,
  page,
  pageSize,
  onPageChange,
  onRoleChange,
  onStatusToggle,
  rolePending,
  statusPending,
}: UserTableProps) {
  const totalPages = Math.ceil(total / pageSize);

  const pages: number[] = [];
  const start = Math.max(1, page - PAGE_RANGE);
  const end = Math.min(totalPages, page + PAGE_RANGE);
  for (let i = start; i <= end; i++) pages.push(i);

  return (
    <div>
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-accent/20">
            <tr>
              <th className="px-4 py-3 font-medium text-muted-foreground">用户</th>
              <th className="px-4 py-3 font-medium text-muted-foreground">邮箱</th>
              <th className="px-4 py-3 font-medium text-muted-foreground">角色</th>
              <th className="px-4 py-3 font-medium text-muted-foreground">状态</th>
              <th className="px-4 py-3 font-medium text-muted-foreground">注册时间</th>
              <th className="px-4 py-3 font-medium text-muted-foreground">操作</th>
            </tr>
          </thead>
          <tbody>
            {items.map((user) => (
              <tr
                key={user.id}
                className="border-b border-border transition-colors hover:bg-accent/20"
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <img
                      src={user.avatarUrl}
                      alt={user.name}
                      className="h-8 w-8 rounded-full"
                    />
                    <span className="font-medium text-foreground">{user.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{user.email}</td>
                <td className="px-4 py-3">
                  <select
                    value={user.role}
                    disabled={rolePending?.id === user.id}
                    onChange={(e) => onRoleChange(user.id, e.target.value)}
                    className="rounded-md border border-border bg-accent px-2 py-1 text-xs text-foreground focus:border-primary focus:outline-none"
                  >
                    <option value="user">普通用户</option>
                    <option value="admin">管理员</option>
                  </select>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs ${
                      user.status === 'active'
                        ? 'bg-success/10 text-success'
                        : 'bg-destructive/10 text-destructive'
                    }`}
                  >
                    {user.status === 'active' ? '正常' : '已禁用'}
                  </span>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {new Date(user.createdAt).toLocaleDateString('zh-CN')}
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() =>
                      onStatusToggle(
                        user.id,
                        user.status === 'active' ? 'disabled' : 'active',
                      )
                    }
                    disabled={statusPending?.id === user.id}
                    className={`text-xs transition-colors ${
                      user.status === 'active'
                        ? 'text-destructive hover:text-destructive/80'
                        : 'text-success hover:text-success/80'
                    }`}
                  >
                    {user.status === 'active' ? '禁用' : '启用'}
                  </button>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                  暂无用户数据
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-1">
          <button
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            className="rounded-md px-3 py-1.5 text-sm text-muted-foreground hover:bg-accent disabled:opacity-30"
          >
            上一页
          </button>
          {pages.map((p) => (
            <button
              key={p}
              onClick={() => onPageChange(p)}
              className={`rounded-md px-3 py-1.5 text-sm ${
                p === page
                  ? 'bg-primary/10 text-primary font-medium'
                  : 'text-muted-foreground hover:bg-accent'
              }`}
            >
              {p}
            </button>
          ))}
          <button
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            className="rounded-md px-3 py-1.5 text-sm text-muted-foreground hover:bg-accent disabled:opacity-30"
          >
            下一页
          </button>
          <span className="ml-3 text-xs text-muted-foreground">
            共 {total} 条
          </span>
        </div>
      )}
    </div>
  );
}
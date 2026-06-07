import { useState, useCallback } from 'react';
import { LoadingSkeleton, ErrorState, EmptyState } from '@fatnet/ui';
import { useUserList, useUpdateUserRole, useUpdateUserStatus } from '../features/users/hooks/useUsers';
import { UserTable } from '../features/users/components/UserTable';

export function UsersPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const pageSize = 20;

  const { data, isLoading, isError, error, refetch } = useUserList({ page, pageSize, search: search || undefined });
  const roleMutation = useUpdateUserRole();
  const statusMutation = useUpdateUserStatus();

  const handleSearch = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, []);

  const handleRoleChange = async (userId: string, role: string) => {
    await roleMutation.mutateAsync({ id: userId, role });
  };

  const handleStatusToggle = async (userId: string, status: string) => {
    await statusMutation.mutateAsync({ id: userId, status });
  };

  return (
    <>
      <h1 className="text-xl font-semibold text-foreground">用户管理</h1>
      <p className="mt-1 text-sm text-muted-foreground">管理平台用户角色和账号状态</p>

      <div className="mt-6">
        <div className="mb-4">
          <input
            type="text"
            placeholder="搜索用户邮箱或名称..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full max-w-xs rounded-lg border border-border bg-accent/30 px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
          />
        </div>

        {isLoading && <LoadingSkeleton lines={8} />}

        {isError && (
          <ErrorState
            title="加载失败"
            description={(error as Error)?.message ?? '加载用户列表失败'}
            onRetry={() => refetch()}
          />
        )}

        {data && data.items.length === 0 && (
          <EmptyState title="暂无用户" description="尚无注册用户" />
        )}

        {data && data.items.length > 0 && (
          <UserTable
            items={data.items}
            total={data.total}
            page={data.page}
            pageSize={data.pageSize}
            onPageChange={setPage}
            onRoleChange={handleRoleChange}
            onStatusToggle={handleStatusToggle}
            rolePending={
              roleMutation.isPending && roleMutation.variables
                ? { id: roleMutation.variables.id, role: roleMutation.variables.role }
                : null
            }
            statusPending={
              statusMutation.isPending && statusMutation.variables
                ? { id: statusMutation.variables.id, status: statusMutation.variables.status }
                : null
            }
          />
        )}
      </div>
    </>
  );
}
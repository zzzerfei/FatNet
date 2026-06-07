import { LoadingSkeleton, ErrorState, EmptyState } from '@fatnet/ui';
import { useStats } from '../features/dashboard/hooks/useStats';
import { StatCard } from '../features/dashboard/components/StatCard';

export function DashboardPage() {
  const { data, isLoading, isError, error, refetch } = useStats();

  return (
    <>
      <h1 className="text-xl font-semibold text-foreground">概览</h1>
      <p className="mt-1 text-sm text-muted-foreground">系统运行状态与关键指标</p>

      <div className="mt-6">
        {isLoading && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-xl border border-border bg-accent/30 p-5">
                <LoadingSkeleton lines={2} />
              </div>
            ))}
          </div>
        )}

        {isError && (
          <ErrorState
            title="加载失败"
            description={(error as Error)?.message ?? '加载统计数据失败'}
            onRetry={() => refetch()}
          />
        )}

        {data && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="总用户数" value={data.userCount.toLocaleString()} />
            <StatCard
              label="今日会话"
              value={data.todayConversations}
              trend={{ direction: 'up', value: '今日' }}
            />
            <StatCard label="系统模型" value={data.modelCount} />
            <StatCard
              label="AI 服务"
              value={data.aiServiceHealthy ? '正常' : '异常'}
              variant={data.aiServiceHealthy ? 'health' : 'default'}
            />
          </div>
        )}
      </div>

      {data && (
        <div className="mt-8">
          <h2 className="text-lg font-medium text-foreground">快速入口</h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { label: '管理用户', href: '/users', desc: '查看和编辑用户角色与状态' },
              { label: '应用管理', href: '/apps', desc: '创建应用并配置角色提示词' },
              { label: '系统设置', href: '/system', desc: '查看系统信息和模型配置' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-lg border border-border bg-accent/20 p-4 transition-colors hover:bg-accent/40 hover:border-primary/30"
              >
                <div className="text-sm font-medium text-foreground">{item.label}</div>
                <div className="mt-1 text-xs text-muted-foreground">{item.desc}</div>
              </a>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

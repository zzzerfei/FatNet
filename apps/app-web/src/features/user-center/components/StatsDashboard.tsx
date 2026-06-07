import { LoadingSkeleton } from '@fatnet/ui';
import { useUserStats } from '../hooks/useUserStats';

function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export function StatsDashboard() {
  const { stats, isLoading } = useUserStats();

  if (isLoading) {
    return (
      <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="text-sm font-medium text-muted-foreground mb-4">使用统计</h2>
        <LoadingSkeleton lines={3} />
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <h2 className="text-sm font-medium text-muted-foreground mb-4">使用统计</h2>
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="rounded-lg bg-muted/50 p-4 text-center">
          <p className="text-2xl font-bold text-foreground">{formatNumber(stats.totalCalls)}</p>
          <p className="text-xs text-muted-foreground mt-1">总调用次数</p>
        </div>
        <div className="rounded-lg bg-muted/50 p-4 text-center">
          <p className="text-2xl font-bold text-foreground">{formatNumber(stats.totalTokens)}</p>
          <p className="text-xs text-muted-foreground mt-1">总 Token</p>
        </div>
        <div className="rounded-lg bg-muted/50 p-4 text-center">
          <p className="text-2xl font-bold text-foreground">${stats.totalEstimatedCost}</p>
          <p className="text-xs text-muted-foreground mt-1">估算费用</p>
        </div>
      </div>

      {stats.byModel.length > 0 && (
        <div>
          <h3 className="text-xs font-medium text-muted-foreground mb-2">按模型拆分</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 text-xs text-muted-foreground font-normal">模型</th>
                  <th className="text-right py-2 text-xs text-muted-foreground font-normal">调用</th>
                  <th className="text-right py-2 text-xs text-muted-foreground font-normal">Token</th>
                  <th className="text-right py-2 text-xs text-muted-foreground font-normal">费用</th>
                </tr>
              </thead>
              <tbody>
                {stats.byModel.map((m) => (
                  <tr key={m.modelName} className="border-b border-border/50">
                    <td className="py-2 text-foreground">{m.modelName}</td>
                    <td className="py-2 text-right text-foreground">{m.callCount}</td>
                    <td className="py-2 text-right text-foreground">{formatNumber(m.totalTokens)}</td>
                    <td className="py-2 text-right text-foreground">${m.estimatedCost}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground mt-2">* 费用为估算值，仅供参考</p>
        </div>
      )}
    </div>
  );
}
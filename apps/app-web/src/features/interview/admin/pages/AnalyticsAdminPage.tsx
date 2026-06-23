import { useState } from 'react';
import { useAnalyticsOverview, useAnalyticsTrend } from '../../hooks/useInterviewAdmin';
import { cn } from '@/lib/utils';

export function AnalyticsAdminPage() {
  const { data: overview, isLoading: overviewLoading } = useAnalyticsOverview();
  const [period, setPeriod] = useState('7d');
  const { data: trend } = useAnalyticsTrend(period);

  if (overviewLoading) return <div className="text-center py-8 text-[#636E72]">加载中...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-[22px] font-bold">数据分析</h2>
          <p className="text-[13px] text-[#B2BEC3] mt-1">面试数据总览与趋势分析</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-8">
        <div
          className="rounded-2xl p-5"
          style={{ background: '#fff', boxShadow: '0 2px 8px rgba(108,92,231,0.08)' }}
        >
          <div className="text-[13px] text-[#B2BEC3] mb-1">面试总次数</div>
          <div className="text-[28px] font-bold text-[#2D3436]">{overview?.totalSessions ?? 0}</div>
        </div>
        <div
          className="rounded-2xl p-5"
          style={{ background: '#fff', boxShadow: '0 2px 8px rgba(108,92,231,0.08)' }}
        >
          <div className="text-[13px] text-[#B2BEC3] mb-1">参与用户数</div>
          <div className="text-[28px] font-bold text-[#2D3436]">{overview?.totalUsers ?? 0}</div>
        </div>
        <div
          className="rounded-2xl p-5"
          style={{ background: '#fff', boxShadow: '0 2px 8px rgba(108,92,231,0.08)' }}
        >
          <div className="text-[13px] text-[#B2BEC3] mb-1">平均分</div>
          <div className="text-[28px] font-bold text-[#6C5CE7]">{overview?.averageScore ?? 0}</div>
        </div>
      </div>

      {overview?.topDirections && overview.topDirections.length > 0 && (
        <div className="mb-8">
          <h2 className="text-[17px] font-semibold text-[#2D3436] mb-3">热门方向 TOP5</h2>
          <div className="space-y-3">
            {overview.topDirections.map((d, idx) => (
              <div
                key={d.directionCode}
                className="flex items-center gap-3 p-4 rounded-2xl transition-all duration-150"
                style={{ background: '#fff', boxShadow: '0 2px 8px rgba(108,92,231,0.08)' }}
              >
                <span
                  className="w-7 h-7 rounded-full flex items-center justify-center text-[13px] font-semibold"
                  style={{ background: 'rgba(108,92,231,0.1)', color: '#6C5CE7' }}
                >
                  {idx + 1}
                </span>
                <span className="font-medium text-[14px] text-[#2D3436]">{d.directionCode}</span>
                <span className="text-[13px] text-[#636E72]">{d.count} 次</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[17px] font-semibold text-[#2D3436]">面试趋势</h2>
          <div className="flex gap-1">
            {['7d', '30d', '90d'].map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all duration-200 cursor-pointer border-none',
                  period === p
                    ? 'text-white interview-gradient-cta'
                    : 'text-[#636E72] hover:bg-[rgba(108,92,231,0.08)]',
                )}
              >
                {p === '7d' ? '近7天' : p === '30d' ? '近30天' : '近90天'}
              </button>
            ))}
          </div>
        </div>
        {trend && trend.length > 0 && (
          <div
            className="rounded-2xl p-5"
            style={{ background: '#fff', boxShadow: '0 2px 8px rgba(108,92,231,0.08)' }}
          >
            <div className="flex items-end gap-1 h-32">
              {trend.map((item, idx) => (
                <div key={idx} className="flex-1 flex flex-col items-center">
                  <div
                    className="w-full rounded-t-lg"
                    style={{
                      background: 'linear-gradient(180deg, #6C5CE7, #A29BFE)',
                      height: `${Math.max((item.count / Math.max(...trend.map((t) => t.count), 1)) * 100, 2)}%`,
                    }}
                    title={`${item.count} 次 / 均分 ${item.averageScore}`}
                  />
                  {idx % Math.ceil(trend.length / 7) === 0 && (
                    <div className="text-[11px] text-[#B2BEC3] mt-1">{item.date.slice(5)}</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

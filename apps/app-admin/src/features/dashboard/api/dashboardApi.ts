import { apiClient } from '@fatnet/http-client';
import { DASHBOARD } from './endpoints';

export interface DashboardStats {
  userCount: number;
  todayConversations: number;
  modelCount: number;
  aiServiceHealthy: boolean;
}

export async function fetchStats(): Promise<DashboardStats> {
  const res = await apiClient.get<{ success: boolean; data: DashboardStats }>(DASHBOARD.stats);
  if (!res.data.success) {
    throw new Error('获取统计数据失败');
  }
  return res.data.data;
}

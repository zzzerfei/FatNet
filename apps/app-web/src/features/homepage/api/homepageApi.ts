import { apiClient } from '@fatnet/http-client';
import { HOMEPAGE_ENDPOINTS } from './endpoints';
import type { HomepageData } from '../types';

export async function fetchHomepageData(): Promise<HomepageData> {
  const { data } = await apiClient.get<{ success: boolean; data: HomepageData }>(
    HOMEPAGE_ENDPOINTS.index
  );
  if (!data.success) {
    throw new Error('获取首页数据失败');
  }
  return data.data;
}

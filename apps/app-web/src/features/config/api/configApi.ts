import { apiClient } from '@fatnet/http-client';
import { CONFIG } from './endpoints';
import type { PublicSiteConfig } from './types';

export async function fetchPublicSiteConfig(): Promise<PublicSiteConfig> {
  const { data } = await apiClient.get<{ success: boolean; data: PublicSiteConfig }>(CONFIG.publicSiteConfig);
  if (!data.success) {
    throw new Error('获取站点配置失败');
  }
  return data.data;
}

export type { PublicSiteConfig, SiteConfigBranding, SiteConfigSocial } from './types';
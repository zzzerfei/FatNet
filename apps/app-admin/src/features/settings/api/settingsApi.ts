import { apiClient } from '@fatnet/http-client';
import { SETTINGS } from './endpoints';
import type { SiteConfig, UpdateSiteConfigInput } from './types';

export async function fetchSiteConfig(): Promise<SiteConfig> {
  const { data } = await apiClient.get<{ success: boolean; data: SiteConfig }>(SETTINGS.siteConfig);
  if (!data.success) {
    throw new Error('获取站点配置失败');
  }
  return data.data;
}

export async function updateSiteConfig(input: UpdateSiteConfigInput): Promise<SiteConfig> {
  const { data } = await apiClient.patch<{ success: boolean; data: SiteConfig }>(SETTINGS.siteConfig, input);
  if (!data.success) {
    throw new Error('更新站点配置失败');
  }
  return data.data;
}

export type { SiteConfig, SiteConfigBranding, SiteConfigSeo, SiteConfigSocial, UpdateSiteConfigInput } from './types';
import type { SiteConfigBranding, SiteConfigSeo, SiteConfigSocial } from '@fatnet/shared-schemas';

export type { SiteConfigBranding, SiteConfigSeo, SiteConfigSocial };

export interface SiteConfig {
  id: string;
  branding: SiteConfigBranding;
  seo: SiteConfigSeo;
  social: SiteConfigSocial;
}

export interface UpdateSiteConfigInput {
  branding: SiteConfigBranding;
  seo: SiteConfigSeo;
  social: SiteConfigSocial;
}
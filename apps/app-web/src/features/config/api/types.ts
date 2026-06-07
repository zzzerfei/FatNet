export interface SiteConfigBranding {
  siteName: string;
  siteDescription: string;
  logoUrl: string;
  faviconUrl: string;
}

export interface SiteConfigSocial {
  githubUrl: string;
  twitterUrl: string;
  discordUrl: string;
}

export interface PublicSiteConfig {
  branding: SiteConfigBranding;
  social: SiteConfigSocial;
}
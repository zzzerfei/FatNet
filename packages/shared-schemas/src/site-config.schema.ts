import { z } from 'zod';

export const SiteConfigBrandingSchema = z.object({
  siteName: z.string().min(1, '站点名称不能为空').max(100),
  siteDescription: z.string().max(500).default(''),
  logoUrl: z.string().max(500).default(''),
  faviconUrl: z.string().max(500).default(''),
});

export const SiteConfigSeoSchema = z.object({
  metaTitle: z.string().max(120).default(''),
  metaDescription: z.string().max(500).default(''),
  metaKeywords: z.string().max(500).default(''),
  ogImageUrl: z.string().max(500).default(''),
});

export const SiteConfigSocialSchema = z.object({
  githubUrl: z.string().max(500).default(''),
  twitterUrl: z.string().max(500).default(''),
  discordUrl: z.string().max(500).default(''),
});

export const UpdateSiteConfigSchema = z.object({
  branding: SiteConfigBrandingSchema,
  seo: SiteConfigSeoSchema,
  social: SiteConfigSocialSchema,
  contact: z.object({}).passthrough().optional(),
});

export type SiteConfigBranding = z.infer<typeof SiteConfigBrandingSchema>;
export type SiteConfigSeo = z.infer<typeof SiteConfigSeoSchema>;
export type SiteConfigSocial = z.infer<typeof SiteConfigSocialSchema>;
export type UpdateSiteConfigInput = z.infer<typeof UpdateSiteConfigSchema>;

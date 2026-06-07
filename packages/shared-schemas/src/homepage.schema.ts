import { z } from 'zod';
import { SiteConfigBrandingSchema, SiteConfigSocialSchema } from './site-config.schema';

export const AppSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  iconUrl: z.string().nullable(),
  route: z.string(),
  isActive: z.boolean(),
});

export const HomepageResponseSchema = z.object({
  branding: SiteConfigBrandingSchema,
  social: SiteConfigSocialSchema,
  apps: z.array(AppSummarySchema),
});

export type AppSummary = z.infer<typeof AppSummarySchema>;
export type HomepageResponse = z.infer<typeof HomepageResponseSchema>;

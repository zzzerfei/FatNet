-- Rename features to social in site_configs
ALTER TABLE "site_configs" RENAME COLUMN "features" TO "social";

-- Add icon_url to apps
ALTER TABLE "apps" ADD COLUMN "icon_url" TEXT;

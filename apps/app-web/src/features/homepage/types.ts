export interface AppSummary {
  id: string;
  name: string;
  description: string | null;
  iconUrl: string | null;
  route: string;
  isActive: boolean;
}

export interface HomepageData {
  branding: {
    siteName: string;
    siteDescription: string;
    logoUrl: string;
    faviconUrl: string;
  };
  social: {
    githubUrl: string;
    twitterUrl: string;
    discordUrl: string;
  };
  apps: AppSummary[];
}

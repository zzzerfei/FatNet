import { Injectable, Inject } from '@nestjs/common';
import { PrismaService } from '@fatnet-service/prisma';

@Injectable()
export class HomepageService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async getHomepageData() {
    const [config, apps] = await Promise.all([
      this.prisma.siteConfig.findFirst(),
      this.prisma.app.findMany({
        where: { isActive: true },
        select: {
          id: true,
          name: true,
          description: true,
          iconUrl: true,
          route: true,
          isActive: true,
        },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    return {
      branding: config?.branding ?? {
        siteName: 'FatNet',
        siteDescription: '',
        logoUrl: '',
        faviconUrl: '',
      },
      social: config?.social ?? {
        githubUrl: '',
        twitterUrl: '',
        discordUrl: '',
      },
      apps,
    };
  }
}

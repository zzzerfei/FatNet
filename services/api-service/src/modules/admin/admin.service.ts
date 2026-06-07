import { Injectable, Inject } from '@nestjs/common';
import { PrismaService } from '@fatnet-service/prisma';
import type {
  UpdateUserRoleInput,
  UpdateUserStatusInput,
  UserQueryInput,
  CreateAppInput,
  UpdateAppInput,
  UpdateSiteConfigInput,
} from './admin.dto';

@Injectable()
export class AdminService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async getStats() {
    const [userCount, modelCount] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.modelConfig.count(),
    ]);

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayConversations = await this.prisma.conversation.count({
      where: { createdAt: { gte: todayStart } },
    });

    return {
      userCount,
      todayConversations,
      modelCount,
      aiServiceHealthy: true,
    };
  }

  async listUsers(query: UserQueryInput) {
    const { page, pageSize, search } = query;
    const where = search
      ? {
          OR: [
            { email: { contains: search, mode: 'insensitive' as const } },
            { name: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {};

    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          name: true,
          avatarUrl: true,
          role: true,
          status: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.user.count({ where }),
    ]);

    return { items, total, page, pageSize };
  }

  async updateUserRole(userId: string, input: UpdateUserRoleInput) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { role: input.role },
      select: { id: true, email: true, name: true, role: true, status: true },
    });
  }

  async updateUserStatus(userId: string, input: UpdateUserStatusInput) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { status: input.status },
      select: { id: true, email: true, name: true, role: true, status: true },
    });
  }

  async listApps() {
    const items = await this.prisma.app.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return { items, total: items.length };
  }

  async createApp(input: CreateAppInput) {
    return this.prisma.app.create({ data: input });
  }

  async updateApp(appId: string, input: UpdateAppInput) {
    return this.prisma.app.update({
      where: { id: appId },
      data: input,
    });
  }

  async deleteApp(appId: string) {
    return this.prisma.app.delete({ where: { id: appId } });
  }

  async getSiteConfig() {
    let config = await this.prisma.siteConfig.findFirst();
    if (!config) {
      config = await this.prisma.siteConfig.create({
        data: {
          branding: { siteName: 'FatNet', siteDescription: '', logoUrl: '', faviconUrl: '' },
          seo: { metaTitle: '', metaDescription: '', metaKeywords: '', ogImageUrl: '' },
          social: {
            githubUrl: '',
            twitterUrl: '',
            discordUrl: '',
          },
          contact: { contactEmail: '', copyrightText: '', icpLicense: '' },
        },
      });
    }
    return config;
  }

  async updateSiteConfig(input: UpdateSiteConfigInput) {
    const existing = await this.prisma.siteConfig.findFirst();
    const contact = input.contact || {};

    if (!existing) {
      return this.prisma.siteConfig.create({
        data: { ...input, contact },
      });
    }
    return this.prisma.siteConfig.update({
      where: { id: existing.id },
      data: { ...input, contact },
    });
  }
}

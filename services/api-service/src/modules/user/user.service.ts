import { Injectable, Inject, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '@fatnet-service/prisma';
import { CryptoService } from '../model/crypto.service';
import type {
  CreateUserModelConfigDto,
  UpdateUserModelConfigDto,
  UpdateProfileDto,
} from './user.dto';

const MAX_USER_MODEL_CONFIGS = 10;

const PRICING_TABLE: Record<string, number> = {
  'gpt-4o': 6.25,
  'gpt-4o-mini': 0.375,
  'gpt-3.5-turbo': 1.0,
  'deepseek-chat': 0.21,
  'claude-3-opus': 45.0,
  'claude-3.5-sonnet': 3.0,
};

const DEFAULT_PRICE_PER_1M = 1.5;

function estimateCost(modelName: string, tokens: number): number {
  const pricePerMillion = PRICING_TABLE[modelName] ?? DEFAULT_PRICE_PER_1M;
  return Math.round((tokens / 1_000_000) * pricePerMillion * 100) / 100;
}

const MODEL_CARD_SELECT = {
  id: true,
  userId: true,
  provider: true,
  apiKeyEnc: true,
  baseUrl: true,
  modelName: true,
  label: true,
  isActive: true,
  isDefault: true,
  createdAt: true,
  updatedAt: true,
};

@Injectable()
export class UserService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(CryptoService) private readonly crypto: CryptoService,
  ) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: '用户不存在' });
    }
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      role: user.role,
      status: user.status,
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: dto,
    });
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      role: user.role,
      status: user.status,
    };
  }

  async listModelConfigs(userId: string) {
    const [items, total] = await Promise.all([
      this.prisma.userModelConfig.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        select: MODEL_CARD_SELECT,
      }),
      this.prisma.userModelConfig.count({ where: { userId } }),
    ]);

    return {
      items: items.map((item: (typeof items)[number]) => ({
        ...item,
        apiKeyMasked: this.crypto.mask(item.apiKeyEnc),
      })),
      total,
    };
  }

  async createModelConfig(userId: string, dto: CreateUserModelConfigDto) {
    const count = await this.prisma.userModelConfig.count({ where: { userId } });
    if (count >= MAX_USER_MODEL_CONFIGS) {
      throw new ConflictException({
        code: 'LIMIT_EXCEEDED',
        message: `最多配置 ${MAX_USER_MODEL_CONFIGS} 个模型`,
      });
    }

    const apiKeyEnc = this.crypto.encrypt(dto.apiKey);

    const config = await this.prisma.userModelConfig.create({
      data: {
        userId,
        provider: dto.provider,
        apiKeyEnc,
        baseUrl: dto.baseUrl,
        modelName: dto.modelName,
        label: dto.label ?? null,
      },
      select: MODEL_CARD_SELECT,
    });

    return {
      ...config,
      apiKeyMasked: this.crypto.mask(config.apiKeyEnc),
    };
  }

  async updateModelConfig(userId: string, id: string, dto: UpdateUserModelConfigDto) {
    const existing = await this.prisma.userModelConfig.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: '模型配置不存在' });
    }

    const data: Record<string, unknown> = {};
    if (dto.provider !== undefined) data.provider = dto.provider;
    if (dto.baseUrl !== undefined) data.baseUrl = dto.baseUrl;
    if (dto.modelName !== undefined) data.modelName = dto.modelName;
    if (dto.label !== undefined) data.label = dto.label;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;
    if (dto.apiKey !== undefined) {
      data.apiKeyEnc = this.crypto.encrypt(dto.apiKey);
    }

    const config = await this.prisma.userModelConfig.update({
      where: { id },
      data,
      select: MODEL_CARD_SELECT,
    });

    return {
      ...config,
      apiKeyMasked: this.crypto.mask(config.apiKeyEnc),
    };
  }

  async deleteModelConfig(userId: string, id: string) {
    const existing = await this.prisma.userModelConfig.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: '模型配置不存在' });
    }
    // 如果删除的是默认模型，清除默认标记
    if (existing.isDefault) {
      await this.prisma.userModelConfig.update({
        where: { id },
        data: { isDefault: false },
      });
    }
    await this.prisma.userModelConfig.delete({ where: { id } });
  }

  async setDefaultModelConfig(userId: string, id: string) {
    const existing = await this.prisma.userModelConfig.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: '模型配置不存在' });
    }
    // 事务：先清除所有默认，再设置新默认
    await this.prisma.$transaction([
      this.prisma.userModelConfig.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      }),
      this.prisma.userModelConfig.update({
        where: { id },
        data: { isDefault: true },
      }),
    ]);
    return { id, isDefault: true };
  }

  async getStats(userId: string) {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [allMessages, todayMessages] = await Promise.all([
      this.prisma.message.findMany({
        where: { conversation: { userId } },
        select: { tokens: true, role: true },
      }),
      this.prisma.message.findMany({
        where: {
          conversation: { userId },
          createdAt: { gte: todayStart },
        },
        select: { tokens: true, role: true },
      }),
    ]);

    const totalCalls = allMessages.filter((m: { role: string }) => m.role === 'assistant').length;
    const totalTokens = allMessages.reduce(
      (sum: number, m: { tokens: number | null }) => sum + (m.tokens ?? 0),
      0,
    );
    const todayCalls = todayMessages.filter((m: { role: string }) => m.role === 'assistant').length;
    const todayTokens = todayMessages.reduce(
      (sum: number, m: { tokens: number | null }) => sum + (m.tokens ?? 0),
      0,
    );

    const modelStatsMap = new Map<
      string,
      { modelName: string; provider: string; callCount: number; totalTokens: number }
    >();

    const conversations = await this.prisma.conversation.findMany({
      where: { userId },
    });

    const convModelMap = new Map<string, { modelName: string; provider: string }>();
    for (const conv of conversations) {
      if (conv.modelConfigId) {
        // 先查系统模型，再查用户模型
        const sysModel = await this.prisma.modelConfig.findUnique({
          where: { id: conv.modelConfigId },
          select: { modelName: true, provider: true },
        });
        if (sysModel) {
          convModelMap.set(conv.id, { modelName: sysModel.modelName, provider: sysModel.provider });
        } else {
          const userModel = await this.prisma.userModelConfig.findUnique({
            where: { id: conv.modelConfigId },
            select: { modelName: true, provider: true },
          });
          if (userModel) {
            convModelMap.set(conv.id, { modelName: userModel.modelName, provider: userModel.provider });
          }
        }
      }
    }

    const allMessagesWithConv = await this.prisma.message.findMany({
      where: { conversation: { userId }, role: 'assistant' },
      select: { conversationId: true, tokens: true },
    });

    for (const msg of allMessagesWithConv) {
      const model = convModelMap.get(msg.conversationId);
      if (!model) continue;

      const key = model.modelName;
      const existing = modelStatsMap.get(key);
      if (existing) {
        existing.callCount += 1;
        existing.totalTokens += msg.tokens ?? 0;
      } else {
        modelStatsMap.set(key, {
          modelName: model.modelName,
          provider: model.provider,
          callCount: 1,
          totalTokens: msg.tokens ?? 0,
        });
      }
    }

    const byModel = Array.from(modelStatsMap.values())
      .sort((a, b) => b.totalTokens - a.totalTokens)
      .map(
        (m: { modelName: string; provider: string; callCount: number; totalTokens: number }) => ({
          ...m,
          estimatedCost: estimateCost(m.modelName, m.totalTokens),
          estimatedCostUnit: 'USD' as const,
        }),
      );

    const totalEstimatedCost = byModel.reduce((sum, m) => sum + m.estimatedCost, 0);

    return {
      totalCalls,
      totalTokens,
      todayCalls,
      todayTokens,
      byModel,
      totalEstimatedCost,
      totalEstimatedCostUnit: 'USD',
    };
  }

  async deleteAccount(userId: string) {
    await this.prisma.userModelConfig.deleteMany({ where: { userId } });
    await this.prisma.conversation.deleteMany({ where: { userId } });
    await this.prisma.user.delete({ where: { id: userId } });
  }
}

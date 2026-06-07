import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@fatnet-service/prisma';
import { LoggerService } from '@fatnet-service/logger';
import { config } from '@fatnet/config';
import Redis from 'ioredis';
import type {
  CreatePromptRegistryInput,
  UpdatePromptRegistryInput,
  QueryPromptRegistryInput,
} from '@fatnet/shared-schemas';

@Injectable()
export class PromptService {
  private readonly redis: Redis | null;

  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(LoggerService) private readonly logger: LoggerService,
  ) {
    this.redis = config.REDIS_URL ? new Redis(config.REDIS_URL) : null;
    if (this.redis) {
      this.logger.info('Redis connected for prompt cache');
    } else {
      this.logger.warn('REDIS_URL not configured, prompt cache disabled');
    }
  }

  // ── 核心：按 Key 获取提示词 ──

  async getByKey(key: string, appId?: string): Promise<{
    key: string;
    content: string;
    variables: unknown;
  } | null> {
    const cacheKey = `prompt:${key}:${appId || 'global'}`;

    // 1. Redis
    const cached = await this.cacheGet(cacheKey);
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch {
        // ignore parse error, fall through to DB
      }
    }

    // 2. DB — 两级查找：APP 优先 → GLOBAL
    let record: {
      key: string;
      content: string;
      variables: unknown;
    } | null = null;

    if (appId) {
      record = await this.prisma.promptRegistry.findFirst({
        where: { key, scope: 'APP', appId, isActive: true },
        select: { key: true, content: true, variables: true },
      });
    }

    if (!record) {
      record = await this.prisma.promptRegistry.findFirst({
        where: { key, scope: 'GLOBAL', isActive: true },
        select: { key: true, content: true, variables: true },
      });
    }

    // 3. 写 Redis（TTL 5 分钟）
    if (record) {
      await this.cacheSet(cacheKey, JSON.stringify(record), 300);
      return record;
    }

    return null;
  }

  // ── 变量解析 ──

  resolveTemplate(content: string, vars: Record<string, string>): string {
    return content.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
      if (!(key in vars)) {
        throw new Error(`Missing template variable: ${key}`);
      }
      return vars[key];
    });
  }

  // ── 角色列表 ──

  async getRolesByType(type: string, appId?: string) {
    const where: Record<string, unknown> = {
      type,
      isActive: true,
      visibility: { in: ['USER', 'ALL'] },
    };
    if (appId) {
      where.OR = [
        { scope: 'GLOBAL' },
        { scope: 'APP', appId },
      ];
    }

    return this.prisma.promptRegistry.findMany({
      where,
      select: { id: true, key: true, name: true, description: true },
      orderBy: { sortOrder: 'asc' },
    });
  }

  // ── Admin CRUD ──

  async list(query: QueryPromptRegistryInput) {
    const { page, pageSize, type, scope, search, isActive } = query;

    const where: Record<string, unknown> = {};
    if (type) where.type = type;
    if (scope) where.scope = scope;
    if (isActive !== undefined) where.isActive = isActive;
    if (search) {
      where.OR = [
        { key: { contains: search, mode: 'insensitive' } },
        { name: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.promptRegistry.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: [{ type: 'asc' }, { sortOrder: 'asc' }, { updatedAt: 'desc' }],
      }),
      this.prisma.promptRegistry.count({ where }),
    ]);

    return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
  }

  async getById(id: string) {
    const record = await this.prisma.promptRegistry.findUnique({ where: { id } });
    if (!record) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: '提示词不存在',
      });
    }
    return record;
  }

  async create(dto: CreatePromptRegistryInput, userId?: string) {
    const existing = await this.prisma.promptRegistry.findUnique({
      where: { key: dto.key },
    });
    if (existing) {
      throw new NotFoundException({
        code: 'VALIDATION_ERROR',
        message: 'Key 已存在',
      });
    }

    const record = await this.prisma.promptRegistry.create({
      data: {
        key: dto.key,
        type: dto.type,
        name: dto.name,
        content: dto.content,
        variables: dto.variables ?? undefined,
        scope: dto.scope,
        appId: dto.scope === 'APP' ? dto.appId : null,
        visibility: dto.visibility,
        description: dto.description,
        sortOrder: dto.sortOrder,
        createdBy: userId ?? null,
      },
    });

    this.logger.info('Prompt created', { key: record.key, type: record.type });
    return record;
  }

  async update(id: string, dto: UpdatePromptRegistryInput) {
    const current = await this.getById(id);

    // 版本快照
    if (dto.content !== undefined && dto.content !== current.content) {
      await this.prisma.promptRegistryVersion.create({
        data: {
          registryId: id,
          content: current.content,
          version: current.version,
        },
      });
    }

    const updated = await this.prisma.promptRegistry.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.content !== undefined && { content: dto.content }),
        ...(dto.variables !== undefined && { variables: dto.variables }),
        ...(dto.visibility !== undefined && { visibility: dto.visibility }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.sortOrder !== undefined && { sortOrder: dto.sortOrder }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        ...(dto.content !== undefined && dto.content !== current.content
          ? { version: { increment: 1 } }
          : {}),
      },
    });

    // 清除缓存
    await this.cacheDel(`prompt:${updated.key}:*`);
    this.logger.info('Prompt updated', { key: updated.key, version: updated.version });

    return updated;
  }

  async delete(id: string) {
    const record = await this.getById(id);
    await this.prisma.promptRegistry.delete({ where: { id } });
    await this.cacheDel(`prompt:${record.key}:*`);
    this.logger.info('Prompt deleted', { key: record.key });
  }

  // ── 版本管理 ──

  async getVersions(registryId: string) {
    return this.prisma.promptRegistryVersion.findMany({
      where: { registryId },
      orderBy: { version: 'desc' },
      select: {
        id: true,
        version: true,
        changeNote: true,
        createdBy: true,
        createdAt: true,
      },
    });
  }

  async rollback(registryId: string, versionId: string) {
    const record = await this.getById(registryId);
    const version = await this.prisma.promptRegistryVersion.findFirst({
      where: { id: versionId, registryId },
    });
    if (!version) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: '版本不存在',
      });
    }

    // 保存当前版本快照
    await this.prisma.promptRegistryVersion.create({
      data: {
        registryId,
        content: record.content,
        version: record.version,
      },
    });

    // 恢复目标版本
    const updated = await this.prisma.promptRegistry.update({
      where: { id: registryId },
      data: {
        content: version.content,
        version: { increment: 1 },
      },
    });

    await this.cacheDel(`prompt:${updated.key}:*`);
    this.logger.info('Prompt rollback', { key: updated.key, from: record.version, to: version.version });

    return updated;
  }

  // ── Redis helpers ──

  private async cacheGet(key: string): Promise<string | null> {
    if (!this.redis) return null;
    try {
      return await this.redis.get(key);
    } catch {
      return null; // Redis down → fallback to DB
    }
  }

  private async cacheSet(key: string, value: string, ttl: number): Promise<void> {
    if (!this.redis) return;
    try {
      await this.redis.setex(key, ttl, value);
    } catch {
      // silent
    }
  }

  private async cacheDel(pattern: string): Promise<void> {
    if (!this.redis) return;
    try {
      const keys = await this.redis.keys(pattern);
      if (keys.length > 0) {
        await this.redis.del(...keys);
      }
    } catch {
      // silent
    }
  }
}

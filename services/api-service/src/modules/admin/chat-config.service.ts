import { Injectable, Inject, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '@fatnet-service/prisma';
import { PromptService } from '../prompt/prompt.service';
import { LoggerService } from '@fatnet-service/logger';
import { DEFAULT_CHAT_CONFIG } from '@fatnet/shared-schemas';
import type { ChatConfig, UpdateChatConfigInput } from '@fatnet/shared-schemas';
import type { ChatRole, CreateChatRoleInput, UpdateChatRoleInput } from '@fatnet/shared-schemas';

@Injectable()
export class ChatConfigService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(PromptService) private readonly promptService: PromptService,
    @Inject(LoggerService) private readonly logger: LoggerService,
  ) {}

  /**
   * 获取聊天配置，不存在时自动创建默认值
   */
  async get(): Promise<ChatConfig> {
    let record = await this.prisma.chatConfig.findFirst();
    if (!record) {
      record = await this.prisma.chatConfig.create({
        data: { config: DEFAULT_CHAT_CONFIG },
      });
      this.logger.info('ChatConfig created with defaults');
    }
    return record.config as unknown as ChatConfig;
  }

  /**
   * 更新聊天配置
   */
  async update(input: UpdateChatConfigInput): Promise<ChatConfig> {
    const existing = await this.prisma.chatConfig.findFirst();
    if (!existing) {
      return this.prisma.chatConfig.create({
        data: { config: input },
      }).then((r) => r.config as unknown as ChatConfig);
    }
    const updated = await this.prisma.chatConfig.update({
      where: { id: existing.id },
      data: { config: input },
    });
    this.logger.info('ChatConfig updated');
    return updated.config as unknown as ChatConfig;
  }

  // ─── ChatRole CRUD ────────────────────────────────────────

  /** 获取角色列表 */
  async listRoles(): Promise<ChatRole[]> {
    return this.prisma.chatRole.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    }) as unknown as ChatRole[];
  }

  /** 获取单个角色 */
  async getRoleById(id: string): Promise<ChatRole> {
    const role = await this.prisma.chatRole.findUnique({ where: { id } });
    if (!role) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: '角色不存在' });
    }
    return role as unknown as ChatRole;
  }

  /** 创建角色 */
  async createRole(input: CreateChatRoleInput): Promise<ChatRole> {
    const existing = await this.prisma.chatRole.findFirst({
      where: { name: input.name },
    });
    if (existing) {
      throw new ConflictException({ code: 'CONFLICT', message: '角色名称已存在' });
    }

    const maxSort = await this.prisma.chatRole.aggregate({
      _max: { sortOrder: true },
    });
    const sortOrder = (maxSort._max.sortOrder ?? 0) + 1;

    const role = await this.prisma.chatRole.create({
      data: { name: input.name, promptKey: input.promptKey, sortOrder },
    });
    this.logger.info('ChatRole created', { name: input.name, promptKey: input.promptKey });
    return role as unknown as ChatRole;
  }

  /** 更新角色 */
  async updateRole(id: string, input: UpdateChatRoleInput): Promise<ChatRole> {
    await this.getRoleById(id);

    if (input.name) {
      const duplicate = await this.prisma.chatRole.findFirst({
        where: { name: input.name, id: { not: id } },
      });
      if (duplicate) {
        throw new ConflictException({ code: 'CONFLICT', message: '角色名称已存在' });
      }
    }

    const role = await this.prisma.chatRole.update({
      where: { id },
      data: input,
    });
    this.logger.info('ChatRole updated', { id, changes: Object.keys(input) });
    return role as unknown as ChatRole;
  }

  /** 删除角色 */
  async deleteRole(id: string): Promise<void> {
    await this.getRoleById(id);
    await this.prisma.chatRole.delete({ where: { id } });
    this.logger.info('ChatRole deleted', { id });
  }

  // ─── 角色兼容（前端选择器 API） ──────────────────────────

  /**
   * 获取系统角色列表（供前端角色选择器使用）
   * 返回 name + promptKey，不含 content
   */
  async getRoles() {
    const roles = await this.prisma.chatRole.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      select: { id: true, name: true, promptKey: true },
    });
    return roles.map((r) => ({
      id: r.id,
      key: r.promptKey,
      name: r.name,
    }));
  }
}

import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  Inject,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { PromptService } from './prompt.service';
import { PrismaService } from '@fatnet-service/prisma';
import {
  createPromptRegistrySchema,
  updatePromptRegistrySchema,
  queryPromptRegistrySchema,
  rollbackPromptRegistrySchema,
  promptKeySchema,
} from '@fatnet/shared-schemas';
import type {
  CreatePromptRegistryInput,
  UpdatePromptRegistryInput,
  RollbackPromptRegistryInput,
} from '@fatnet/shared-schemas';

@Controller('prompts')
@UseGuards(AuthGuard)
export class PromptController {
  constructor(
    @Inject(PromptService) private readonly promptService: PromptService,
    @Inject(PrismaService) private readonly prisma: PrismaService,
  ) {}

  // ── 角色选择器（聊天前端用） ──
  @Get('roles')
  async listRoles(@Query('appId') _appId?: string) {
    const roles = await this.prisma.chatRole.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      select: { id: true, name: true, promptKey: true },
    });
    const data = roles.map((r) => ({
      id: r.id,
      key: r.promptKey,
      name: r.name,
    }));
    return { success: true, data };
  }

  // ── Admin CRUD ──

  @Get()
  async list(@Query() query: Record<string, string>) {
    const parsed = queryPromptRegistrySchema.safeParse(query);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? '参数校验失败',
      });
    }
    return { success: true, data: await this.promptService.list(parsed.data) };
  }

  @Get(':id')
  async getById(@Param('id') id: string) {
    return { success: true, data: await this.promptService.getById(id) };
  }

  @Post()
  async create(@Body() body: CreatePromptRegistryInput, @CurrentUser() user?: { id: string }) {
    const parsed = createPromptRegistrySchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? '参数校验失败',
      });
    }
    return { success: true, data: await this.promptService.create(parsed.data, user?.id) };
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() body: UpdatePromptRegistryInput) {
    const parsed = updatePromptRegistrySchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? '参数校验失败',
      });
    }
    return { success: true, data: await this.promptService.update(id, parsed.data) };
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    await this.promptService.delete(id);
    return { success: true, data: null };
  }

  // ── 版本管理 ──

  @Get(':id/versions')
  async getVersions(@Param('id') id: string) {
    return { success: true, data: await this.promptService.getVersions(id) };
  }

  @Post(':id/rollback')
  async rollback(@Param('id') id: string, @Body() body: RollbackPromptRegistryInput) {
    const parsed = rollbackPromptRegistrySchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? '参数校验失败',
      });
    }
    return { success: true, data: await this.promptService.rollback(id, parsed.data.versionId) };
  }
}

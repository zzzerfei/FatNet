import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  ConflictException,
  NotFoundException,
  Inject,
  BadRequestException,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { AdminGuard } from './admin.guard';
import { AdminService } from './admin.service';
import { PromptService } from '../prompt/prompt.service';
import {
  updateUserRoleSchema,
  updateUserStatusSchema,
  userQuerySchema,
  createAppSchema,
  updateAppSchema,
  updateSiteConfigSchema,
} from './admin.dto';
import {
  createPromptRegistrySchema,
  updatePromptRegistrySchema,
  queryPromptRegistrySchema,
  rollbackPromptRegistrySchema,
} from '@fatnet/shared-schemas';
import type {
  CreatePromptRegistryInput,
  UpdatePromptRegistryInput,
  RollbackPromptRegistryInput,
} from '@fatnet/shared-schemas';

@Controller('admin')
@UseGuards(AuthGuard, AdminGuard)
export class AdminController {
  constructor(
    @Inject(AdminService) private readonly adminService: AdminService,
    @Inject(PromptService) private readonly promptService: PromptService,
  ) {}

  @Get('stats')
  async getStats() {
    const data = await this.adminService.getStats();
    return { success: true, data };
  }

  @Get('users')
  async listUsers(@Query() query: Record<string, string>) {
    const parsed = userQuerySchema.parse(query);
    const data = await this.adminService.listUsers(parsed);
    return { success: true, data };
  }

  @Patch('users/:id')
  async updateUser(@Param('id') id: string, @Body() body: { role?: string; status?: string }) {
    if (body.role !== undefined) {
      const parsed = updateUserRoleSchema.parse({ role: body.role });
      const data = await this.adminService.updateUserRole(id, parsed);
      return { success: true, data };
    }
    if (body.status !== undefined) {
      const parsed = updateUserStatusSchema.parse({ status: body.status });
      const data = await this.adminService.updateUserStatus(id, parsed);
      return { success: true, data };
    }
    return {
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '请提供 role 或 status 字段' },
    };
  }

  @Get('apps')
  async listApps() {
    const data = await this.adminService.listApps();
    return { success: true, data };
  }

  @Post('apps')
  async createApp(@Body() body: Record<string, unknown>) {
    const parsed = createAppSchema.parse(body);
    try {
      const data = await this.adminService.createApp(parsed);
      return { success: true, data };
    } catch (err: unknown) {
      if (
        err &&
        typeof err === 'object' &&
        'code' in err &&
        (err as { code: string }).code === 'P2002'
      ) {
        throw new ConflictException('路由标识已存在');
      }
      throw err;
    }
  }

  @Patch('apps/:id')
  async updateApp(@Param('id') id: string, @Body() body: Record<string, unknown>) {
    const parsed = updateAppSchema.parse(body);
    try {
      const data = await this.adminService.updateApp(id, parsed);
      return { success: true, data };
    } catch (err: unknown) {
      if (
        err &&
        typeof err === 'object' &&
        'code' in err &&
        (err as { code: string }).code === 'P2025'
      ) {
        throw new NotFoundException('应用不存在');
      }
      throw err;
    }
  }

  @Delete('apps/:id')
  @HttpCode(HttpStatus.OK)
  async deleteApp(@Param('id') id: string) {
    try {
      await this.adminService.deleteApp(id);
      return { success: true, data: null };
    } catch (err: unknown) {
      if (
        err &&
        typeof err === 'object' &&
        'code' in err &&
        (err as { code: string }).code === 'P2025'
      ) {
        throw new NotFoundException('应用不存在');
      }
      throw err;
    }
  }

  // ── 提示词注册表管理 ──

  @Get('prompt-registry')
  async listPromptRegistry(@Query() query: Record<string, string>) {
    const parsed = queryPromptRegistrySchema.safeParse(query);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? '参数校验失败',
      });
    }
    return { success: true, data: await this.promptService.list(parsed.data) };
  }

  @Post('prompt-registry')
  async createPromptRegistry(@Body() body: CreatePromptRegistryInput) {
    const parsed = createPromptRegistrySchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? '参数校验失败',
      });
    }
    return { success: true, data: await this.promptService.create(parsed.data) };
  }

  @Patch('prompt-registry/:id')
  async updatePromptRegistry(@Param('id') id: string, @Body() body: UpdatePromptRegistryInput) {
    const parsed = updatePromptRegistrySchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? '参数校验失败',
      });
    }
    return { success: true, data: await this.promptService.update(id, parsed.data) };
  }

  @Delete('prompt-registry/:id')
  @HttpCode(HttpStatus.OK)
  async deletePromptRegistry(@Param('id') id: string) {
    await this.promptService.delete(id);
    return { success: true, data: null };
  }

  @Get('prompt-registry/:id/versions')
  async getPromptRegistryVersions(@Param('id') id: string) {
    return { success: true, data: await this.promptService.getVersions(id) };
  }

  @Post('prompt-registry/:id/rollback')
  async rollbackPromptRegistry(@Param('id') id: string, @Body() body: RollbackPromptRegistryInput) {
    const parsed = rollbackPromptRegistrySchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? '参数校验失败',
      });
    }
    return { success: true, data: await this.promptService.rollback(id, parsed.data.versionId) };
  }

  // ── 角色管理（Admin 专用，含 content） ──
  @Get('prompt-registry/roles')
  async listAllRoles() {
    const roles = await this.promptService.getRolesByType('ROLE');
    return { success: true, data: roles };
  }

  @Get('site-config')
  async getSiteConfig() {
    const data = await this.adminService.getSiteConfig();
    return { success: true, data };
  }

  @Patch('site-config')
  async updateSiteConfig(@Body() body: Record<string, unknown>) {
    const parsed = updateSiteConfigSchema.parse(body);
    const data = await this.adminService.updateSiteConfig(parsed);
    return { success: true, data };
  }

  @Get('site-config/public')
  async getPublicConfig() {
    const config = await this.adminService.getSiteConfig();
    return {
      success: true,
      data: {
        branding: config.branding,
        social: config.social,
      },
    };
  }
}

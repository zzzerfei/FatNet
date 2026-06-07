import {
  Controller,
  Get,
  Put,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Inject,
  BadRequestException,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { AdminGuard } from './admin.guard';
import { ChatConfigService } from './chat-config.service';
import { UpdateChatConfigSchema, CreateChatRoleSchema, UpdateChatRoleSchema } from '@fatnet/shared-schemas';
import type { UpdateChatConfigInput, CreateChatRoleInput, UpdateChatRoleInput } from '@fatnet/shared-schemas';

@Controller('admin/chat-config')
@UseGuards(AuthGuard, AdminGuard)
export class ChatConfigController {
  constructor(
    @Inject(ChatConfigService) private readonly chatConfigService: ChatConfigService,
  ) {}

  @Get()
  async get() {
    const data = await this.chatConfigService.get();
    return { success: true, data };
  }

  @Put()
  async update(@Body() body: Record<string, unknown>) {
    const parsed = UpdateChatConfigSchema.parse(body) as UpdateChatConfigInput;
    const data = await this.chatConfigService.update(parsed);
    return { success: true, data };
  }

  // ─── 角色管理 ────────────────────────────────────────────

  @Get('roles')
  async getRoles() {
    const data = await this.chatConfigService.getRoles();
    return { success: true, data };
  }

  @Post('roles')
  async createRole(@Body() body: unknown) {
    const parsed = CreateChatRoleSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? '参数校验失败',
      });
    }
    const data = await this.chatConfigService.createRole(parsed.data as CreateChatRoleInput);
    return { success: true, data };
  }

  @Patch('roles/:id')
  async updateRole(@Param('id') id: string, @Body() body: unknown) {
    const parsed = UpdateChatRoleSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? '参数校验失败',
      });
    }
    const data = await this.chatConfigService.updateRole(id, parsed.data as UpdateChatRoleInput);
    return { success: true, data };
  }

  @Delete('roles/:id')
  async deleteRole(@Param('id') id: string) {
    await this.chatConfigService.deleteRole(id);
    return { success: true };
  }
}

import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
  Inject,
} from '@nestjs/common';
import { UserService } from './user.service';
import { CurrentUser } from '../auth/current-user.decorator';
import type {
  CreateUserModelConfigDto,
  UpdateUserModelConfigDto,
  UpdateProfileDto,
} from './user.dto';

@Controller('user')
export class UserController {
  constructor(@Inject(UserService) private readonly userService: UserService) {}

  @Get('profile')
  async getProfile(@CurrentUser() user: { id: string }) {
    const data = await this.userService.getProfile(user.id);
    return { success: true, data };
  }

  @Patch('profile')
  async updateProfile(@CurrentUser() user: { id: string }, @Body() dto: UpdateProfileDto) {
    const data = await this.userService.updateProfile(user.id, dto);
    return { success: true, data };
  }

  @Get('model-configs')
  async listModelConfigs(@CurrentUser() user: { id: string }) {
    const data = await this.userService.listModelConfigs(user.id);
    return { success: true, data };
  }

  @Post('model-configs')
  @HttpCode(HttpStatus.CREATED)
  async createModelConfig(
    @CurrentUser() user: { id: string },
    @Body() dto: CreateUserModelConfigDto,
  ) {
    const data = await this.userService.createModelConfig(user.id, dto);
    return { success: true, data };
  }

  @Patch('model-configs/:id')
  async updateModelConfig(
    @CurrentUser() user: { id: string },
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserModelConfigDto,
  ) {
    const data = await this.userService.updateModelConfig(user.id, id, dto);
    return { success: true, data };
  }

  @Delete('model-configs/:id')
  @HttpCode(HttpStatus.OK)
  async deleteModelConfig(
    @CurrentUser() user: { id: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.userService.deleteModelConfig(user.id, id);
    return { success: true, data: null };
  }

  @Patch('model-configs/:id/set-default')
  async setDefaultModelConfig(
    @CurrentUser() user: { id: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const data = await this.userService.setDefaultModelConfig(user.id, id);
    return { success: true, data };
  }

  @Get('stats')
  async getStats(@CurrentUser() user: { id: string }) {
    const data = await this.userService.getStats(user.id);
    return { success: true, data };
  }

  @Delete('account')
  @HttpCode(HttpStatus.OK)
  async deleteAccount(@CurrentUser() user: { id: string }) {
    await this.userService.deleteAccount(user.id);
    return { success: true, data: null };
  }
}

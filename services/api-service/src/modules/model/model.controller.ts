import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Inject,
  BadRequestException,
} from '@nestjs/common';
import { ModelService } from './model.service';
import { Public } from '../auth/public.decorator';
import { createModelDto, updateModelDto } from './model.dto';
import type { CreateModelDto, UpdateModelDto } from './model.dto';

@Controller('models')
export class ModelController {
  constructor(@Inject(ModelService) private readonly modelService: ModelService) {}

  @Get('active')
  @Public()
  async activeModels() {
    const data = await this.modelService.getActiveModels();
    return { success: true, data };
  }

  @Get()
  async list() {
    const data = await this.modelService.list();
    return { success: true, data };
  }

  @Get(':id')
  async findById(@Param('id') id: string) {
    const data = await this.modelService.findById(id);
    return { success: true, data };
  }

  @Post()
  async create(@Body() body: CreateModelDto) {
    const parsed = createModelDto.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: parsed.error.issues[0]?.message ?? '参数校验失败',
        },
      });
    }
    const data = await this.modelService.create(parsed.data);
    return { success: true, data };
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() body: UpdateModelDto) {
    const parsed = updateModelDto.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: parsed.error.issues[0]?.message ?? '参数校验失败',
        },
      });
    }
    const data = await this.modelService.update(id, parsed.data);
    return { success: true, data };
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    await this.modelService.delete(id);
    return { success: true, data: null };
  }
}

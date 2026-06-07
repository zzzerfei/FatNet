import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@fatnet-service/prisma';
import { CryptoService } from './crypto.service';
import type { CreateModelDto, UpdateModelDto } from './model.dto';

@Injectable()
export class ModelService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(CryptoService) private readonly crypto: CryptoService,
  ) {}

  async list() {
    const items = await this.prisma.modelConfig.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return {
      items: items.map((item) => ({
        ...item,
        apiKeyMasked: this.crypto.mask(item.apiKeyEnc),
      })),
    };
  }

  async findById(id: string) {
    const model = await this.prisma.modelConfig.findUnique({
      where: { id },
    });
    if (!model) {
      throw new NotFoundException({
        success: false,
        error: { code: 'MODEL_NOT_FOUND', message: '模型配置不存在' },
      });
    }
    return {
      ...model,
      apiKeyMasked: this.crypto.mask(model.apiKeyEnc),
    };
  }

  async getActiveModels() {
    const items = await this.prisma.modelConfig.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        provider: true,
        baseUrl: true,
        modelName: true,
      },
    });
    return items;
  }

  async create(dto: CreateModelDto) {
    const apiKeyEnc = this.crypto.encrypt(dto.apiKey);
    const model = await this.prisma.modelConfig.create({
      data: {
        provider: dto.provider,
        apiKeyEnc,
        baseUrl: dto.baseUrl,
        modelName: dto.modelName,
      },
    });
    return {
      ...model,
      apiKeyMasked: this.crypto.mask(model.apiKeyEnc),
    };
  }

  async update(id: string, dto: UpdateModelDto) {
    await this.findById(id);
    const data: Record<string, unknown> = {};
    if (dto.provider !== undefined) data.provider = dto.provider;
    if (dto.apiKey !== undefined) data.apiKeyEnc = this.crypto.encrypt(dto.apiKey);
    if (dto.baseUrl !== undefined) data.baseUrl = dto.baseUrl;
    if (dto.modelName !== undefined) data.modelName = dto.modelName;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;

    const model = await this.prisma.modelConfig.update({
      where: { id },
      data,
    });
    return {
      ...model,
      apiKeyMasked: this.crypto.mask(model.apiKeyEnc),
    };
  }

  async delete(id: string) {
    await this.findById(id);
    await this.prisma.modelConfig.delete({ where: { id } });
  }
}

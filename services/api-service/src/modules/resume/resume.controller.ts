import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Query,
  Body,
  Res,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Inject,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { ResumeService } from './resume.service';
import {
  createResumeSchema,
  updateResumeDataSchema,
  resumeListQuerySchema,
  createTemplateSchema,
  updateTemplateSchema,
  analyzeSchema,
  applySuggestionSchema,
} from './resume.dto';

import { markdownToHtml } from './markdown.util';

@Controller('interview/resume')
@UseGuards(AuthGuard)
export class ResumeController {
  constructor(@Inject(ResumeService) private readonly resumeService: ResumeService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async upload(@UploadedFile() file: Express.Multer.File, @CurrentUser() user: { id: string }) {
    if (!file) {
      throw new BadRequestException('请选择文件');
    }
    const data = await this.resumeService.upload(user.id, file);
    return { success: true, data };
  }

  @Post('create')
  async create(@CurrentUser() user: { id: string }, @Body() body: unknown) {
    const dto = createResumeSchema.parse(body);
    const data = await this.resumeService.create(user.id, dto);
    return { success: true, data };
  }

  @Get('list')
  async list(@CurrentUser() user: { id: string }, @Query() query: Record<string, string>) {
    const dto = resumeListQuerySchema.parse(query);
    const data = await this.resumeService.list(user.id, dto);
    return { success: true, data };
  }

  // ── 模板路由（必须在 :id 之前，避免路由冲突） ──

  @Get('templates')
  async listTemplates() {
    const data = await this.resumeService.listTemplates();
    return { success: true, data };
  }

  @Get('templates/:code')
  async getTemplateByCode(@Param('code') code: string) {
    const data = await this.resumeService.getTemplateByCode(code);
    return { success: true, data };
  }

  @Post('templates')
  async createTemplate(@Body() body: unknown) {
    const dto = createTemplateSchema.parse(body);
    const data = await this.resumeService.createTemplate(dto);
    return { success: true, data };
  }

  @Put('templates/:code')
  async updateTemplate(@Param('code') code: string, @Body() body: unknown) {
    const dto = updateTemplateSchema.parse(body);
    const data = await this.resumeService.updateTemplate(code, dto);
    return { success: true, data };
  }

  @Delete('templates/:code')
  async deleteTemplate(@Param('code') code: string) {
    const data = await this.resumeService.deleteTemplate(code);
    return { success: true, data };
  }

  // ── 管理后台模板路由 ──

  @Get('admin/templates')
  async listTemplatesAdmin() {
    const data = await this.resumeService.listTemplatesAdmin();
    return { success: true, data };
  }

  @Post('admin/templates/:code/toggle')
  async toggleTemplate(@Param('code') code: string) {
    const data = await this.resumeService.toggleTemplate(code);
    return { success: true, data };
  }

  @Post('admin/templates/generate')
  async generateTemplate(
    @CurrentUser() user: { id: string },
    @Body() body: { description: string },
  ) {
    if (!body.description?.trim()) {
      throw new BadRequestException('请描述你想要的模板风格');
    }
    const data = await this.resumeService.generateTemplate(user.id, body.description);
    return { success: true, data };
  }

  @Post('admin/templates/optimize')
  async optimizeTemplate(
    @CurrentUser() user: { id: string },
    @Body() body: { templateCode: string; instruction: string },
  ) {
    if (!body.templateCode?.trim()) {
      throw new BadRequestException('请指定模板代码');
    }
    if (!body.instruction?.trim()) {
      throw new BadRequestException('请描述优化要求');
    }
    const data = await this.resumeService.optimizeTemplate(
      user.id,
      body.templateCode,
      body.instruction,
    );
    return { success: true, data };
  }

  @Post('admin/templates/preview')
  async previewTemplate(
    @Body() body: { htmlTemplate: string; cssTemplate: string },
    @Res() res: import('express').Response,
  ) {
    const html = await this.resumeService.renderPreview(body.htmlTemplate, body.cssTemplate);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  }

  @Post('preview/markdown')
  async previewMarkdown(@Body() body: { markdown: string }) {
    if (!body.markdown?.trim()) {
      throw new BadRequestException('Markdown 内容不能为空');
    }
    const html = markdownToHtml(body.markdown);
    return { success: true, data: { html } };
  }

  @Post(':id/optimize-content')
  async optimizeContent(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
    @Body() body: { section: string; index: number | null; field: string; content: string },
  ) {
    if (!body.content?.trim()) {
      throw new BadRequestException('内容不能为空');
    }
    const data = await this.resumeService.optimizeContent(user.id, id, body);
    return { success: true, data };
  }

  // ── 简历预览 ──

  @Get(':id/preview')
  async preview(
    @Param('id') id: string,
    @Query('template') templateCode: string,
    @Res() res: import('express').Response,
  ) {
    const html = await this.resumeService.renderResume(id, templateCode || 'classic');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  }

  // ── 简历 CRUD ──

  @Get(':id')
  async getById(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    const data = await this.resumeService.getById(id, user.id);
    return { success: true, data };
  }

  @Post(':id/analyze')
  async analyze(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
    @Body() body: unknown,
  ) {
    const dto = analyzeSchema.parse(body);
    const data = await this.resumeService.analyze(user.id, id, dto.directionCode);
    return { success: true, data };
  }

  @Get(':id/analysis')
  async getAnalysis(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    const data = await this.resumeService.getAnalysis(user.id, id);
    return { success: true, data };
  }

  @Post(':id/apply-suggestion')
  async applySuggestion(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
    @Body() body: unknown,
  ) {
    const dto = applySuggestionSchema.parse(body);
    const data = await this.resumeService.applySuggestion(user.id, id, dto);
    return { success: true, data };
  }

  @Post(':id/reparse')
  async reparse(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    const data = await this.resumeService.reparse(user.id, id);
    return { success: true, data };
  }

  @Put(':id/data')
  async updateData(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
    @Body() body: unknown,
  ) {
    const dto = updateResumeDataSchema.parse(body);
    const data = await this.resumeService.updateData(id, user.id, dto);
    return { success: true, data };
  }

  @Delete(':id')
  async delete(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    const data = await this.resumeService.delete(id, user.id);
    return { success: true, data };
  }

  @Post(':id/avatar')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 2 * 1024 * 1024 } }))
  async uploadAvatar(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('请选择头像文件');
    }
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.mimetype)) {
      throw new BadRequestException('仅支持 JPG、PNG、WebP 格式');
    }
    const data = await this.resumeService.uploadAvatar(id, user.id, file);
    return { success: true, data };
  }

  @Delete(':id/avatar')
  async deleteAvatar(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    const data = await this.resumeService.deleteAvatar(id, user.id);
    return { success: true, data };
  }
}

import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  Inject,
} from '@nestjs/common';
import { AdminGuard } from '../admin/admin.guard';
import { InterviewService } from './interview.service';
import type {
  CreateDirectionDto,
  UpdateDirectionDto,
  CreateCategoryDto,
  UpdateCategoryDto,
  CreatePromptDto,
  UpdatePromptDto,
  CreateFollowupRuleDto,
  UpdateFollowupRuleDto,
  CreateToneRuleDto,
  UpdateToneRuleDto,
  UpdatePhaseConfigDto,
  CreateModelConfigDto,
  UpdateModelConfigDto,
  CreateSystemConfigDto,
  UpdateSystemConfigDto,
  CreateDirectionM02Dto,
  UpdateDirectionM02Dto,
  ReorderDirectionsDto,
  CreateKnowledgePointDto,
  UpdateKnowledgePointDto,
  ReorderKnowledgePointsDto,
  CreateModeDto,
  UpdateModeDto,
  UpdateModeDirectionsDto,
  CreateSystemPromptDto,
  UpdateSystemPromptDto,
  UpdatePromptDirectionsDto,
  PreviewPromptDto,
  CreateScoringRuleDto,
  UpdateScoringRuleDto,
  UpdateScoringRuleDirectionsDto,
  ScoringRuleListQueryDto,
} from './dto/interview.dto';

@Controller('interview/admin')
@UseGuards(AdminGuard)
export class InterviewAdminController {
  constructor(@Inject(InterviewService) private readonly interviewService: InterviewService) {}

  // ── 方向 ──
  @Get('directions')
  async listDirections() {
    return { success: true, data: await this.interviewService.listDirections() };
  }

  @Get('directions/:id')
  async getDirection(@Param('id') id: string) {
    return { success: true, data: await this.interviewService.getDirection(id) };
  }

  @Post('directions')
  async createDirection(@Body() dto: CreateDirectionDto) {
    return { success: true, data: await this.interviewService.createDirection(dto) };
  }

  @Put('directions/:id')
  async updateDirection(@Param('id') id: string, @Body() dto: UpdateDirectionDto) {
    return { success: true, data: await this.interviewService.updateDirection(id, dto) };
  }

  @Delete('directions/:id')
  async deleteDirection(@Param('id') id: string) {
    return { success: true, data: await this.interviewService.deleteDirection(id) };
  }

  @Post('directions/:id/toggle')
  async toggleDirection(@Param('id') id: string) {
    return { success: true, data: await this.interviewService.toggleDirection(id) };
  }

  // ── 分类 ──
  @Get('categories')
  async listCategories() {
    return { success: true, data: await this.interviewService.listCategories() };
  }

  @Post('categories')
  async createCategory(@Body() dto: CreateCategoryDto) {
    return { success: true, data: await this.interviewService.createCategory(dto) };
  }

  @Put('categories/:id')
  async updateCategory(@Param('id') id: string, @Body() dto: UpdateCategoryDto) {
    return { success: true, data: await this.interviewService.updateCategory(id, dto) };
  }

  @Delete('categories/:id')
  async deleteCategory(@Param('id') id: string) {
    return { success: true, data: await this.interviewService.deleteCategory(id) };
  }

  // ── 提示词 ──
  @Get('prompts')
  async listPrompts(@Query('type') type?: string) {
    return { success: true, data: await this.interviewService.listPrompts(type) };
  }

  @Get('prompts/:id')
  async getPrompt(@Param('id') id: string) {
    return { success: true, data: await this.interviewService.getPrompt(id) };
  }

  @Post('prompts')
  async createPrompt(@Body() dto: CreatePromptDto) {
    return { success: true, data: await this.interviewService.createPrompt(dto) };
  }

  @Put('prompts/:id')
  async updatePrompt(@Param('id') id: string, @Body() dto: UpdatePromptDto) {
    return { success: true, data: await this.interviewService.updatePrompt(id, dto) };
  }

  @Delete('prompts/:id')
  async deletePrompt(@Param('id') id: string) {
    return { success: true, data: await this.interviewService.deletePrompt(id) };
  }

  // ── 追问策略 ──
  @Get('followup-rules')
  async listFollowupRules() {
    return { success: true, data: await this.interviewService.listFollowupRules() };
  }

  @Post('followup-rules')
  async createFollowupRule(@Body() dto: CreateFollowupRuleDto) {
    return { success: true, data: await this.interviewService.createFollowupRule(dto) };
  }

  @Put('followup-rules/:id')
  async updateFollowupRule(@Param('id') id: string, @Body() dto: UpdateFollowupRuleDto) {
    return { success: true, data: await this.interviewService.updateFollowupRule(id, dto) };
  }

  @Delete('followup-rules/:id')
  async deleteFollowupRule(@Param('id') id: string) {
    return { success: true, data: await this.interviewService.deleteFollowupRule(id) };
  }

  // ── 语气规则 ──
  @Get('tone-rules')
  async listToneRules() {
    return { success: true, data: await this.interviewService.listToneRules() };
  }

  @Post('tone-rules')
  async createToneRule(@Body() dto: CreateToneRuleDto) {
    return { success: true, data: await this.interviewService.createToneRule(dto) };
  }

  @Put('tone-rules/:id')
  async updateToneRule(@Param('id') id: string, @Body() dto: UpdateToneRuleDto) {
    return { success: true, data: await this.interviewService.updateToneRule(id, dto) };
  }

  @Delete('tone-rules/:id')
  async deleteToneRule(@Param('id') id: string) {
    return { success: true, data: await this.interviewService.deleteToneRule(id) };
  }

  // ── 阶段配置 ──
  @Get('phase-configs')
  async listPhaseConfigs() {
    return { success: true, data: await this.interviewService.listPhaseConfigs() };
  }

  @Put('phase-configs/:id')
  async updatePhaseConfig(@Param('id') id: string, @Body() dto: UpdatePhaseConfigDto) {
    return { success: true, data: await this.interviewService.updatePhaseConfig(id, dto) };
  }

  // ── 模型配置 ──
  @Get('model-configs')
  async listModelConfigs() {
    return { success: true, data: await this.interviewService.listModelConfigs() };
  }

  @Post('model-configs')
  async createModelConfig(@Body() dto: CreateModelConfigDto) {
    return { success: true, data: await this.interviewService.createModelConfig(dto) };
  }

  @Put('model-configs/:id')
  async updateModelConfig(@Param('id') id: string, @Body() dto: UpdateModelConfigDto) {
    return { success: true, data: await this.interviewService.updateModelConfig(id, dto) };
  }

  @Delete('model-configs/:id')
  async deleteModelConfig(@Param('id') id: string) {
    return { success: true, data: await this.interviewService.deleteModelConfig(id) };
  }

  // ── 数据分析 ──
  @Get('analytics/overview')
  async getAnalyticsOverview() {
    return { success: true, data: await this.interviewService.getAnalyticsOverview() };
  }

  @Get('analytics/trend')
  async getAnalyticsTrend(@Query('period') period?: string) {
    return { success: true, data: await this.interviewService.getAnalyticsTrend(period) };
  }

  @Get('analytics/user/:id')
  async getAnalyticsUserDetail(@Param('id') id: string) {
    return { success: true, data: await this.interviewService.getAnalyticsUserDetail(id) };
  }

  // ── 系统配置 ──
  @Get('system-configs')
  async listSystemConfigs() {
    return { success: true, data: await this.interviewService.listSystemConfigs() };
  }

  @Post('system-configs')
  async createSystemConfig(@Body() dto: CreateSystemConfigDto) {
    return { success: true, data: await this.interviewService.createSystemConfig(dto) };
  }

  @Put('system-configs/:id')
  async updateSystemConfig(@Param('id') id: string, @Body() dto: UpdateSystemConfigDto) {
    return { success: true, data: await this.interviewService.updateSystemConfig(id, dto) };
  }

  @Delete('system-configs/:id')
  async deleteSystemConfig(@Param('id') id: string) {
    return { success: true, data: await this.interviewService.deleteSystemConfig(id) };
  }

  // ── M02 方向管理增强 ──

  @Post('directions/m02')
  async createDirectionM02(@Body() dto: CreateDirectionM02Dto) {
    return { success: true, data: await this.interviewService.createDirectionM02(dto) };
  }

  @Put('directions/:code/m02')
  async updateDirectionM02(@Param('code') code: string, @Body() dto: UpdateDirectionM02Dto) {
    return { success: true, data: await this.interviewService.updateDirectionM02(code, dto) };
  }

  @Delete('directions/:code/m02')
  async deleteDirectionM02(@Param('code') code: string) {
    return { success: true, data: await this.interviewService.deleteDirectionM02(code) };
  }

  @Put('directions/:code/toggle-m02')
  async toggleDirectionM02(@Param('code') code: string) {
    return { success: true, data: await this.interviewService.toggleDirectionM02(code) };
  }

  @Patch('directions/reorder')
  async reorderDirections(@Body() dto: ReorderDirectionsDto) {
    await this.interviewService.reorderDirections(dto);
    return { success: true };
  }

  // ── M02 知识点管理 ──

  @Get('directions/:code/knowledge-points')
  async getKnowledgePoints(@Param('code') code: string, @Query('category') category?: string) {
    return { success: true, data: await this.interviewService.getKnowledgePoints(code, category) };
  }

  @Post('directions/:code/knowledge-points')
  async createKnowledgePoint(@Param('code') code: string, @Body() dto: CreateKnowledgePointDto) {
    return { success: true, data: await this.interviewService.createKnowledgePoint(code, dto) };
  }

  @Put('directions/:code/knowledge-points/:id')
  async updateKnowledgePoint(@Param('id') id: string, @Body() dto: UpdateKnowledgePointDto) {
    return { success: true, data: await this.interviewService.updateKnowledgePoint(id, dto) };
  }

  @Delete('directions/:code/knowledge-points/:id')
  async deleteKnowledgePoint(@Param('id') id: string) {
    await this.interviewService.deleteKnowledgePoint(id);
    return { success: true };
  }

  @Patch('directions/:code/knowledge-points/reorder')
  async reorderKnowledgePoints(@Body() dto: ReorderKnowledgePointsDto) {
    await this.interviewService.reorderKnowledgePoints(dto);
    return { success: true };
  }

  // ── M03 面试模式 ──

  @Get('modes')
  async listModes(
    @Query('directionCode') directionCode?: string,
    @Query('status') status?: string,
  ) {
    return { success: true, data: await this.interviewService.listModes(directionCode, status) };
  }

  @Get('modes/:id')
  async getMode(@Param('id') id: string) {
    return { success: true, data: await this.interviewService.getMode(id) };
  }

  @Post('modes')
  async createMode(@Body() dto: CreateModeDto) {
    return { success: true, data: await this.interviewService.createMode(dto) };
  }

  @Put('modes/:id')
  async updateMode(@Param('id') id: string, @Body() dto: UpdateModeDto) {
    return { success: true, data: await this.interviewService.updateMode(id, dto) };
  }

  @Delete('modes/:id')
  async deleteMode(@Param('id') id: string) {
    return { success: true, data: await this.interviewService.deleteMode(id) };
  }

  @Put('modes/:id/directions')
  async updateModeDirections(@Param('id') id: string, @Body() dto: UpdateModeDirectionsDto) {
    return { success: true, data: await this.interviewService.updateModeDirections(id, dto) };
  }

  // ── M03 系统提示词 ──

  @Get('system-prompts')
  async listSystemPrompts(
    @Query('directionCode') directionCode?: string,
    @Query('status') status?: string,
  ) {
    return {
      success: true,
      data: await this.interviewService.listSystemPrompts(directionCode, status),
    };
  }

  @Get('system-prompts/:id')
  async getSystemPrompt(@Param('id') id: string) {
    return { success: true, data: await this.interviewService.getSystemPrompt(id) };
  }

  @Post('system-prompts')
  async createSystemPrompt(@Body() dto: CreateSystemPromptDto) {
    return { success: true, data: await this.interviewService.createSystemPrompt(dto) };
  }

  @Put('system-prompts/:id')
  async updateSystemPrompt(@Param('id') id: string, @Body() dto: UpdateSystemPromptDto) {
    return { success: true, data: await this.interviewService.updateSystemPrompt(id, dto) };
  }

  @Delete('system-prompts/:id')
  async deleteSystemPrompt(@Param('id') id: string) {
    return { success: true, data: await this.interviewService.deleteSystemPrompt(id) };
  }

  @Put('system-prompts/:id/directions')
  async updatePromptDirections(@Param('id') id: string, @Body() dto: UpdatePromptDirectionsDto) {
    return { success: true, data: await this.interviewService.updatePromptDirections(id, dto) };
  }

  @Post('system-prompts/:id/preview')
  async previewPrompt(@Param('id') id: string, @Body() dto: PreviewPromptDto) {
    return { success: true, data: await this.interviewService.previewPrompt(id, dto) };
  }

  // ── M04 评分规则 ──

  @Get('scoring-rules')
  async listScoringRules(@Query() query: ScoringRuleListQueryDto) {
    return { success: true, data: await this.interviewService.listScoringRules(query) };
  }

  @Get('scoring-rules/:id')
  async getScoringRule(@Param('id') id: string) {
    return { success: true, data: await this.interviewService.getScoringRule(id) };
  }

  @Post('scoring-rules')
  async createScoringRule(@Body() dto: CreateScoringRuleDto) {
    return { success: true, data: await this.interviewService.createScoringRule(dto) };
  }

  @Put('scoring-rules/:id')
  async updateScoringRule(@Param('id') id: string, @Body() dto: UpdateScoringRuleDto) {
    return { success: true, data: await this.interviewService.updateScoringRule(id, dto) };
  }

  @Delete('scoring-rules/:id')
  async deleteScoringRule(@Param('id') id: string) {
    await this.interviewService.deleteScoringRule(id);
    return { success: true };
  }

  @Put('scoring-rules/:id/directions')
  async updateScoringRuleDirections(
    @Param('id') id: string,
    @Body() dto: UpdateScoringRuleDirectionsDto,
  ) {
    await this.interviewService.updateScoringRuleDirections(id, dto);
    return { success: true };
  }
}

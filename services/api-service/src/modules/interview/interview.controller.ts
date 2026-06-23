import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  Res,
  Req,
  UseGuards,
  Inject,
  BadRequestException,
} from '@nestjs/common';
import type { Response, Request } from 'express';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { InterviewService } from './interview.service';
import { LoggerService } from '@fatnet-service/logger';
import { ServiceClient } from '@fatnet-service/http-client';
import { config } from '@fatnet/config';
import type {
  CreateSessionDto,
  ChatMessageDto,
  HistoryQueryDto,
  TrendQueryDto,
  DirectionListQueryDto,
  BindUserDirectionDto,
  UpdateUserDirectionDto,
  WrapupDto,
} from './dto/interview.dto';

const aiClient = new ServiceClient({
  baseURL: config.AI_SERVICE_URL,
  token: config.SERVICE_TOKEN,
  timeout: 120000,
});

@Controller('interview/session')
@UseGuards(AuthGuard)
export class InterviewController {
  constructor(
    @Inject(InterviewService) private readonly interviewService: InterviewService,
    @Inject(LoggerService) private readonly logger: LoggerService,
  ) {}

  @Post('create')
  async createSession(@CurrentUser() user: { id: string }, @Body() dto: CreateSessionDto) {
    const data = await this.interviewService.createSession(user.id, dto);
    return { success: true, data };
  }

  @Get(':id')
  async getSession(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    const data = await this.interviewService.getSession(id, user.id);
    return { success: true, data };
  }

  @Post(':id/start')
  async startSession(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    const data = await this.interviewService.startSession(id, user.id);
    return { success: true, data };
  }

  @Post(':id/pause')
  async pauseSession(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    const data = await this.interviewService.pauseSession(id, user.id);
    return { success: true, data };
  }

  @Post(':id/resume')
  async resumeSession(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    const data = await this.interviewService.resumeSession(id, user.id);
    return { success: true, data };
  }

  @Post(':id/end')
  async endSession(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    const data = await this.interviewService.endSession(id, user.id);
    return { success: true, data };
  }

  /**
   * M04: 结束面试 SSE 端点
   * 前端调用此端点发送 end_signal 到 AI Service，
   * 通过 SSE 接收 wrapup 事件并持久化评分数据
   */
  @Post(':id/end-chat')
  async endChat(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
    @Res() res: Response,
    @Req() req: Request,
  ) {
    const { chatRequest, session } = await this.interviewService.handleEndChat(id, user.id);

    // 设置 SSE 头
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    let clientDisconnected = false;
    req.on('close', () => {
      clientDisconnected = true;
    });

    let eventId = 0;
    const writeSSE = (data: object) => {
      eventId++;
      res.write(`id: ${eventId}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    writeSSE({ type: 'start' });

    let wrapupData: Record<string, unknown> | null = null;

    try {
      const stream = await aiClient.stream('/ai/interview/workflow/run', chatRequest);
      const reader = stream.getReader();
      const decoder = new TextDecoder();
      let currentEvent = '';
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done || clientDisconnected) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('event: ')) {
            currentEvent = line.slice(7).trim();
          } else if (line.startsWith('data: ') && currentEvent) {
            const data = line.slice(6);
            try {
              const parsed = JSON.parse(data);
              switch (currentEvent) {
                case 'wrapup':
                  wrapupData = parsed;
                  writeSSE({ type: 'wrapup', data: parsed });
                  break;
                case 'scoring':
                  writeSSE({ type: 'scoring', data: parsed });
                  break;
                case 'done':
                  break;
                case 'error':
                  writeSSE({ type: 'error', errorText: parsed.message || 'AI 服务错误' });
                  break;
              }
            } catch {
              /* skip invalid JSON */
            }
            currentEvent = '';
          }
        }
      }
    } catch (err) {
      this.logger.error('End chat stream error', {
        sessionId: id,
        error: err instanceof Error ? err.message : String(err),
      });
      writeSSE({ type: 'error', errorText: 'AI 服务不可用' });
    }

    writeSSE({ type: 'finish', finishReason: 'stop' });
    res.write('data: [DONE]\n\n');
    res.end();

    // 收到 wrapup 事件时，调用 wrapupSession 持久化评分数据
    if (wrapupData) {
      try {
        const endReason = (wrapupData.endReason as string) || 'user_ended';
        const validReasons = [
          'coverage_reached',
          'time_limit',
          'user_initiated',
          'user_ended',
          'max_rounds',
        ] as const;
        type ValidReason = (typeof validReasons)[number];
        const safeEndReason: ValidReason = validReasons.includes(endReason as ValidReason)
          ? (endReason as ValidReason)
          : 'user_ended';

        await this.interviewService.wrapupSession(id, {
          scores:
            (wrapupData.scores as Array<{
              knowledgePointId: string | null;
              dimension: string;
              score: number;
              feedback?: string | null;
            }>) || [],
          overallScore: (wrapupData.overallScore as number) || 0,
          topicsCovered: (wrapupData.topicsCovered as string[]) || [],
          topicsWeak: (wrapupData.topicsWeak as string[]) || [],
          endReason: safeEndReason,
        });
      } catch (err) {
        this.logger.error('Failed to wrapup session in endChat', {
          sessionId: id,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }
  }

  @Delete(':id')
  async deleteSession(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    await this.interviewService.deleteSession(user.id, id);
    return { success: true };
  }

  @Post(':id/wrapup')
  async wrapupSession(@Param('id') id: string, @Body() dto: WrapupDto) {
    const data = await this.interviewService.wrapupSession(id, dto);
    return { success: true, data };
  }

  @Post(':id/chat')
  async chat(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
    @Body() dto: ChatMessageDto,
    @Res() res: Response,
    @Req() req: Request,
  ) {
    if (!dto.content?.trim()) {
      throw new BadRequestException('消息内容不能为空');
    }

    const { chatRequest, userMessage, session } = await this.interviewService.handleChat(
      id,
      user.id,
      dto.content,
    );

    // 设置 SSE 头
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    let clientDisconnected = false;
    req.on('close', () => {
      clientDisconnected = true;
    });

    let fullContent = '';
    let wrapupData: Record<string, unknown> | null = null;
    let eventId = 0;
    const msgId = userMessage.id;

    const writeSSE = (data: object) => {
      eventId++;
      res.write(`id: ${eventId}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    // AI SDK 标准协议
    writeSSE({ type: 'start', messageId: msgId });
    writeSSE({ type: 'text-start', id: msgId });

    try {
      // 调用 AI Service Workflow V2 SSE 端点
      const stream = await aiClient.stream('/ai/interview/workflow/run', chatRequest);
      const reader = stream.getReader();
      const decoder = new TextDecoder();

      let currentEvent = '';
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done || clientDisconnected) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || ''; // 保留不完整的行

        for (const line of lines) {
          if (line.startsWith('event: ')) {
            currentEvent = line.slice(7).trim();
          } else if (line.startsWith('data: ') && currentEvent) {
            const data = line.slice(6);
            try {
              const parsed = JSON.parse(data);

              switch (currentEvent) {
                case 'message_delta':
                  // 流式增量文本
                  if (parsed.content) {
                    fullContent += parsed.content;
                    writeSSE({ type: 'text-delta', id: msgId, delta: parsed.content });
                  }
                  break;

                case 'message_end':
                  // 一条完整消息结束（可选：发送完整内容）
                  break;

                case 'scoring':
                  // 每题维度评分结果 — 转发给前端
                  writeSSE({ type: 'scoring', data: parsed });
                  break;

                case 'wrapup':
                  // 面试结束汇总数据
                  wrapupData = parsed;
                  writeSSE({ type: 'wrapup', data: parsed });
                  break;

                case 'done':
                  // SSE 流结束信号
                  break;

                case 'error':
                  writeSSE({ type: 'error', errorText: parsed.message || 'AI 服务错误' });
                  break;
              }
            } catch {
              // skip invalid JSON
            }
            currentEvent = '';
          }
        }
      }
    } catch (err) {
      this.logger.error('Interview chat stream error', {
        sessionId: id,
        error: err instanceof Error ? err.message : String(err),
      });
      writeSSE({
        type: 'error',
        errorText: err instanceof Error ? err.message : 'AI 服务不可用',
      });
    }

    // 结束 SSE
    writeSSE({ type: 'text-end', id: msgId });
    writeSSE({ type: 'finish', finishReason: 'stop' });
    res.write('data: [DONE]\n\n');
    res.end();

    // 保存 AI 消息
    if (fullContent?.trim()) {
      try {
        await this.interviewService.saveAiMessage(id, fullContent, null, session.currentRound);
      } catch (err) {
        this.logger.error('Failed to save AI message', {
          sessionId: id,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }

    // 收到 wrapup 事件时，调用 wrapupSession 持久化评分数据
    if (wrapupData) {
      try {
        const endReason = (wrapupData.endReason as string) || 'coverage_reached';
        const validReasons = [
          'coverage_reached',
          'time_limit',
          'user_initiated',
          'user_ended',
          'max_rounds',
        ] as const;
        type ValidReason = (typeof validReasons)[number];
        const safeEndReason: ValidReason = validReasons.includes(endReason as ValidReason)
          ? (endReason as ValidReason)
          : 'coverage_reached';

        await this.interviewService.wrapupSession(id, {
          scores:
            (wrapupData.scores as Array<{
              knowledgePointId: string | null;
              dimension: string;
              score: number;
              feedback?: string | null;
            }>) || [],
          overallScore: (wrapupData.overallScore as number) || 0,
          topicsCovered: (wrapupData.topicsCovered as string[]) || [],
          topicsWeak: (wrapupData.topicsWeak as string[]) || [],
          endReason: safeEndReason,
        });
      } catch (err) {
        this.logger.error('Failed to wrapup session', {
          sessionId: id,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }
  }
}

// ── Dashboard Controller ──

@Controller('interview')
@UseGuards(AuthGuard)
export class InterviewDashboardController {
  constructor(@Inject(InterviewService) private readonly interviewService: InterviewService) {}

  @Get('dashboard')
  async getDashboard(@CurrentUser() user: { id: string }) {
    const data = await this.interviewService.getDashboard(user.id);
    return { success: true, data };
  }

  @Get('dashboard/full')
  async getDashboardFull(
    @CurrentUser() user: { id: string },
    @Query('directionCode') directionCode?: string,
  ) {
    const data = await this.interviewService.getDashboardFull(user.id, directionCode);
    return { success: true, data };
  }

  @Get('directions')
  async getDirections(@CurrentUser() user: { id: string }) {
    const data = await this.interviewService.getDirections(user.id);
    return { success: true, data };
  }

  @Get('history')
  async getHistory(@CurrentUser() user: { id: string }, @Query() query: HistoryQueryDto) {
    const data = await this.interviewService.getHistory(user.id, query);
    return { success: true, data };
  }

  @Get('trend')
  async getTrend(@CurrentUser() user: { id: string }, @Query() query: TrendQueryDto) {
    const data = await this.interviewService.getTrend(user.id, query);
    return { success: true, data };
  }

  @Get('checkin')
  async getCheckinDays(
    @CurrentUser() user: { id: string },
    @Query('year') year: string,
    @Query('month') month: string,
  ) {
    const data = await this.interviewService.getCheckinDays(
      user.id,
      Number(year) || new Date().getFullYear(),
      Number(month) || new Date().getMonth() + 1,
    );
    return { success: true, data };
  }

  @Get('goal')
  async getGoal(@CurrentUser() user: { id: string }) {
    const data = await this.interviewService.getGoal(user.id);
    return { success: true, data };
  }

  @Put('goal')
  async upsertGoal(@CurrentUser() user: { id: string }, @Body() body: { targetDate: string }) {
    const data = await this.interviewService.upsertGoal(user.id, body.targetDate);
    return { success: true, data };
  }

  @Delete('goal')
  async deleteGoal(@CurrentUser() user: { id: string }) {
    await this.interviewService.deleteGoal(user.id);
    return { success: true };
  }

  @Post('direction/generate')
  async generateDirectionConfig(
    @CurrentUser() user: { id: string },
    @Body() body: { name: string; description: string; jdText?: string },
  ) {
    const data = await this.interviewService.generateDirectionConfig(
      user.id,
      body.name,
      body.description,
      body.jdText,
    );
    return { success: true, data };
  }

  @Post('direction/user')
  async createUserDirection(
    @CurrentUser() user: { id: string },
    @Body()
    body: {
      name: string;
      code: string;
      knowledgeMap: any;
      scoringDimensions: any;
      levelRules: any;
      description?: string;
    },
  ) {
    const data = await this.interviewService.createUserDirection(user.id, body);
    return { success: true, data };
  }

  @Delete('direction/user/:id')
  async deleteUserDirection(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    await this.interviewService.deleteUserDirection(user.id, id);
    return { success: true };
  }

  // ── M02 方向管理（用户端） ──

  @Get('direction/list')
  async getDirectionList(@Query() query: DirectionListQueryDto) {
    const data = await this.interviewService.getDirectionList(query);
    return { success: true, data };
  }

  @Get('direction/:code')
  async getDirectionDetail(@Param('code') code: string) {
    const data = await this.interviewService.getDirectionDetail(code);
    return { success: true, data };
  }

  // ── M02 用户方向绑定 ──

  @Get('user-directions')
  async getUserDirections(@CurrentUser() user: { id: string }) {
    const data = await this.interviewService.getUserDirections(user.id);
    return { success: true, data };
  }

  @Post('user-directions')
  async bindUserDirection(@CurrentUser() user: { id: string }, @Body() dto: BindUserDirectionDto) {
    const data = await this.interviewService.bindUserDirection(user.id, dto);
    return { success: true, data };
  }

  @Put('user-directions/:id')
  async updateUserDirection(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
    @Body() dto: UpdateUserDirectionDto,
  ) {
    const data = await this.interviewService.updateUserDirectionBind(user.id, id, dto);
    return { success: true, data };
  }

  @Delete('user-directions/:id')
  async removeUserDirection(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    await this.interviewService.removeUserDirection(user.id, id);
    return { success: true };
  }

  @Put('user-directions/:id/primary')
  async setPrimaryDirection(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    const data = await this.interviewService.setPrimaryDirection(user.id, id);
    return { success: true, data };
  }

  // ── M03 面试模式（用户端） ──

  @Get('modes')
  async listActiveModes(@Query('directionCode') directionCode?: string) {
    return { success: true, data: await this.interviewService.listActiveModes(directionCode) };
  }
}

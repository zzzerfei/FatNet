import { randomUUID } from 'crypto';
import {
  Controller,
  Get,
  Post,
  Delete,
  Patch,
  Param,
  Query,
  Body,
  Res,
  Req,
  UseGuards,
  Inject,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response, Request } from 'express';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { ChatService } from './chat.service';
import { MinioService } from './minio.service';
import { LoggerService } from '@fatnet-service/logger';
import { ServiceClient } from '@fatnet-service/http-client';
import { config } from '@fatnet/config';

const aiClient = new ServiceClient({
  baseURL: config.AI_SERVICE_URL,
  token: config.SERVICE_TOKEN,
  timeout: 30000,
});

@Controller('chat')
@UseGuards(AuthGuard)
export class ChatController {
  constructor(
    @Inject(ChatService) private readonly chatService: ChatService,
    @Inject(MinioService) private readonly minioService: MinioService,
    @Inject(LoggerService) private readonly logger: LoggerService,
  ) {}

  @Get('conversations')
  async listConversations(
    @CurrentUser() user: { id: string },
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const p = Math.max(1, parseInt(page || '1', 10) || 1);
    const ps = Math.min(100, Math.max(1, parseInt(pageSize || '20', 10) || 20));
    return {
      success: true,
      data: await this.chatService.listConversations(user.id, p, ps),
    };
  }

  @Get('conversations/:id')
  async getConversation(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    return {
      success: true,
      data: await this.chatService.getConversation(id, user.id),
    };
  }

  @Post('conversations')
  async createConversation(
    @CurrentUser() user: { id: string },
    @Body() body: { title?: string; modelConfigId?: string },
  ) {
    return {
      success: true,
      data: await this.chatService.createConversation(user.id, body.title, body.modelConfigId),
    };
  }

  @Delete('conversations/:id')
  async deleteConversation(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    await this.chatService.deleteConversation(id, user.id);
    return { success: true, data: null };
  }

  @Get('conversations/:id/messages')
  async getMessages(
    @Param('id') id: string,
    @Query('cursor') cursor: string | undefined,
    @CurrentUser() user: { id: string },
  ) {
    return {
      success: true,
      data: await this.chatService.getMessages(id, user.id, cursor),
    };
  }

  @Get('available-models')
  async getAvailableModels(@CurrentUser() user: { id: string }) {
    return {
      success: true,
      data: await this.chatService.getAvailableModels(user.id),
    };
  }

  @Get('search')
  async searchMessages(
    @CurrentUser() user: { id: string },
    @Query('q') q: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    if (!q?.trim()) {
      return { success: true, data: { items: [], total: 0, page: 1, pageSize: 20, totalPages: 0 } };
    }
    const p = Math.max(1, parseInt(page || '1', 10) || 1);
    const ps = Math.min(50, Math.max(1, parseInt(pageSize || '20', 10) || 20));
    return {
      success: true,
      data: await this.chatService.searchMessages(user.id, q.trim(), p, ps),
    };
  }

  @Patch('messages/:id')
  async editMessage(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
    @Body() body: { content: string; modelConfigId?: string; conversationId?: string },
  ) {
    return {
      success: true,
      data: await this.chatService.editMessage(
        id,
        user.id,
        body.content,
        body.modelConfigId,
        body.conversationId,
      ),
    };
  }

  @Delete('messages/:id')
  async deleteMessage(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    await this.chatService.deleteMessage(id, user.id);
    return { success: true };
  }

  @Patch('conversations/:id')
  async updateConversationTitle(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
    @Body() body: { title: string },
  ) {
    return {
      success: true,
      data: await this.chatService.updateConversationTitle(id, user.id, body.title),
    };
  }

  @Patch('conversations/:id/pin')
  async togglePin(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    return {
      success: true,
      data: await this.chatService.togglePin(id, user.id),
    };
  }

  // ── 提示词美化 ──
  @Post('beautify')
  async beautify(
    @CurrentUser() _user: { id: string },
    @Body() body: { text: string; conversationId?: string },
  ) {
    if (!body.text?.trim()) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: '请输入文本' });
    }
    const result = await this.chatService.beautify(body.text, body.conversationId);
    return { success: true, data: result };
  }

  // ── 文件上传 ──
  private static readonly ALLOWED_TYPES = [
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/gif',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
  ];

  private static readonly MAX_SIZES: Record<string, number> = {
    image: 10 * 1024 * 1024,
    document: 20 * 1024 * 1024,
    text: 5 * 1024 * 1024,
  };

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: '请选择文件' });
    }

    if (!ChatController.ALLOWED_TYPES.includes(file.mimetype)) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: '不支持的文件类型' });
    }

    const category = file.mimetype.startsWith('image/')
      ? 'image'
      : file.mimetype.includes('pdf') || file.mimetype.includes('word')
        ? 'document'
        : 'text';
    const maxSize = ChatController.MAX_SIZES[category];
    if (file.size > maxSize) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: `文件大小超过 ${maxSize / 1024 / 1024}MB 限制`,
      });
    }

    // Multer 对中文文件名使用 Latin-1 编码，需重新解码为 UTF-8
    const fileName = Buffer.from(file.originalname, 'latin1').toString('utf8');
    const ext = fileName.split('.').pop() || 'bin';
    const key = `${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`;

    try {
      const url = await this.minioService.upload(file.buffer, key, file.mimetype);
      return {
        success: true,
        data: { url, fileName, fileType: file.mimetype, fileSize: file.size },
      };
    } catch (err) {
      this.logger.warn('File upload failed', { error: String(err) });
      throw new BadRequestException({
        code: 'SERVICE_UNAVAILABLE',
        message: '文件上传失败，请稍后重试',
      });
    }
  }

  // ── 文件预览（OCR/解析） ──
  @Post('preview')
  async previewFile(@Body() body: { fileUrl: string; fileType: string }) {
    if (!body.fileUrl || !body.fileType) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: '缺少 fileUrl 或 fileType',
      });
    }

    try {
      const result = await aiClient.post<{ text: string; pages?: number }>('/parse-file', {
        file_url: body.fileUrl,
        file_type: body.fileType,
      });
      return { success: true, data: result ?? { text: '' } };
    } catch (err) {
      this.logger.warn('File preview failed', { error: String(err) });
      throw new BadRequestException({
        code: 'SERVICE_UNAVAILABLE',
        message: '文件解析失败，请稍后重试',
      });
    }
  }

  @Post('stream')
  async streamChat(
    @CurrentUser() user: { id: string },
    @Body()
    body: {
      messages: { role: string; content?: string; parts?: { type: string; text?: string }[] }[];
      conversationId?: string | null;
      modelConfigId?: string;
      promptKey?: string;
      attachments?: { url: string; fileName: string; fileType: string; fileSize: number }[];
    },
    @Res() res: Response,
    @Req() req: Request,
  ) {
    // ── 输入校验 ──
    const MAX_CONTENT_LENGTH = 10000;
    const MAX_MESSAGES = 50;

    const lastMsg = body.messages?.[body.messages.length - 1];
    const userContent =
      lastMsg?.content ??
      lastMsg?.parts
        ?.filter((p: any) => p.type === 'text')
        .map((p: any) => p.text)
        .join('') ??
      '';

    if (userContent.length > MAX_CONTENT_LENGTH) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: `消息过长，最多支持 ${MAX_CONTENT_LENGTH} 字符`,
        },
      });
      return;
    }

    if (body.messages && body.messages.length > MAX_MESSAGES) {
      res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: `消息数量超限，最多 ${MAX_MESSAGES} 条` },
      });
      return;
    }

    this.logger.info('[ChatController] streamChat request', {
      conversationId: body.conversationId,
      messageCount: body.messages?.length ?? 0,
      hasAttachments: !!body.attachments?.length,
      attachmentCount: body.attachments?.length ?? 0,
      modelConfigId: body.modelConfigId,
      promptKey: body.promptKey,
    });

    const abortController = new AbortController();
    let stream: ReadableStream<Uint8Array>;
    let convId: string | null = body.conversationId || null;
    let contextInfo: {
      trimmed: boolean;
      trimmedCount: number;
      summaryExists: boolean;
      estimatedTokens: number;
      maxInputTokens: number;
    } | null = null;
    let modelName = '';
    try {
      const result = await this.chatService.streamChat(
        user.id,
        convId,
        userContent,
        body.modelConfigId,
        body.promptKey,
        body.attachments,
        abortController.signal,
      );
      stream = result.stream;
      convId = result.conversationId;
      contextInfo = result.contextInfo ?? null;
      modelName = result.modelName;
    } catch (err) {
      const message = err instanceof Error ? err.message : '未知错误';
      const isNotFound = err instanceof NotFoundException;
      this.logger.error('[ChatController.streamChat] streamChat failed', { error: message });
      if (!res.headersSent) {
        res.status(isNotFound ? 401 : 503).json({
          success: false,
          error: {
            code: isNotFound ? 'AUTH_ERROR' : 'SERVICE_UNAVAILABLE',
            message: isNotFound ? `模型配置不可用: ${message}` : `AI 服务不可用: ${message}`,
          },
        });
      }
      return;
    }

    let clientDisconnected = false;
    req.on('close', () => {
      clientDisconnected = true;
      abortController.abort();
      this.logger.info('[ChatController] Client disconnected, aborting upstream');
    });

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.setHeader('X-Conversation-Id', convId);
    res.flushHeaders();

    const reader = stream.getReader();
    let fullContent = '';
    let fullReasoning = '';
    let streamError: string | null = null;
    let streamErrorCode: string | null = null;
    let streamUsage: Record<string, unknown> | null = null;
    let reasoningStarted = false;
    let eventId = 0;
    const msgId = randomUUID();
    const reasoningId = randomUUID();

    // 辅助函数：写入带递增 event id 的 SSE 事件
    const writeSSE = (data: object) => {
      eventId++;
      res.write(`id: ${eventId}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    // ── 写 AI SDK 标准协议开头的 chunks ──
    // modelName 通过 messageMetadata 传递，AI SDK 会存入 UIMessage.metadata
    // conversationId 用于前端更新 URL（新对话时前端不知道 ID）
    writeSSE({
      type: 'start',
      messageId: msgId,
      messageMetadata: { modelName, conversationId: convId },
    });
    writeSSE({ type: 'text-start', id: msgId });

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done || clientDisconnected) break;

        const text = new TextDecoder().decode(value);
        const lines = text.split('\n');
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') continue;
            try {
              const chunk = JSON.parse(data);
              if (chunk.type === 'text' && chunk.content) {
                fullContent += chunk.content;
                writeSSE({
                  type: 'text-delta',
                  id: msgId,
                  delta: chunk.content,
                });
              } else if (chunk.type === 'reasoning' && chunk.content) {
                // 首次收到 reasoning，先发 reasoning-start
                if (!reasoningStarted) {
                  reasoningStarted = true;
                  writeSSE({
                    type: 'reasoning-start',
                    id: reasoningId,
                  });
                }
                fullReasoning += chunk.content;
                writeSSE({
                  type: 'reasoning-delta',
                  id: reasoningId,
                  delta: chunk.content,
                });
              } else if (chunk.type === 'error') {
                streamError = chunk.message || 'AI 服务错误';
                streamErrorCode = chunk.code || null;
              } else if (chunk.type === 'usage') {
                streamUsage = chunk.usage || null;
              }
            } catch {
              // skip invalid JSON
            }
          }
        }
      }
    } catch (err) {
      streamError = err instanceof Error ? err.message : '流式读取错误';
    } finally {
      reader.releaseLock();

      // ── 写 AI SDK 标准协议收尾的 chunks ──
      // 如果有 reasoning，先发 reasoning-end
      if (reasoningStarted) {
        writeSSE({
          type: 'reasoning-end',
          id: reasoningId,
        });
      }

      writeSSE({ type: 'text-end', id: msgId });

      if (streamError) {
        // 将错误码嵌入 errorText，格式: [CODE] message，方便前端提取
        const errorText = streamErrorCode ? `[${streamErrorCode}] ${streamError}` : streamError;
        writeSSE({ type: 'error', errorText });
      }

      writeSSE({
        type: 'finish',
        finishReason: streamError ? 'error' : 'stop',
        ...(streamUsage ? { messageMetadata: { usage: streamUsage } } : {}),
      });

      res.write('data: [DONE]\n\n');
      res.end();
    }

    if (fullContent?.trim() && convId) {
      try {
        await this.chatService.saveAssistantMessage(
          convId,
          fullContent,
          fullReasoning || undefined,
          modelName || undefined,
        );
        await this.chatService.tryGenerateTitle(convId, userContent);
      } catch {
        // log but don't fail the stream
      }

      // 上下文裁剪后，异步生成摘要
      if (contextInfo?.trimmed && !contextInfo.summaryExists) {
        this.chatService.scheduleSummary(convId).catch(() => {});
      }
    } else if (!fullContent?.trim() && convId && !streamError) {
      // 流式输出为空且无错误 → 保存一条提示消息，避免用户看到空白回复
      try {
        await this.chatService.saveAssistantMessage(
          convId,
          '（AI 未返回有效内容，请重试）',
          undefined,
          modelName || undefined,
        );
      } catch {
        // ignore
      }
    }
  }
}

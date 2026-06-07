import {
  Injectable,
  Inject,
  NotFoundException,
  ServiceUnavailableException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '@fatnet-service/prisma';
import { ServiceClient } from '@fatnet-service/http-client';
import { config } from '@fatnet/config';
import Redis from 'ioredis';
import { CryptoService } from '../model/crypto.service';
import { ModelService } from '../model/model.service';
import { PromptService } from '../prompt/prompt.service';
import { ChatConfigService } from '../admin/chat-config.service';
import { LoggerService } from '@fatnet-service/logger';
import { PROMPT_KEYS } from '@fatnet/shared-schemas';
import { MinioService } from './minio.service';
import { trimContext, estimateTokens } from './context';
import type { ContextInfo } from './context';

// 流式调用（聊天）用较短超时，常规调用（PDF解析/美化）用较长超时
const aiStreamClient = new ServiceClient({
  baseURL: config.AI_SERVICE_URL,
  token: config.SERVICE_TOKEN,
  timeout: 15000,
});

const aiClient = new ServiceClient({
  baseURL: config.AI_SERVICE_URL,
  token: config.SERVICE_TOKEN,
  timeout: 60000,
});

@Injectable()
export class ChatService {
  private readonly redis: Redis | null;

  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(CryptoService) private readonly crypto: CryptoService,
    @Inject(ModelService) private readonly modelService: ModelService,
    @Inject(PromptService) private readonly promptService: PromptService,
    @Inject(LoggerService) private readonly logger: LoggerService,
    @Inject(MinioService) private readonly minioService: MinioService,
    @Inject(ChatConfigService) private readonly chatConfigService: ChatConfigService,
  ) {
    this.redis = config.REDIS_URL ? new Redis(config.REDIS_URL) : null;
  }

  async listConversations(userId: string, page: number, pageSize: number) {
    const [items, total] = await Promise.all([
      this.prisma.conversation.findMany({
        where: { userId },
        orderBy: [{ pinned: 'desc' }, { updatedAt: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          messages: {
            orderBy: { createdAt: 'asc' },
            take: 1,
          },
        },
      }),
      this.prisma.conversation.count({ where: { userId } }),
    ]);

    return {
      items: items.map((conv) => ({
        id: conv.id,
        title: conv.title,
        userId: conv.userId,
        modelConfigId: conv.modelConfigId,
        pinned: conv.pinned,
        createdAt: conv.createdAt.toISOString(),
        updatedAt: conv.updatedAt.toISOString(),
        lastMessage: conv.messages.length > 0 ? conv.messages[0].content.slice(0, 50) : null,
      })),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async deleteMessage(messageId: string, userId: string) {
    const msg = await this.prisma.message.findUnique({
      where: { id: messageId },
      include: { conversation: { select: { userId: true } } },
    });
    if (!msg || msg.conversation.userId !== userId) {
      throw new NotFoundException({ code: 'CONVERSATION_NOT_FOUND', message: '消息不存在' });
    }
    await this.prisma.message.delete({ where: { id: messageId } });
  }

  async getConversation(id: string, userId: string) {
    const conv = await this.prisma.conversation.findFirst({
      where: { id, userId },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
    if (!conv) {
      throw new NotFoundException({
        code: 'CONVERSATION_NOT_FOUND',
        message: '会话不存在',
      });
    }
    return {
      ...conv,
      createdAt: conv.createdAt.toISOString(),
      updatedAt: conv.updatedAt.toISOString(),
      messages: conv.messages.map((msg) => ({
        ...msg,
        createdAt: msg.createdAt.toISOString(),
      })),
    };
  }

  async createConversation(userId: string, title?: string, modelConfigId?: string) {
    return this.prisma.conversation.create({
      data: {
        title: title || '新对话',
        userId,
        modelConfigId: modelConfigId || undefined,
      },
    });
  }

  async deleteConversation(id: string, userId: string) {
    const conv = await this.prisma.conversation.findFirst({
      where: { id, userId },
    });
    if (!conv) {
      throw new NotFoundException({
        code: 'CONVERSATION_NOT_FOUND',
        message: '会话不存在',
      });
    }
    await this.prisma.conversation.delete({ where: { id } });
  }

  async searchMessages(userId: string, query: string, page = 1, pageSize = 20) {
    const where = {
      conversation: { userId },
      content: { contains: query, mode: 'insensitive' as const },
    };

    const [items, total] = await Promise.all([
      this.prisma.message.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          conversation: {
            select: { id: true, title: true },
          },
        },
      }),
      this.prisma.message.count({ where }),
    ]);

    return {
      items: items.map((msg) => ({
        id: msg.id,
        role: msg.role,
        content: msg.content,
        createdAt: msg.createdAt.toISOString(),
        conversationId: msg.conversationId,
        conversationTitle: msg.conversation.title,
      })),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async getAvailableModels(userId: string) {
    const [systemModels, personalModels] = await Promise.all([
      this.prisma.modelConfig.findMany({
        where: { isActive: true },
        orderBy: { createdAt: 'desc' },
        select: { id: true, provider: true, modelName: true, supportsVision: true },
      }),
      this.prisma.userModelConfig.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          provider: true,
          modelName: true,
          label: true,
          isActive: true,
          supportsVision: true,
          isDefault: true,
        },
      }),
    ]);

    return {
      system: systemModels.map((m) => ({
        id: m.id,
        provider: m.provider,
        modelName: m.modelName,
        source: 'system' as const,
        supportsVision: m.supportsVision === true,
      })),
      personal: personalModels.map((m) => ({
        id: m.id,
        provider: m.provider,
        modelName: m.modelName,
        source: 'personal' as const,
        displayName: m.label || m.modelName,
        isConfigured: true,
        supportsVision: m.supportsVision === true,
        isDefault: m.isDefault === true,
      })),
    };
  }

  async getMessages(conversationId: string, userId: string, cursor?: string) {
    const conv = await this.prisma.conversation.findFirst({
      where: { id: conversationId, userId },
    });
    if (!conv) {
      throw new NotFoundException({
        code: 'CONVERSATION_NOT_FOUND',
        message: '会话不存在',
      });
    }

    const take = 50;
    const where: Record<string, unknown> = { conversationId };
    if (cursor) {
      where.createdAt = { lt: new Date(cursor) };
    }

    const messages = await this.prisma.message.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: take + 1,
    });

    const hasMore = messages.length > take;
    const items = messages.slice(0, take).reverse();

    return {
      items: items.map((msg) => ({
        ...msg,
        createdAt: msg.createdAt.toISOString(),
      })),
      cursor: items.length > 0 ? items[0].createdAt.toISOString() : null,
      hasMore,
    };
  }

  /**
   * 内容安全过滤：调用 ai-service 检测敏感内容
   * @returns true 表示应拦截
   */
  private async checkContentSafety(content: string, promptKey: string): Promise<boolean> {
    try {
      const prompt = await this.promptService.getByKey(promptKey);
      if (!prompt) {
        this.logger.warn('Content filter prompt not found', { promptKey });
        return false; // 无过滤模板时放行
      }

      const result = await aiClient.post<{ content?: string }>('/chat/complete', {
        model_config_data: null, // ai-service 将使用默认模型
        messages: [
          { role: 'system', content: prompt.content },
          {
            role: 'user',
            content: `判断以下内容是否包含敏感、非法或危险信息，只回复"安全"或"不安全"：\n\n${content}`,
          },
        ],
      });

      const response = (result.content ?? '').trim();
      const isUnsafe = response.includes('不安全');
      if (isUnsafe) {
        this.logger.info('Content blocked by safety filter', { promptKey });
      }
      return isUnsafe;
    } catch (err) {
      this.logger.warn('Content safety check failed, allowing content', {
        error: err instanceof Error ? err.message : String(err),
      });
      return false; // 过滤服务异常时放行，避免阻塞正常聊天
    }
  }

  /** 关键词即时过滤（零延迟，同步执行） */
  private checkContentKeywords(content: string): boolean {
    // 基础敏感关键词列表，可根据业务扩展
    const blockedKeywords = [
      '制造炸弹',
      '制造毒品',
      '自杀方法',
      '杀人方法',
      '儿童色情',
      '恐怖袭击计划',
    ];
    const lower = content.toLowerCase();
    return blockedKeywords.some((kw) => lower.includes(kw));
  }

  /** LLM 异步审计（不阻塞流式响应，命中时记录日志） */
  private async auditContentAsync(content: string, promptKey: string): Promise<void> {
    try {
      const isUnsafe = await this.checkContentSafety(content, promptKey);
      if (isUnsafe) {
        this.logger.warn('LLM audit flagged content (stream already started)', { promptKey });
        // 可扩展：记录到审计日志表、通知管理员等
      }
    } catch {
      // 审计失败不影响用户
    }
  }

  /**
   * PII 脱敏：替换用户输入中的手机号、身份证号、银行卡号
   */
  private sanitizePII(text: string): string {
    let sanitized = text;
    // 身份证号 (18位) — 必须先于手机号，避免手机号正则误匹配
    sanitized = sanitized.replace(/\b\d{17}[\dXx]\b/g, '[已隐藏]');
    // 手机号 (11位，1开头) — 用 \b 避免匹配身份证中的数字段
    sanitized = sanitized.replace(/\b1[3-9]\d{9}\b/g, '[已隐藏]');
    // 银行卡号 (16-19位)
    sanitized = sanitized.replace(/\b\d{16,19}\b/g, '[已隐藏]');
    return sanitized;
  }

  async streamChat(
    userId: string,
    conversationId: string | null,
    content: string,
    modelConfigId?: string,
    promptKey?: string,
    attachments?: { url: string; fileName: string; fileType: string; fileSize: number }[],
    signal?: AbortSignal,
  ): Promise<{
    stream: ReadableStream<Uint8Array>;
    conversationId: string;
    contextInfo: ContextInfo;
    modelName: string;
  }> {
    // ── PII 脱敏 ──
    content = this.sanitizePII(content);

    // ── 内容安全过滤（关键词即时拦截 + LLM 异步审计） ──
    const chatConfig = await this.chatConfigService.get();
    if (chatConfig.contentFilter.enabled) {
      // 1. 关键词即时过滤（零延迟）
      const keywordBlocked = this.checkContentKeywords(content);
      if (keywordBlocked) {
        throw new ForbiddenException({
          code: 'CONTENT_BLOCKED',
          message: '输入内容包含敏感信息，请修改后重试',
        });
      }
      // 2. LLM 异步审计（不阻塞流式响应，命中时记录日志）
      this.auditContentAsync(content, chatConfig.contentFilter.promptKey).catch(() => {});
    }

    let convId = conversationId;

    if (!convId) {
      const defaultModelId = modelConfigId || undefined;
      const conv = await this.prisma.conversation.create({
        data: {
          title: content.slice(0, 30),
          userId,
          modelConfigId: defaultModelId,
        },
      });
      convId = conv.id;
    }

    // ── 检测是否为重新生成 ──
    // 如果最后一条用户消息的内容与本次请求相同，则跳过保存（避免重复）
    // 同时删除旧的 assistant 回复（将被替换）
    const lastUserMsg = await this.prisma.message.findFirst({
      where: { conversationId: convId, role: 'user' },
      orderBy: { createdAt: 'desc' },
    });
    const isRegenerate = lastUserMsg && lastUserMsg.content === content;

    if (isRegenerate) {
      // 删除该用户消息之后的所有 assistant 回复（将被新的流替换）
      await this.prisma.message.deleteMany({
        where: {
          conversationId: convId,
          role: 'assistant',
          createdAt: { gt: lastUserMsg.createdAt },
        },
      });
    } else {
      // 正常发送：保存用户消息
      const userMsgModelId = modelConfigId || null;
      await this.prisma.message.create({
        data: {
          conversationId: convId,
          role: 'user',
          content,
          attachments: attachments?.length ? attachments : undefined,
          modelConfigId: userMsgModelId,
        },
      });
    }

    const conv = await this.prisma.conversation.findFirst({
      where: { id: convId, userId },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });

    if (!conv) {
      throw new NotFoundException({
        code: 'CONVERSATION_NOT_FOUND',
        message: '会话不存在',
      });
    }

    const effectiveModelId = modelConfigId || conv.modelConfigId;
    let modelConfig = null;

    if (effectiveModelId) {
      modelConfig = await this.prisma.modelConfig.findUnique({
        where: { id: effectiveModelId },
      });
      if (!modelConfig) {
        const userConfig = await this.prisma.userModelConfig.findFirst({
          where: { id: effectiveModelId, userId },
        });
        if (userConfig) {
          modelConfig = {
            id: userConfig.id,
            provider: userConfig.provider,
            apiKeyEnc: userConfig.apiKeyEnc,
            baseUrl: userConfig.baseUrl,
            modelName: userConfig.modelName,
          } as typeof conv.modelConfig;
        }
      }
    }

    if (!modelConfig) {
      const systemModels = await this.modelService.getActiveModels();
      if (systemModels.length > 0) {
        modelConfig = await this.prisma.modelConfig.findUnique({
          where: { id: systemModels[0].id },
        });
      }
    }

    if (!modelConfig) {
      throw new NotFoundException({
        code: 'CONVERSATION_NOT_FOUND',
        message: '没有可用的模型配置',
      });
    }

    const apiKey = this.crypto.decrypt(modelConfig.apiKeyEnc);

    let promptTemplate: string | undefined;
    if (promptKey) {
      const pt = await this.promptService.getByKey(promptKey);
      if (pt) {
        const variables = pt.variables as Array<{ name: string }> | undefined;
        if (variables && variables.length > 0) {
          // 角色提示词包含变量 → 用用户输入替换
          promptTemplate = this.promptService.resolveTemplate(pt.content, { user_input: content });
        } else {
          promptTemplate = pt.content;
        }
        this.logger.info('Role prompt resolved', {
          promptKey,
          contentLength: pt.content.length,
          contentPreview: pt.content.slice(0, 80),
          hasVariables: !!(variables && variables.length > 0),
        });
      } else {
        this.logger.warn('Role prompt not found in registry', { promptKey });
      }
    }

    const rawMessages = conv.messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    // ── 多模态处理：图片附件 + Vision 模型 → 组装多模态 content ──
    const supportsVision = (modelConfig as any).supportsVision === true;
    const imageAttachments = (attachments ?? []).filter((a) => a.fileType.startsWith('image/'));
    const documentAttachments = (attachments ?? []).filter((a) => !a.fileType.startsWith('image/'));

    // 日志：附件接收情况
    this.logger.info('Attachments received', {
      conversationId: convId,
      totalAttachments: (attachments ?? []).length,
      imageCount: imageAttachments.length,
      documentCount: documentAttachments.length,
      supportsVision,
      modelName: modelConfig.modelName,
      imageUrls: imageAttachments.map((a) => a.url),
    });

    if (imageAttachments.length > 0) {
      if (supportsVision) {
        // Vision 模型：组装多模态 content
        const lastMsg = rawMessages[rawMessages.length - 1];
        if (lastMsg && lastMsg.role === 'user') {
          const multimodalContent = [
            { type: 'text', text: content },
            ...imageAttachments.map((img) => ({
              type: 'image_url',
              image_url: { url: img.url },
            })),
          ];
          (lastMsg as any).content = multimodalContent;
          this.logger.info('Vision model multimodal content assembled', {
            conversationId: convId,
            textLength: content.length,
            imageCount: imageAttachments.length,
            contentParts: multimodalContent.map((c: any) => c.type),
          });
        } else {
          this.logger.warn('No user message found for multimodal assembly', {
            conversationId: convId,
            lastMsgRole: lastMsg?.role,
          });
        }
      } else {
        // 非 Vision 模型：前端已拦截图片发送，此处仅作防御性日志
        this.logger.warn('Non-vision model received image — blocked at frontend, falling through', {
          conversationId: convId,
          model: modelConfig.modelName,
          imageAttachments: imageAttachments.map((a) => ({ url: a.url, name: a.fileName })),
        });
      }
    }

    if (documentAttachments.length > 0) {
      this.logger.info('Processing document attachments', {
        conversationId: convId,
        documents: documentAttachments.map((a) => ({
          url: a.url,
          name: a.fileName,
          type: a.fileType,
        })),
      });

      const MAX_PARSED_LENGTH = 8000;
      const parsedTexts: string[] = [];

      for (const doc of documentAttachments) {
        try {
          // 使用 presigned URL，确保 ai-service 可以访问 MinIO 中的文件
          const signedUrl = await this.minioService.getSignedUrlFromUrl(doc.url);
          const result = await aiClient.post<{ text: string }>('/parse-file', {
            file_url: signedUrl,
            file_type: doc.fileType,
          });
          if (result?.text) {
            const truncated =
              result.text.length > MAX_PARSED_LENGTH
                ? result.text.slice(0, MAX_PARSED_LENGTH)
                : result.text;
            parsedTexts.push(truncated);
            this.logger.info('Document parsed successfully', {
              conversationId: convId,
              fileName: doc.fileName,
              parsedLength: result.text.length,
              truncated: result.text.length > MAX_PARSED_LENGTH,
            });
          }
        } catch (err) {
          this.logger.warn('Document parse failed, proceeding without context', {
            conversationId: convId,
            fileName: doc.fileName,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }

      if (parsedTexts.length > 0) {
        const lastMsg = rawMessages[rawMessages.length - 1];
        if (lastMsg && lastMsg.role === 'user') {
          const docContext = parsedTexts.join('\n---\n');
          const originalContent = typeof lastMsg.content === 'string' ? lastMsg.content : content;
          const hasUserText = originalContent.trim().length > 0;
          (lastMsg as any).content = hasUserText
            ? `[文档内容]\n${docContext}\n\n用户问题：${originalContent}`
            : `[文档内容]\n${docContext}`;
          this.logger.info('Document context injected', {
            conversationId: convId,
            documentCount: parsedTexts.length,
            totalLength: docContext.length,
          });
        }
      }
    }

    // ── 上下文裁剪 ──
    const { messages, contextInfo } = trimContext(
      rawMessages,
      conv.summary ?? null,
      modelConfig.provider,
      modelConfig.modelName,
      (modelConfig as any).contextTokens ?? null,
    );

    if (contextInfo.trimmed) {
      this.logger.info('Context trimmed', {
        conversationId: convId,
        original: rawMessages.length,
        trimmed: contextInfo.trimmedCount,
        estimatedTokens: contextInfo.estimatedTokens,
        maxInputTokens: contextInfo.maxInputTokens,
      });
    }

    const body = {
      model_config_data: {
        provider: modelConfig.provider,
        api_key: apiKey,
        base_url: modelConfig.baseUrl,
        model_name: modelConfig.modelName,
      },
      messages,
      prompt_template: promptTemplate,
    };

    // 日志：最终发送给 AI 服务的消息结构
    const finalUserMsg = messages.filter((m: any) => m.role === 'user').pop() as any;
    this.logger.info('Sending to AI service', {
      conversationId: convId,
      messageCount: messages.length,
      hasRolePrompt: !!promptTemplate,
      rolePromptLength: promptTemplate?.length ?? 0,
      rolePromptFull: promptTemplate ?? '(none)',
      lastUserContentType: Array.isArray(finalUserMsg?.content) ? 'multimodal' : 'text',
      lastUserContentParts: Array.isArray(finalUserMsg?.content)
        ? finalUserMsg.content.map((p: any) => p.type)
        : 'text',
    });

    this.logger.info('Starting AI stream', { conversationId: convId });

    const stream = await aiStreamClient.stream('/chat/stream', body, signal);

    return { stream, conversationId: convId, contextInfo, modelName: modelConfig.modelName };
  }

  /**
   * 美化提示词：根据 ChatConfig 获取 beautifier 提示词，调用 LLM 优化输入文本
   */
  async beautify(text: string, conversationId?: string): Promise<{ beautified: string }> {
    // 读 ChatConfig，检查功能是否启用
    const chatConfig = await this.chatConfigService.get();
    const beautifierConfig = chatConfig.beautifier;

    if (!beautifierConfig.enabled) {
      throw new ServiceUnavailableException({
        code: 'SERVICE_UNAVAILABLE',
        message: '提示词美化功能未启用',
      });
    }

    // 获取 beautifier 提示词 key（用于日志记录）
    const promptKey = beautifierConfig.promptKey || PROMPT_KEYS.CHAT.BEAUTIFIER;

    // 确定使用的模型：跟随会话模型，否则用系统默认
    let apiKey: string | undefined;
    let baseUrl: string | null | undefined;
    let modelName: string | undefined;
    let provider: string | undefined;

    if (conversationId) {
      const conv = await this.prisma.conversation.findUnique({
        where: { id: conversationId },
      });
      if (conv?.modelConfigId) {
        // 先查系统模型，再查用户模型
        const sysModel = await this.prisma.modelConfig.findUnique({
          where: { id: conv.modelConfigId },
        });
        if (sysModel) {
          apiKey = this.crypto.decrypt(sysModel.apiKeyEnc);
          baseUrl = sysModel.baseUrl;
          modelName = sysModel.modelName;
          provider = sysModel.provider;
        } else {
          const userModel = await this.prisma.userModelConfig.findUnique({
            where: { id: conv.modelConfigId },
          });
          if (userModel) {
            apiKey = this.crypto.decrypt(userModel.apiKeyEnc);
            baseUrl = userModel.baseUrl;
            modelName = userModel.modelName;
            provider = userModel.provider;
          }
        }
      }
      if (!apiKey) {
        const systemModels = await this.modelService.getActiveModels();
        if (systemModels.length === 0) {
          throw new ServiceUnavailableException({
            code: 'SERVICE_UNAVAILABLE',
            message: '没有可用的模型',
          });
        }
        const model = await this.prisma.modelConfig.findUnique({
          where: { id: systemModels[0].id },
        });
        if (!model) {
          throw new ServiceUnavailableException({
            code: 'SERVICE_UNAVAILABLE',
            message: '没有可用的模型',
          });
        }
        apiKey = this.crypto.decrypt(model.apiKeyEnc);
        baseUrl = model.baseUrl;
        modelName = model.modelName;
        provider = model.provider;
      }
    } else {
      const systemModels = await this.modelService.getActiveModels();
      if (systemModels.length === 0) {
        throw new ServiceUnavailableException({
          code: 'SERVICE_UNAVAILABLE',
          message: '没有可用的模型',
        });
      }
      const model = await this.prisma.modelConfig.findUnique({
        where: { id: systemModels[0].id },
      });
      if (!model) {
        throw new ServiceUnavailableException({
          code: 'SERVICE_UNAVAILABLE',
          message: '没有可用的模型',
        });
      }
      apiKey = this.crypto.decrypt(model.apiKeyEnc);
      baseUrl = model.baseUrl;
      modelName = model.modelName;
      provider = model.provider;
    }

    // 获取 beautifier 模板
    const prompt = await this.promptService.getByKey(promptKey);
    const template = prompt?.content;
    const variables = prompt?.variables as Array<{ name: string }> | undefined;

    // 构建完整的 user message：模板指令 + 用户文本
    let fullMessage: string;
    if (template && variables && Array.isArray(variables) && variables.length > 0) {
      // 用实际文本替换模板中的变量
      const vars: Record<string, string> = {};
      for (const v of variables) {
        vars[v.name] = text;
      }
      fullMessage = this.promptService.resolveTemplate(template, vars);
    } else if (template) {
      // fallback：模板无变量定义，直接追加文本
      fullMessage = template.replace(/\{\{text\}\}/g, text).replace(/\{\{user_input\}\}/g, text);
    } else {
      fullMessage = `请优化以下文本，使其表达更清晰、更专业：\n\n${text}`;
    }

    this.logger.info('Beautify request', {
      conversationId: conversationId ?? 'none',
      promptKey,
      modelName,
      textLength: text.length,
      hasTemplate: !!template,
      hasVariables: !!(variables && variables.length > 0),
      fullMessagePreview: fullMessage.slice(-100),
    });

    try {
      const result = await aiClient.post<{ content?: string }>('/chat/complete', {
        model_config_data: {
          provider: provider,
          api_key: apiKey,
          base_url: baseUrl,
          model_name: modelName,
        },
        messages: [{ role: 'user', content: fullMessage }],
      });

      const beautified = result?.content || text;

      this.logger.info('Beautify result', {
        conversationId: conversationId ?? 'none',
        hasContent: !!result?.content,
        contentLength: result?.content?.length ?? 0,
        contentPreview: result?.content?.slice(0, 200),
        fallbackUsed: !result?.content,
      });

      return { beautified };
    } catch (err) {
      this.logger.warn('Beautify failed', {
        error: err instanceof Error ? err.message : String(err),
      });
      throw new ServiceUnavailableException({
        code: 'LLM_ERROR',
        message: '美化服务暂不可用，请稍后重试',
      });
    }
  }

  async saveAssistantMessage(
    conversationId: string,
    content: string,
    reasoningContent?: string,
    modelName?: string,
  ) {
    const userMsg = await this.prisma.message.findFirst({
      where: { conversationId, role: 'user' },
      orderBy: { createdAt: 'desc' },
    });

    await this.prisma.message.create({
      data: {
        conversationId,
        role: 'assistant',
        content,
        modelConfigId: userMsg?.modelConfigId ?? undefined,
        ...(reasoningContent ? { reasoningContent } : {}),
        ...(modelName ? { modelName } : {}),
      },
    });

    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });
  }

  async editMessage(
    messageId: string,
    userId: string,
    content: string,
    modelConfigId?: string,
    conversationId?: string,
  ) {
    // 如果传了 conversationId，按最新用户消息查找（兼容 AI SDK 客户端生成的 ID）
    let msg;
    if (conversationId) {
      msg = await this.prisma.message.findFirst({
        where: { conversationId, role: 'user' },
        orderBy: { createdAt: 'desc' },
        include: { conversation: { select: { userId: true } } },
      });
    } else {
      msg = await this.prisma.message.findFirst({
        where: { id: messageId },
        include: { conversation: { select: { userId: true } } },
      });
    }

    if (!msg || msg.conversation.userId !== userId) {
      throw new NotFoundException({
        code: 'CONVERSATION_NOT_FOUND',
        message: '消息不存在',
      });
    }

    if (msg.role !== 'user') {
      throw new NotFoundException({
        code: 'BAD_REQUEST',
        message: '只能编辑用户消息',
      });
    }

    const convId = msg.conversationId;

    await this.prisma.message.deleteMany({
      where: {
        conversationId: convId,
        createdAt: { gt: msg.createdAt },
      },
    });

    const updated = await this.prisma.message.update({
      where: { id: msg.id },
      data: {
        content,
        modelConfigId: modelConfigId ?? null,
      },
    });

    const remainingMessages = await this.prisma.message.findMany({
      where: { conversationId: msg.conversationId },
      orderBy: { createdAt: 'asc' },
    });

    return {
      message: updated,
      remainingHistory: remainingMessages.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        modelConfigId: m.modelConfigId,
        createdAt: m.createdAt.toISOString(),
      })),
    };
  }

  async updateConversationTitle(id: string, userId: string, title: string) {
    const conv = await this.prisma.conversation.findFirst({
      where: { id, userId },
    });

    if (!conv) {
      throw new NotFoundException({
        code: 'CONVERSATION_NOT_FOUND',
        message: '会话不存在',
      });
    }

    const updated = await this.prisma.conversation.update({
      where: { id },
      data: { title },
    });

    return {
      id: updated.id,
      title: updated.title,
    };
  }

  async togglePin(id: string, userId: string) {
    const conv = await this.prisma.conversation.findFirst({
      where: { id, userId },
    });
    if (!conv) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: '会话不存在' });
    }
    const updated = await this.prisma.conversation.update({
      where: { id },
      data: { pinned: !conv.pinned },
    });
    return { id: updated.id, pinned: updated.pinned };
  }

  async tryGenerateTitle(conversationId: string, userContent: string) {
    try {
      const msgCount = await this.prisma.message.count({
        where: { conversationId, role: 'assistant' },
      });

      if (msgCount !== 1) return;

      // 获取会话的模型配置
      const conv = await this.prisma.conversation.findUnique({
        where: { id: conversationId },
      });

      // 从统一提示词注册表获取标题生成模板
      const titlePrompt = await this.promptService.getByKey(PROMPT_KEYS.CHAT.TITLE_GENERATOR);

      if (!titlePrompt) {
        const fallbackTitle = userContent.replace(/\n/g, ' ').slice(0, 30).trim() || '新对话';
        await this.prisma.conversation.update({
          where: { id: conversationId },
          data: { title: fallbackTitle },
        });
        return;
      }

      if (!conv?.modelConfigId) {
        const fallbackTitle = userContent.replace(/\n/g, ' ').slice(0, 30).trim() || '新对话';
        await this.prisma.conversation.update({
          where: { id: conversationId },
          data: { title: fallbackTitle },
        });
        return;
      }

      // 查找模型配置（先系统模型，再用户模型）
      let modelProvider: string | undefined;
      let modelApiKey: string | undefined;
      let modelBaseUrl: string | null | undefined;
      let modelModelName: string | undefined;

      const sysModel = await this.prisma.modelConfig.findUnique({
        where: { id: conv.modelConfigId },
      });
      if (sysModel) {
        modelProvider = sysModel.provider;
        modelApiKey = this.crypto.decrypt(sysModel.apiKeyEnc);
        modelBaseUrl = sysModel.baseUrl;
        modelModelName = sysModel.modelName;
      } else {
        const userModel = await this.prisma.userModelConfig.findUnique({
          where: { id: conv.modelConfigId },
        });
        if (userModel) {
          modelProvider = userModel.provider;
          modelApiKey = this.crypto.decrypt(userModel.apiKeyEnc);
          modelBaseUrl = userModel.baseUrl;
          modelModelName = userModel.modelName;
        }
      }

      if (!modelApiKey || !modelModelName) {
        const fallbackTitle = userContent.replace(/\n/g, ' ').slice(0, 30).trim() || '新对话';
        await this.prisma.conversation.update({
          where: { id: conversationId },
          data: { title: fallbackTitle },
        });
        return;
      }

      const body = {
        content: userContent.slice(0, 200),
        model_config_data: {
          provider: modelProvider,
          api_key: modelApiKey,
          base_url: modelBaseUrl,
          model_name: modelModelName,
        },
        prompt_template: titlePrompt.content,
      };

      const result = await aiClient.post<{ title: string }>('/chat/generate-title', body);

      if (result?.title) {
        await this.prisma.conversation.update({
          where: { id: conversationId },
          data: { title: result.title },
        });
        this.logger.info('AI title generated', { conversationId, title: result.title });
      }
    } catch (err) {
      this.logger.warn('AI title generation failed', {
        conversationId,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  // ── 上下文摘要 ──

  /**
   * 异步生成对话摘要（不阻塞流式响应）
   * 用 Redis 锁防重复，失败静默不抛
   */
  async scheduleSummary(conversationId: string): Promise<void> {
    try {
      // Redis 分布式锁：30s 内同一对话不重复生成
      const lockKey = `summary:generating:${conversationId}`;
      if (this.redis) {
        const locked = await this.redis.set(lockKey, '1', 'PX', 30000, 'NX');
        if (!locked) return;
      }

      const conv = await this.prisma.conversation.findUnique({
        where: { id: conversationId },
        include: {
          messages: {
            orderBy: { createdAt: 'asc' },
            select: { id: true, role: true, content: true },
          },
        },
      });
      if (!conv) return;

      // 确定要摘要的消息范围
      const messages = conv.messages;
      const existingSummary = conv.summary;
      const summaryUpToId = conv.summaryMessageId;

      let messagesToSummarize: { role: string; content: string }[];
      let countToCover: number;

      if (existingSummary && summaryUpToId) {
        // 渐进更新：摘要 + 新累积的消息
        const summaryIdx = messages.findIndex((m) => m.id === summaryUpToId);
        const newMessages = messages.slice(summaryIdx + 1);
        // 至少累积 40 条才更新
        if (newMessages.length < 40) return;
        messagesToSummarize = [
          { role: 'assistant' as const, content: `[之前的对话摘要] ${existingSummary}` },
          ...newMessages.slice(0, 40).map((m) => ({ role: m.role, content: m.content })),
        ];
        countToCover = Math.min(summaryIdx + 1 + 40, messages.length);
      } else {
        // 首次：摘要最早的消息（留下最近 20 条完整消息）
        const cutoff = Math.max(0, messages.length - 20);
        if (cutoff === 0) return;
        messagesToSummarize = messages
          .slice(0, cutoff)
          .map((m) => ({ role: m.role, content: m.content }));
        countToCover = cutoff;
      }

      const summary = await this.generateSummary(messagesToSummarize);
      if (!summary) return;

      const lastCoveredMessage = messages[Math.min(countToCover - 1, messages.length - 1)];

      await this.prisma.conversation.update({
        where: { id: conversationId },
        data: {
          summary,
          summaryMessageId: lastCoveredMessage?.id ?? summaryUpToId,
        },
      });

      this.logger.info('Summary generated', {
        conversationId,
        coveredMessages: countToCover,
      });
    } catch (err) {
      this.logger.warn('Summary generation failed (non-blocking)', {
        conversationId,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  /**
   * 调用 AI service 生成摘要
   */
  private async generateSummary(
    messages: { role: string; content: string }[],
  ): Promise<string | null> {
    try {
      const prompt = await this.promptService.getByKey('chat.summarizer');
      const rawContent =
        prompt?.content ?? '请将以下对话总结为 200 字以内的要点，保留关键决策和未解决的问题。';

      // 渲染 {{messages}} 变量
      const variables = prompt?.variables as Array<{ name: string }> | undefined;
      let systemContent: string;
      if (variables && Array.isArray(variables) && variables.length > 0) {
        const formattedMessages = messages.map((m) => `[${m.role}]: ${m.content}`).join('\n\n');
        const vars: Record<string, string> = {};
        for (const v of variables) {
          vars[v.name] = formattedMessages;
        }
        systemContent = this.promptService.resolveTemplate(rawContent, vars);
      } else {
        systemContent = rawContent.replace(
          '{{messages}}',
          messages.map((m) => `[${m.role}]: ${m.content}`).join('\n\n'),
        );
      }

      const result = await aiClient.post<{ content: string }>('/chat/complete', {
        model_config_data: {},
        messages: [{ role: 'system', content: systemContent }],
      });

      // 非流式返回，直接取 content
      return result?.content || null;
    } catch (err) {
      this.logger.warn('Summary AI call failed', {
        error: err instanceof Error ? err.message : String(err),
      });
      return null;
    }
  }
}

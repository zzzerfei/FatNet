import { randomUUID } from 'crypto';
import * as Handlebars from 'handlebars';
import { Injectable, Inject, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '@fatnet-service/prisma';
import { LoggerService } from '@fatnet-service/logger';
import { convertMarkdownFields } from './markdown.util';
import { ServiceClient } from '@fatnet-service/http-client';
import { config } from '@fatnet/config';
import { MinioService } from '../chat/minio.service';
import { CryptoService } from '../model/crypto.service';
import { FileParseService } from '../common/file-parse.service';
import type {
  CreateResumeDto,
  UpdateResumeDataDto,
  ResumeListQueryDto,
  CreateTemplateDto,
  UpdateTemplateDto,
} from './resume.dto';

const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
];

// 简历 LLM 调用用较长超时
const aiResumeClient = new ServiceClient({
  baseURL: config.AI_SERVICE_URL,
  token: config.SERVICE_TOKEN,
  timeout: 300000,
});

@Injectable()
export class ResumeService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(MinioService) private readonly minioService: MinioService,
    @Inject(LoggerService) private readonly logger: LoggerService,
    @Inject(CryptoService) private readonly crypto: CryptoService,
    @Inject(FileParseService) private readonly fileParseService: FileParseService,
  ) {
    // 注册 Handlebars helpers
    Handlebars.registerHelper('eq', function (this: unknown, a: unknown, b: unknown, options: any) {
      return a === b ? options.fn(this) : options.inverse(this);
    });
    Handlebars.registerHelper('renderSections', function (this: unknown, options: any) {
      // 保留兼容，但新模板使用 eq + orderedSections
      return '';
    });
  }

  async upload(userId: string, file: Express.Multer.File) {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      throw new BadRequestException('只支持 PDF/DOCX/TXT 格式');
    }

    const fileName = Buffer.from(file.originalname, 'latin1').toString('utf8');
    const ext = fileName.split('.').pop() || 'bin';
    const key = `resumes/${userId}/${randomUUID()}.${ext}`;

    const fileUrl = await this.minioService.upload(file.buffer, key, file.mimetype);

    const resume = await this.prisma.resume.create({
      data: {
        userId,
        name: fileName.replace(/\.[^/.]+$/, ''),
        fileUrl,
        status: 'PARSING',
      },
    });

    // 异步执行解析流程（不阻塞 upload 响应）
    this.parseResumeAsync(resume.id, file.buffer, ext, userId);

    return { id: resume.id, name: resume.name, status: resume.status };
  }

  /**
   * 异步解析+分析简历：① 提取文本 → ② 结构化解析 → ③ AI 分析 → ④ 保存结果
   */
  private async parseResumeAsync(
    resumeId: string,
    fileBuffer: Buffer,
    ext: string,
    userId: string,
  ) {
    try {
      // ① 将文件以 base64 传给 Python 提取文本
      const fileType = ext === 'docx' ? 'docx' : ext === 'pdf' ? 'pdf' : 'txt';
      this.logger.info('Resume parse step 1: extracting text', { resumeId, fileType });

      const parseResult = await this.fileParseService.parseFromBuffer(fileBuffer, { fileType });

      const rawText = parseResult.text;
      if (!rawText.trim()) {
        await this.prisma.resume.update({
          where: { id: resumeId },
          data: { status: 'FAILED', rawText: '' },
        });
        this.logger.warn('Resume parse: empty text extracted', { resumeId });
        return;
      }

      // 保存原始文本
      await this.prisma.resume.update({
        where: { id: resumeId },
        data: { rawText },
      });

      // ② 获取模型配置并调用 /ai/interview/resume/parse 结构化解析
      const modelConfig = await this.getDefaultModelConfig(userId);
      this.logger.info('Resume parse step 2: structured parsing', {
        resumeId,
        provider: modelConfig.provider,
        model: modelConfig.model_name,
      });

      const structuredData = await aiResumeClient.post<any>('/ai/interview/resume/parse', {
        text: rawText,
        model_config_data: modelConfig,
      });

      // ③ 创建/更新 ResumeData
      await this.prisma.resumeData.upsert({
        where: { resumeId },
        update: {
          basicInfo: structuredData.basic_info ?? {},
          workExperiences: structuredData.work_experiences ?? [],
          educations: structuredData.educations ?? [],
          skills: structuredData.skills ?? [],
          projects: structuredData.projects ?? [],
          certifications: structuredData.certifications ?? [],
          customSections: structuredData.custom_sections ?? [],
        },
        create: {
          resumeId,
          basicInfo: structuredData.basic_info ?? {},
          workExperiences: structuredData.work_experiences ?? [],
          educations: structuredData.educations ?? [],
          skills: structuredData.skills ?? [],
          projects: structuredData.projects ?? [],
          certifications: structuredData.certifications ?? [],
          customSections: structuredData.custom_sections ?? [],
        },
      });

      // 更新状态为 PARSED
      await this.prisma.resume.update({
        where: { id: resumeId },
        data: { status: 'PARSED' },
      });

      this.logger.info('Resume parsed successfully, starting analysis', { resumeId });

      // ④ 自动触发 AI 分析（失败不影响解析结果）
      try {
        await this.analyzeResumeInternal(resumeId, structuredData, modelConfig);
        this.logger.info('Resume parse+analyze completed', { resumeId });
      } catch (analyzeErr) {
        this.logger.error('Resume analyze failed after parse', {
          resumeId,
          error: analyzeErr instanceof Error ? analyzeErr.message : String(analyzeErr),
        });
      }
    } catch (err) {
      // 解析失败，更新状态
      await this.prisma.resume
        .update({
          where: { id: resumeId },
          data: { status: 'FAILED' },
        })
        .catch(() => {});

      this.logger.error('Resume parse failed', {
        resumeId,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  /**
   * 内部分析方法（被 parseResumeAsync 和 analyze 共用）
   */
  private async analyzeResumeInternal(
    resumeId: string,
    resumeData: Record<string, any>,
    modelConfig: Record<string, any>,
    directionCode?: string,
  ) {
    this.logger.info('Resume analyze internal: calling Python', {
      resumeId,
      provider: modelConfig.provider,
      model: modelConfig.model_name,
      hasApiKey: !!modelConfig.api_key,
    });

    const result = await aiResumeClient.post<any>('/ai/interview/resume/analyze', {
      resume_data: resumeData,
      direction_code: directionCode || null,
      model_config_data: modelConfig,
    });

    this.logger.info('Resume analyze internal: Python response', {
      resumeId,
      score: result.overall_score,
    });

    // upsert ResumeAnalysis
    await this.prisma.resumeAnalysis.upsert({
      where: { resumeId },
      update: {
        overallScore: result.overall_score,
        overallComment: result.overall_comment,
        itemAnalyses: result.item_analyses,
        suggestions: result.suggestions,
        directionCode: directionCode || null,
      },
      create: {
        resumeId,
        overallScore: result.overall_score,
        overallComment: result.overall_comment,
        itemAnalyses: result.item_analyses,
        suggestions: result.suggestions,
        directionCode: directionCode || null,
      },
    });
  }

  /**
   * 获取模型配置：优先用户默认 → 系统活跃
   */
  private async getDefaultModelConfig(userId?: string) {
    // ① 优先取用户默认模型配置
    if (userId) {
      const userDefault = await this.prisma.userModelConfig.findFirst({
        where: { userId, isDefault: true, isActive: true },
      });
      if (userDefault) {
        return {
          provider: userDefault.provider,
          api_key: this.crypto.decrypt(userDefault.apiKeyEnc),
          base_url: userDefault.baseUrl,
          model_name: userDefault.modelName,
        };
      }
      // 没有默认的，取用户任意一个活跃配置
      const userAny = await this.prisma.userModelConfig.findFirst({
        where: { userId, isActive: true },
        orderBy: { createdAt: 'desc' },
      });
      if (userAny) {
        return {
          provider: userAny.provider,
          api_key: this.crypto.decrypt(userAny.apiKeyEnc),
          base_url: userAny.baseUrl,
          model_name: userAny.modelName,
        };
      }
    }

    // ② 回退到系统活跃模型
    const model = await this.prisma.modelConfig.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
    });

    if (!model) {
      throw new Error('没有可用的 AI 模型配置，请在设置中配置模型');
    }

    return {
      provider: model.provider,
      api_key: this.crypto.decrypt(model.apiKeyEnc),
      base_url: model.baseUrl,
      model_name: model.modelName,
    };
  }

  async create(userId: string, dto: CreateResumeDto) {
    const resume = await this.prisma.resume.create({
      data: {
        userId,
        name: dto.name,
        status: 'EDITING',
      },
    });

    await this.prisma.resumeData.create({
      data: {
        resumeId: resume.id,
        basicInfo: {},
        workExperiences: [],
        educations: [],
        skills: [],
        projects: [],
      },
    });

    return { id: resume.id, name: resume.name, status: resume.status };
  }

  async list(userId: string, query: ResumeListQueryDto) {
    const { page, pageSize } = query;
    const skip = (page - 1) * pageSize;

    const [list, total] = await Promise.all([
      this.prisma.resume.findMany({
        where: { userId },
        select: { id: true, name: true, status: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
      this.prisma.resume.count({ where: { userId } }),
    ]);

    return { list, total, page, pageSize };
  }

  async getById(id: string, userId: string) {
    const resume = await this.prisma.resume.findUnique({
      where: { id },
      include: { resumeData: true, analysis: true },
    });

    if (!resume || resume.userId !== userId) {
      throw new NotFoundException('简历不存在');
    }

    return resume;
  }

  async updateData(id: string, userId: string, dto: UpdateResumeDataDto) {
    const resume = await this.prisma.resume.findUnique({ where: { id } });
    if (!resume || resume.userId !== userId) {
      throw new NotFoundException('简历不存在');
    }

    const updateData: Record<string, any> = {};
    if (dto.basicInfo !== undefined) updateData.basicInfo = dto.basicInfo;
    if (dto.workExperiences !== undefined) updateData.workExperiences = dto.workExperiences;
    if (dto.educations !== undefined) updateData.educations = dto.educations;
    if (dto.skills !== undefined) updateData.skills = dto.skills;
    if (dto.projects !== undefined) updateData.projects = dto.projects;
    if (dto.certifications !== undefined) updateData.certifications = dto.certifications;
    if (dto.customSections !== undefined) updateData.customSections = dto.customSections;
    if (dto.sectionOrder !== undefined) updateData.sectionOrder = dto.sectionOrder;
    if (dto.themeColor !== undefined) updateData.themeColor = dto.themeColor;
    if (dto.templateCode !== undefined) updateData.templateCode = dto.templateCode;
    if (dto.themeConfig !== undefined) updateData.themeConfig = dto.themeConfig;

    const resumeData = await this.prisma.resumeData.upsert({
      where: { resumeId: id },
      update: updateData as any,
      create: {
        resumeId: id,
        basicInfo: (dto.basicInfo ?? {}) as any,
        workExperiences: (dto.workExperiences ?? []) as any,
        educations: (dto.educations ?? []) as any,
        skills: (dto.skills ?? []) as any,
        projects: (dto.projects ?? []) as any,
        certifications: dto.certifications as any,
        customSections: dto.customSections as any,
      },
    });

    // 更新 Resume 状态为 EDITING
    await this.prisma.resume.update({
      where: { id },
      data: { status: 'EDITING' },
    });

    return resumeData;
  }

  async delete(id: string, userId: string) {
    const resume = await this.prisma.resume.findUnique({ where: { id } });
    if (!resume || resume.userId !== userId) {
      throw new NotFoundException('简历不存在');
    }

    // 删除 MinIO 文件
    if (resume.fileUrl) {
      try {
        const urlObj = new URL(resume.fileUrl);
        const bucketPrefix = '/fatnet/';
        if (urlObj.pathname.startsWith(bucketPrefix)) {
          const key = urlObj.pathname.substring(bucketPrefix.length);
          // MinioService 没有 delete 方法，暂时跳过
          this.logger.info('Resume file should be deleted', { key });
        }
      } catch {
        // ignore URL parse errors
      }
    }

    // 级联删除（Prisma onDelete: Cascade 会自动删除 ResumeData 和 ResumeAnalysis）
    await this.prisma.resume.delete({ where: { id } });

    return { success: true };
  }

  /**
   * 重新解析简历：有 rawText 时直接用已有文本重新 LLM 解析，无 rawText 时从 MinIO 重新下载文件提取
   */
  async reparse(userId: string, id: string) {
    const resume = await this.prisma.resume.findUnique({ where: { id } });
    if (!resume || resume.userId !== userId) {
      throw new NotFoundException('简历不存在');
    }

    // 更新状态为 PARSING
    await this.prisma.resume.update({
      where: { id },
      data: { status: 'PARSING' },
    });

    if (resume.rawText && resume.rawText.trim()) {
      // 有 rawText，直接重新 LLM 解析
      this.reparseFromText(id, resume.rawText, userId);
    } else if (resume.fileUrl) {
      // 无 rawText 但有文件，重新下载提取
      this.reparseFromFile(id, resume.fileUrl, userId);
    } else {
      await this.prisma.resume.update({
        where: { id },
        data: { status: 'FAILED' },
      });
      throw new BadRequestException('简历无原始文本且无文件，无法重新解析');
    }

    return { id, status: 'PARSING' };
  }

  /**
   * 从已有 rawText 重新解析
   */
  private async reparseFromText(resumeId: string, rawText: string, userId: string) {
    try {
      const modelConfig = await this.getDefaultModelConfig(userId);
      this.logger.info('Resume reparse from text', { resumeId });

      const structuredData = await aiResumeClient.post<any>('/ai/interview/resume/parse', {
        text: rawText,
        model_config_data: modelConfig,
      });

      await this.prisma.resumeData.upsert({
        where: { resumeId },
        update: {
          basicInfo: structuredData.basic_info ?? {},
          workExperiences: structuredData.work_experiences ?? [],
          educations: structuredData.educations ?? [],
          skills: structuredData.skills ?? [],
          projects: structuredData.projects ?? [],
          certifications: structuredData.certifications ?? [],
          customSections: structuredData.custom_sections ?? [],
        },
        create: {
          resumeId,
          basicInfo: structuredData.basic_info ?? {},
          workExperiences: structuredData.work_experiences ?? [],
          educations: structuredData.educations ?? [],
          skills: structuredData.skills ?? [],
          projects: structuredData.projects ?? [],
          certifications: structuredData.certifications ?? [],
          customSections: structuredData.custom_sections ?? [],
        },
      });

      await this.prisma.resume.update({
        where: { id: resumeId },
        data: { status: 'PARSED' },
      });

      // 自动触发 AI 分析
      try {
        await this.analyzeResumeInternal(resumeId, structuredData, modelConfig);
      } catch (analyzeErr) {
        this.logger.error('Resume re-analyze failed', {
          resumeId,
          error: analyzeErr instanceof Error ? analyzeErr.message : String(analyzeErr),
        });
      }
    } catch (err) {
      await this.prisma.resume
        .update({ where: { id: resumeId }, data: { status: 'FAILED' } })
        .catch(() => {});
      this.logger.error('Resume reparse from text failed', {
        resumeId,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  /**
   * 从 MinIO 文件重新提取+解析
   */
  private async reparseFromFile(resumeId: string, fileUrl: string, userId: string) {
    try {
      // 从 MinIO 下载文件
      const urlObj = new URL(fileUrl);
      const bucketPrefix = '/fatnet/';
      const key = urlObj.pathname.startsWith(bucketPrefix)
        ? urlObj.pathname.substring(bucketPrefix.length)
        : urlObj.pathname.substring(1);

      const fileBuffer = await this.minioService.download(key);
      const ext = key.split('.').pop() || 'bin';
      const fileType = ext === 'docx' ? 'docx' : ext === 'pdf' ? 'pdf' : 'txt';

      this.logger.info('Resume reparse from file', { resumeId, fileType });

      // 提取文本
      const parseResult = await this.fileParseService.parseFromBuffer(fileBuffer, { fileType });

      const rawText = parseResult.text;
      if (!rawText.trim()) {
        await this.prisma.resume.update({
          where: { id: resumeId },
          data: { status: 'FAILED', rawText: '' },
        });
        return;
      }

      // 保存 rawText
      await this.prisma.resume.update({
        where: { id: resumeId },
        data: { rawText },
      });

      // 继续走正常的结构化解析流程
      await this.reparseFromText(resumeId, rawText, userId);
    } catch (err) {
      await this.prisma.resume
        .update({ where: { id: resumeId }, data: { status: 'FAILED' } })
        .catch(() => {});
      this.logger.error('Resume reparse from file failed', {
        resumeId,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  // ── 简历分析 ──

  async analyze(userId: string, id: string, directionCode?: string) {
    this.logger.info('Resume analyze started', { userId, resumeId: id, directionCode });

    const resume = await this.prisma.resume.findUnique({
      where: { id },
      include: { resumeData: true },
    });
    if (!resume || resume.userId !== userId) {
      throw new NotFoundException('简历不存在');
    }
    if (resume.status !== 'PARSED' && resume.status !== 'EDITING') {
      throw new BadRequestException('简历尚未解析完成');
    }
    if (!resume.resumeData) {
      throw new BadRequestException('简历数据不存在');
    }

    const modelConfig = await this.getDefaultModelConfig(userId);

    // 构造 resume_data 发给 Python
    const resumeData: Record<string, any> = {
      basic_info: resume.resumeData.basicInfo,
      work_experiences: resume.resumeData.workExperiences,
      educations: resume.resumeData.educations,
      skills: resume.resumeData.skills,
      projects: resume.resumeData.projects,
      certifications: resume.resumeData.certifications ?? [],
      custom_sections: resume.resumeData.customSections ?? [],
    };

    await this.analyzeResumeInternal(id, resumeData, modelConfig, directionCode);

    return this.prisma.resumeAnalysis.findUnique({ where: { resumeId: id } });
  }

  async getAnalysis(userId: string, id: string) {
    const resume = await this.prisma.resume.findUnique({ where: { id } });
    if (!resume || resume.userId !== userId) {
      throw new NotFoundException('简历不存在');
    }

    // 没有分析结果时返回 null，而不是 404
    return this.prisma.resumeAnalysis.findUnique({
      where: { resumeId: id },
    });
  }

  async applySuggestion(
    userId: string,
    id: string,
    dto: { section: string; index: number; content: any },
  ) {
    const resume = await this.prisma.resume.findUnique({ where: { id } });
    if (!resume || resume.userId !== userId) {
      throw new NotFoundException('简历不存在');
    }

    const resumeData = await this.prisma.resumeData.findUnique({
      where: { resumeId: id },
    });
    if (!resumeData) {
      throw new NotFoundException('简历数据不存在');
    }

    const { section, index, content } = dto;

    // section 名映射（前端用 camelCase，数据库用 camelCase）
    const sectionMap: Record<string, string> = {
      basic_info: 'basicInfo',
      work_experiences: 'workExperiences',
      educations: 'educations',
      skills: 'skills',
      projects: 'projects',
      certifications: 'certifications',
      custom_sections: 'customSections',
    };

    const dbField = sectionMap[section] || section;

    if (dbField === 'basicInfo') {
      // basic_info 用 merge
      const current = (resumeData.basicInfo as Record<string, any>) ?? {};
      const merged = { ...current, ...content };
      await this.prisma.resumeData.update({
        where: { resumeId: id },
        data: { basicInfo: merged as any },
      });
    } else {
      // 数组字段用 index 替换
      const arr = ((resumeData as any)[dbField] as any[]) ?? [];
      if (index < 0 || index >= arr.length) {
        throw new BadRequestException('索引越界');
      }
      arr[index] = content;
      await this.prisma.resumeData.update({
        where: { resumeId: id },
        data: { [dbField]: arr as any },
      });
    }

    // 更新 Resume 状态为 EDITING
    await this.prisma.resume.update({
      where: { id },
      data: { status: 'EDITING' },
    });

    // 返回更新后的 ResumeData
    return this.prisma.resumeData.findUnique({ where: { resumeId: id } });
  }

  // ── 简历模板渲染 ──

  private readonly DEFAULT_SECTION_ORDER = [
    'basicInfo',
    'workExperiences',
    'projects',
    'educations',
    'skills',
    'certifications',
    'customSections',
  ];

  async renderResume(resumeId: string, templateCode: string): Promise<string> {
    // 获取简历数据
    const resumeData = await this.prisma.resumeData.findUnique({ where: { resumeId } });
    if (!resumeData) {
      throw new BadRequestException('简历数据尚未解析');
    }

    // 获取模板
    const template = await this.prisma.resumeTemplate.findUnique({ where: { code: templateCode } });
    if (!template) {
      throw new NotFoundException('模板不存在');
    }

    // 使用 camelCase 键名，与模板中的 Handlebars 变量一致
    const viewData: Record<string, any> = {
      basicInfo: resumeData.basicInfo,
      workExperiences: resumeData.workExperiences,
      educations: resumeData.educations,
      skills: resumeData.skills,
      projects: resumeData.projects,
      certifications: resumeData.certifications,
      customSections: resumeData.customSections,
    };

    // Section 排序 + 显示/隐藏
    const sectionOrder =
      ((resumeData as any).sectionOrder as string[] | undefined) || this.DEFAULT_SECTION_ORDER;
    const orderedSections = sectionOrder
      .filter((key) => {
        const data = viewData[key];
        return (
          data &&
          (Array.isArray(data)
            ? data.length > 0
            : Object.keys(data as Record<string, any>).length > 0)
        );
      })
      .map((key) => ({ key, data: viewData[key] }));

    viewData.orderedSections = orderedSections;

    // 根据 sectionOrder 过滤：不在 order 中的 section 设为空，实现排序和隐藏
    const visibleKeys = new Set(sectionOrder);
    for (const key of Object.keys(viewData)) {
      if (key === 'orderedSections') continue;
      if (!visibleKeys.has(key)) {
        // 隐藏该 section
        if (Array.isArray(viewData[key])) {
          viewData[key] = [];
        } else if (typeof viewData[key] === 'object' && viewData[key] !== null) {
          viewData[key] = {};
        }
      }
    }

    // Markdown → HTML 转换（description、summary 等字段）
    const processedViewData = convertMarkdownFields(viewData);

    // Handlebars 渲染
    const compiled = Handlebars.compile(template.htmlTemplate);
    const renderedHtml = compiled(processedViewData);

    // CSS 变量注入：用户 themeConfig 覆盖模板默认值
    const themeConfig = (resumeData as any).themeConfig as
      | Record<string, string>
      | null
      | undefined;
    const cssOverrides: string[] = [];

    // themeColor
    const themeColor =
      themeConfig?.themeColor || (resumeData as any).themeColor || template.themeColor;
    if (themeColor) {
      cssOverrides.push(`--theme-color: ${themeColor}`);
    }

    // pageMargin → 实际 padding 值
    const marginMap: Record<string, string> = {
      none: '0mm',
      sm: '8mm',
      md: '12mm',
      lg: '18mm',
      xl: '24mm',
    };
    const pageMargin = themeConfig?.pageMargin ?? 'md';
    cssOverrides.push(`--page-margin: ${marginMap[pageMargin] ?? '12mm'}`);

    // fontSize → 实际字号
    const fontSizeMap: Record<string, string> = {
      xs: '10px',
      sm: '12px',
      md: '14px',
      lg: '16px',
    };
    const fontSize = themeConfig?.fontSize ?? 'sm';
    cssOverrides.push(`--font-size: ${fontSizeMap[fontSize] ?? '12px'}`);

    // avatarPosition
    if (themeConfig?.avatarPosition) {
      cssOverrides.push(`--avatar-position: ${themeConfig.avatarPosition}`);
    }

    // headerDirection
    if (themeConfig?.headerDirection) {
      cssOverrides.push(`--header-direction: ${themeConfig.headerDirection}`);
    }

    // entryTitleAlign
    if (themeConfig?.entryTitleAlign) {
      cssOverrides.push(`--entry-title-align: ${themeConfig.entryTitleAlign}`);
    }

    // 注入方式：在模板 CSS 之后追加 :root 块，确保覆盖模板默认值
    let css = template.cssTemplate;
    if (cssOverrides.length > 0) {
      const overrideBlock = `:root { ${cssOverrides.join('; ')}; }`;
      css = css + '\n' + overrideBlock;
    }

    // 拼接完整 HTML
    // 自动一页：注入 JS 检测内容高度并缩放
    const autoFitPage = themeConfig?.autoFitPage === 'true';
    const autoFitScript = autoFitPage
      ? `<script>
(function() {
  var A4_HEIGHT = 1123; // A4 at 96dpi: 297mm ≈ 1123px
  var resume = document.querySelector('.resume');
  if (!resume) return;
  var contentHeight = resume.scrollHeight;
  if (contentHeight > A4_HEIGHT) {
    var scale = A4_HEIGHT / contentHeight;
    resume.style.transform = 'scale(' + scale + ')';
    resume.style.transformOrigin = 'top left';
    resume.style.width = (100 / scale) + '%';
  }
})();
</script>`
      : '';

    return `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><style>@page { size: A4; margin: 0; }${css}</style></head><body>${renderedHtml}${autoFitScript}</body></html>`;
  }

  async renderPreview(htmlTemplate: string, cssTemplate: string): Promise<string> {
    const sampleData = {
      basicInfo: {
        name: '张三',
        title: '前端工程师',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=ZhangSan',
        phone: '138-0000-0000',
        email: 'zhangsan@example.com',
        city: '北京',
        github: 'github.com/zhangsan',
        blog: '',
      },
      workExperiences: [
        {
          company: '示例科技',
          position: '前端工程师',
          startDate: '2020-01',
          endDate: '2024-01',
          description: '负责核心产品前端开发',
          highlights: [
            '重构前端架构，提升开发效率40%',
            '性能优化，首屏加载时间减少50%',
            '主导组件库建设，覆盖80%业务场景',
          ],
        },
      ],
      educations: [
        {
          school: '示例大学',
          major: '计算机科学',
          degree: '本科',
          startDate: '2016-09',
          endDate: '2020-06',
          gpa: '3.8/4.0',
        },
      ],
      skills: [
        { level: '精通', items: ['TypeScript', 'React', 'Node.js'] },
        { level: '熟悉', items: ['Python', 'Docker', 'GraphQL'] },
      ],
      projects: [
        {
          name: '示例项目',
          role: '前端负责人',
          startDate: '2021-01',
          endDate: '2023-06',
          description: '核心业务系统',
          techStack: 'React, TypeScript, GraphQL',
          highlights: ['日活提升200%', '系统可用性达99.9%'],
        },
      ],
      certifications: [],
      customSections: [],
    };

    // 构建 orderedSections（与 renderResume 一致）
    const sectionOrder = this.DEFAULT_SECTION_ORDER;
    const orderedSections = sectionOrder
      .filter((key) => {
        const d = (sampleData as Record<string, any>)[key];
        return (
          d && (Array.isArray(d) ? d.length > 0 : Object.keys(d as Record<string, any>).length > 0)
        );
      })
      .map((key) => ({ key, data: (sampleData as Record<string, any>)[key] }));
    (sampleData as Record<string, any>).orderedSections = orderedSections;

    const compiled = Handlebars.compile(htmlTemplate);
    const processedSampleData = convertMarkdownFields(sampleData);
    const renderedHtml = compiled(processedSampleData);
    return `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><style>@page { size: A4; margin: 0; }${cssTemplate}</style></head><body>${renderedHtml}</body></html>`;
  }

  // ── 简历模板 ──

  async listTemplates() {
    return this.prisma.resumeTemplate.findMany({
      where: { isActive: true },
      select: {
        id: true,
        code: true,
        name: true,
        description: true,
        thumbnailUrl: true,
        isActive: true,
        sortOrder: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async getTemplateByCode(code: string) {
    const template = await this.prisma.resumeTemplate.findUnique({
      where: { code },
    });
    if (!template) {
      throw new NotFoundException('模板不存在');
    }
    return template;
  }

  async createTemplate(dto: CreateTemplateDto) {
    return this.prisma.resumeTemplate.create({
      data: {
        code: dto.code,
        name: dto.name,
        description: dto.description,
        htmlTemplate: dto.htmlTemplate,
        cssTemplate: dto.cssTemplate,
        layout: dto.layout,
        style: dto.style,
        themeColor: dto.themeColor,
        thumbnailUrl: dto.thumbnailUrl,
        isActive: dto.isActive,
        sortOrder: dto.sortOrder,
      },
    });
  }

  async updateTemplate(code: string, dto: UpdateTemplateDto) {
    const existing = await this.prisma.resumeTemplate.findUnique({ where: { code } });
    if (!existing) {
      throw new NotFoundException('模板不存在');
    }
    return this.prisma.resumeTemplate.update({
      where: { code },
      data: dto,
    });
  }

  async deleteTemplate(code: string) {
    const existing = await this.prisma.resumeTemplate.findUnique({ where: { code } });
    if (!existing) {
      throw new NotFoundException('模板不存在');
    }

    // 删除保护：不允许删除最后一个模板
    const totalCount = await this.prisma.resumeTemplate.count();
    if (totalCount <= 1) {
      throw new BadRequestException('至少需要保留一个模板');
    }

    await this.prisma.resumeTemplate.delete({ where: { code } });
    return { success: true };
  }

  async listTemplatesAdmin() {
    return this.prisma.resumeTemplate.findMany({
      select: {
        id: true,
        code: true,
        name: true,
        description: true,
        thumbnailUrl: true,
        isActive: true,
        sortOrder: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async toggleTemplate(code: string) {
    const existing = await this.prisma.resumeTemplate.findUnique({ where: { code } });
    if (!existing) {
      throw new NotFoundException('模板不存在');
    }
    return this.prisma.resumeTemplate.update({
      where: { code },
      data: { isActive: !existing.isActive },
    });
  }

  // ── 头像上传 ──

  async uploadAvatar(id: string, userId: string, file: Express.Multer.File) {
    const resume = await this.prisma.resume.findUnique({ where: { id } });
    if (!resume || resume.userId !== userId) {
      throw new NotFoundException('简历不存在');
    }

    const resumeData = await this.prisma.resumeData.findUnique({ where: { resumeId: id } });
    if (!resumeData) {
      throw new NotFoundException('简历数据不存在');
    }

    // 删除旧头像
    const oldAvatar = (resumeData.basicInfo as Record<string, any>)?.avatar as string | undefined;
    if (oldAvatar) {
      try {
        const urlObj = new URL(oldAvatar);
        const bucketPrefix = '/fatnet/';
        const key = urlObj.pathname.startsWith(bucketPrefix)
          ? urlObj.pathname.substring(bucketPrefix.length)
          : urlObj.pathname.substring(1);
        await this.minioService.delete(key);
      } catch {
        // ignore
      }
    }

    // 上传新头像
    const ext = file.mimetype.split('/')[1] || 'jpg';
    const key = `resumes/${userId}/${randomUUID()}-avatar.${ext}`;
    const avatarUrl = await this.minioService.upload(file.buffer, key, file.mimetype);

    // 更新 basicInfo.avatar
    const basicInfo = { ...(resumeData.basicInfo as Record<string, any>), avatar: avatarUrl };
    await this.prisma.resumeData.update({
      where: { resumeId: id },
      data: { basicInfo },
    });

    return { avatar: avatarUrl };
  }

  async deleteAvatar(id: string, userId: string) {
    const resume = await this.prisma.resume.findUnique({ where: { id } });
    if (!resume || resume.userId !== userId) {
      throw new NotFoundException('简历不存在');
    }

    const resumeData = await this.prisma.resumeData.findUnique({ where: { resumeId: id } });
    if (!resumeData) {
      throw new NotFoundException('简历数据不存在');
    }

    const oldAvatar = (resumeData.basicInfo as Record<string, any>)?.avatar as string | undefined;
    if (oldAvatar) {
      try {
        const urlObj = new URL(oldAvatar);
        const bucketPrefix = '/fatnet/';
        const key = urlObj.pathname.startsWith(bucketPrefix)
          ? urlObj.pathname.substring(bucketPrefix.length)
          : urlObj.pathname.substring(1);
        await this.minioService.delete(key);
      } catch {
        // ignore
      }
    }

    const basicInfo = { ...(resumeData.basicInfo as Record<string, any>) };
    delete basicInfo.avatar;
    await this.prisma.resumeData.update({
      where: { resumeId: id },
      data: { basicInfo },
    });

    return { success: true };
  }

  /**
   * AI 生成简历模板（HTML + CSS）
   */
  async generateTemplate(userId: string, description: string) {
    const modelConfig = await this.getDefaultModelConfig(userId);

    // 从 PromptTemplate 读取提示词
    const promptTemplate = await this.prisma.promptTemplate.findFirst({
      where: { type: 'TEMPLATE_GENERATE', isActive: true },
    });

    const systemPrompt =
      promptTemplate?.content ??
      `你是一个专业的简历模板设计师。用户会描述他们想要的简历模板风格，你需要生成对应的 HTML 模板代码和 CSS 样式代码。

## 技术要求

1. HTML 模板使用 Handlebars 语法
2. HTML 中必须包含 data-section 和 data-index 属性，用于所见即所得编辑器定位
3. CSS 中使用 CSS 变量 --theme-color 作为主题色，方便配色切换
4. 模板宽度固定 595px（A4 纸宽度），最小高度 842px
5. 使用内联 class 命名，避免与外部样式冲突
6. 字体使用系统字体栈

## 必须支持的 section

- basicInfo: 基本信息（name, title, phone, email, city, github, blog, avatar）
- workExperiences: 工作经历数组（company, position, startDate, endDate, description）
- educations: 教育背景数组（school, major, degree, startDate, endDate）
- skills: 技能数组（name, level）
- projects: 项目经历数组（name, role, startDate, endDate, description, url）
- certifications: 证书数组（name, issuer, date）
- customSections: 自定义区块数组（title, items[]）

## Handlebars 语法示例

\`\`\`handlebars
{{#if basicInfo.name}}<h1>{{basicInfo.name}}</h1>{{/if}}
{{#each workExperiences}}
<div data-section="workExperiences" data-index="{{@index}}">
  <strong>{{company}}</strong>
</div>
{{/each}}
\`\`\`

## 输出格式

严格按以下 JSON 格式输出，不要包含任何其他文字：

\`\`\`json
{
  "htmlTemplate": "完整的 Handlebars HTML 模板代码",
  "cssTemplate": "完整的 CSS 样式代码"
}
\`\`\``;

    const userMessage = `请根据以下描述生成简历模板：

${description}

请生成一个专业、美观、排版精致的简历模板。确保：
1. 排版整洁，间距合理
2. 层次分明，重点突出
3. 适配 A4 纸张（595px × 842px）
4. 所有 section 都有 data-section 属性
5. 数组条目有 data-index 属性
6. CSS 使用 --theme-color 变量`;

    this.logger.info('AI template generation started', {
      userId,
      descriptionLength: description.length,
      model: modelConfig.model_name,
    });

    try {
      const result = await aiResumeClient.post<{ content?: string }>('/chat/complete', {
        model_config_data: modelConfig,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
      });

      const content = result?.content || '';
      // 从 LLM 返回中提取 JSON
      const jsonMatch =
        content.match(/```json\s*([\s\S]*?)```/) ||
        content.match(/\{[\s\S]*"htmlTemplate"[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('AI 返回格式异常，无法解析模板代码');
      }

      const parsed = JSON.parse(jsonMatch[1] || jsonMatch[0]);
      this.logger.info('AI template generation success', {
        htmlLength: parsed.htmlTemplate?.length ?? 0,
        cssLength: parsed.cssTemplate?.length ?? 0,
      });

      return {
        htmlTemplate: parsed.htmlTemplate,
        cssTemplate: parsed.cssTemplate,
      };
    } catch (err) {
      this.logger.error('AI template generation failed', {
        error: err instanceof Error ? err.message : String(err),
      });
      const errMsg = err instanceof Error ? err.message : String(err);
      const error = new Error('AI 模板生成失败：' + errMsg);
      error.cause = err;
      throw error;
    }
  }

  /**
   * AI 优化简历模板
   */
  async optimizeTemplate(userId: string, templateCode: string, instruction: string) {
    const modelConfig = await this.getDefaultModelConfig(userId);

    // 获取当前模板
    const template = await this.prisma.resumeTemplate.findUnique({
      where: { code: templateCode },
    });
    if (!template) {
      throw new NotFoundException('模板不存在');
    }

    // 从 PromptTemplate 读取提示词
    const promptTemplate = await this.prisma.promptTemplate.findFirst({
      where: { type: 'TEMPLATE_OPTIMIZE', isActive: true },
    });

    const systemPrompt =
      promptTemplate?.content ??
      `你是一个专业的简历模板设计师。用户会提供现有的简历模板代码和修改要求，你需要根据要求优化模板。

## 输出格式

严格按以下 JSON 格式输出，不要包含任何其他文字：

\`\`\`json
{
  "htmlTemplate": "优化后的完整 Handlebars HTML 模板代码",
  "cssTemplate": "优化后的完整 CSS 样式代码"
}
\`\`\``;

    const userMessage = `请根据以下要求优化简历模板：

## 修改要求
${instruction}

## 当前 HTML 模板
\`\`\`html
${template.htmlTemplate}
\`\`\`

## 当前 CSS 样式
\`\`\`css
${template.cssTemplate}
\`\`\`

请保持模板的核心结构不变，仅根据修改要求进行优化。`;

    this.logger.info('AI template optimization started', {
      userId,
      templateCode,
      instructionLength: instruction.length,
    });

    try {
      const result = await aiResumeClient.post<{ content?: string }>('/chat/complete', {
        model_config_data: modelConfig,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
      });

      const content = result?.content || '';
      const jsonMatch =
        content.match(/```json\s*([\s\S]*?)```/) ||
        content.match(/\{[\s\S]*"htmlTemplate"[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('AI 返回格式异常，无法解析模板代码');
      }

      const parsed = JSON.parse(jsonMatch[1] || jsonMatch[0]);
      this.logger.info('AI template optimization success', {
        templateCode,
        htmlLength: parsed.htmlTemplate?.length ?? 0,
        cssLength: parsed.cssTemplate?.length ?? 0,
      });

      return {
        htmlTemplate: parsed.htmlTemplate,
        cssTemplate: parsed.cssTemplate,
      };
    } catch (err) {
      this.logger.error('AI template optimization failed', {
        templateCode,
        error: err instanceof Error ? err.message : String(err),
      });
      const errMsg = err instanceof Error ? err.message : String(err);
      const error = new Error('AI 模板优化失败：' + errMsg);
      error.cause = err;
      throw error;
    }
  }

  // ── AI 优化简历内容 ──

  async optimizeContent(
    userId: string,
    resumeId: string,
    params: { section: string; index: number | null; field: string; content: string },
  ) {
    const resume = await this.prisma.resume.findUnique({ where: { id: resumeId } });
    if (!resume || resume.userId !== userId) {
      throw new NotFoundException('简历不存在');
    }

    // 从 PromptTemplate 读取提示词
    const promptTemplate = await this.prisma.promptTemplate.findFirst({
      where: { type: 'RESUME_CONTENT_OPTIMIZE', isActive: true },
    });
    if (!promptTemplate) {
      throw new BadRequestException('未找到简历内容优化提示词模板');
    }

    const modelConfig = await this.getDefaultModelConfig(userId);

    const systemPrompt = promptTemplate.content;
    const userMessage = `请优化以下简历内容（字段：${params.section}${params.index !== null ? ` #${params.index + 1}` : ''} - ${params.field}）：\n\n${params.content}`;

    this.logger.info('AI resume content optimization started', {
      userId,
      resumeId,
      section: params.section,
      field: params.field,
    });

    try {
      const result = await aiResumeClient.post<{ content?: string }>('/chat/complete', {
        model_config_data: modelConfig,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
      });

      const optimizedContent = result?.content?.trim() || params.content;

      this.logger.info('AI resume content optimization success', {
        resumeId,
        originalLength: params.content.length,
        optimizedLength: optimizedContent.length,
      });

      return { optimizedContent };
    } catch (err) {
      this.logger.error('AI resume content optimization failed', {
        resumeId,
        error: err instanceof Error ? err.message : String(err),
      });
      const errMsg = err instanceof Error ? err.message : String(err);
      const error = new Error('AI 内容优化失败：' + errMsg);
      error.cause = err;
      throw error;
    }
  }
}

import { Injectable, Inject, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '@fatnet-service/prisma';
import { LoggerService } from '@fatnet-service/logger';
import { ServiceClient } from '@fatnet-service/http-client';
import { CryptoService } from '../model/crypto.service';
import { config } from '@fatnet/config';
import type {
  CreateSessionDto,
  HistoryQueryDto,
  TrendQueryDto,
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
  DirectionListQueryDto,
  CreateDirectionM02Dto,
  UpdateDirectionM02Dto,
  ReorderDirectionsDto,
  CreateKnowledgePointDto,
  UpdateKnowledgePointDto,
  ReorderKnowledgePointsDto,
  BindUserDirectionDto,
  UpdateUserDirectionDto,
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
  WrapupDto,
} from './dto/interview.dto';
import { replaceVariables } from './utils/template';

const aiInterviewClient = new ServiceClient({
  baseURL: config.AI_SERVICE_URL,
  token: config.SERVICE_TOKEN,
  timeout: 120000,
});

@Injectable()
export class InterviewService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(LoggerService) private readonly logger: LoggerService,
    @Inject(CryptoService) private readonly crypto: CryptoService,
  ) {}

  // ── 会话管理 ──

  async createSession(userId: string, dto: CreateSessionDto) {
    const direction = await this.prisma.interviewDirection.findUnique({
      where: { code: dto.directionCode },
    });
    if (!direction || !direction.isActive) {
      throw new NotFoundException('面试方向不存在或未启用');
    }

    if (dto.resumeId) {
      const resume = await this.prisma.resume.findUnique({ where: { id: dto.resumeId } });
      if (!resume || resume.userId !== userId) {
        throw new NotFoundException('简历不存在');
      }
    }

    const session = await this.prisma.interviewSession.create({
      data: {
        userId,
        directionCode: dto.directionCode,
        resumeId: dto.resumeId || null,
        jdText: dto.jdText || null,
        maxRounds: direction.maxRounds,
        status: 'CREATED',
      },
    });

    return this.mapSessionToDto(session);
  }

  async startSession(sessionId: string, userId: string) {
    const session = await this.getSessionOrThrow(sessionId, userId);
    if (session.status !== 'CREATED') {
      throw new BadRequestException('只能启动 CREATED 状态的会话');
    }

    // 获取方向配置
    const direction = await this.prisma.interviewDirection.findUnique({
      where: { code: session.directionCode },
    });
    if (!direction) throw new NotFoundException('面试方向不存在');

    // 获取简历数据（如果有）
    let resumeData: Record<string, any> | null = null;
    if (session.resumeId) {
      const rd = await this.prisma.resumeData.findUnique({ where: { resumeId: session.resumeId } });
      if (rd) {
        resumeData = {
          basic_info: rd.basicInfo,
          work_experiences: rd.workExperiences,
          educations: rd.educations,
          skills: rd.skills,
          projects: rd.projects,
          certifications: rd.certifications ?? [],
          custom_sections: rd.customSections ?? [],
        };
      }
    }

    // 获取模型配置
    const modelConfig = await this.getDefaultModelConfig(userId);

    // 获取评分规则（从 Session → Mode → ScoringRule 链路）
    let scoringConfig: Record<string, unknown> | null = null;
    if (session.modeId) {
      const mode = await this.prisma.interviewMode.findUnique({ where: { id: session.modeId } });
      if (mode?.scoringRuleId) {
        const rule = await this.prisma.scoringRule.findUnique({
          where: { id: mode.scoringRuleId },
        });
        if (rule) {
          scoringConfig = {
            scoring_dimensions: rule.dimensions,
            grade_thresholds: rule.gradeThresholds,
            pass_score: rule.passScore,
          };
        }
      }
    }

    // 调用 AI 生成面试计划
    const plan = await aiInterviewClient.post<any>('/ai/interview/plan', {
      direction_code: session.directionCode,
      knowledge_map: direction.knowledgeMap,
      scoring_dimensions: direction.scoringDimensions,
      resume_data: resumeData,
      jd_text: session.jdText,
      max_rounds: direction.maxRounds,
      max_probe: direction.maxProbe,
      model_config_data: modelConfig,
      ...scoringConfig,
    });

    // 更新会话
    const updated = await this.prisma.interviewSession.update({
      where: { id: sessionId },
      data: {
        status: 'IN_PROGRESS',
        currentRound: 1,
        metadata: { plan, directionConfig: direction },
      },
    });

    // 保存 AI 开场白消息
    if (plan?.opening) {
      await this.prisma.interviewMessage.create({
        data: {
          sessionId,
          round: 0,
          role: 'AI',
          content: plan.opening,
          metadata: { type: 'opening' },
        },
      });
    }

    return this.mapSessionToDto(updated);
  }

  async pauseSession(sessionId: string, userId: string) {
    const session = await this.getSessionOrThrow(sessionId, userId);
    if (session.status !== 'IN_PROGRESS') {
      throw new BadRequestException('只能暂停 IN_PROGRESS 状态的会话');
    }
    const updated = await this.prisma.interviewSession.update({
      where: { id: sessionId },
      data: { status: 'PAUSED' },
    });
    return this.mapSessionToDto(updated);
  }

  async resumeSession(sessionId: string, userId: string) {
    const session = await this.getSessionOrThrow(sessionId, userId);
    if (session.status !== 'PAUSED') {
      throw new BadRequestException('只能恢复 PAUSED 状态的会话');
    }
    const updated = await this.prisma.interviewSession.update({
      where: { id: sessionId },
      data: { status: 'IN_PROGRESS' },
    });
    return this.mapSessionToDto(updated);
  }

  async endSession(sessionId: string, userId: string) {
    const session = await this.getSessionOrThrow(sessionId, userId);
    if (session.status !== 'IN_PROGRESS' && session.status !== 'PAUSED') {
      throw new BadRequestException('只能结束进行中或暂停的会话');
    }

    // M04: 直接标记为 ENDED，前端通过 chat 接口发送 end_signal 触发 AI wrapup
    // AI Service 收到 end_signal 后执行 wrapup_node，通过 SSE 返回 wrapup 事件
    // chat 控制器收到 wrapup 事件后调用 wrapupSession 持久化评分数据
    const updated = await this.prisma.interviewSession.update({
      where: { id: sessionId },
      data: {
        status: 'ENDED',
        metadata: {
          ...((session.metadata as Record<string, unknown>) || {}),
          endReason: 'user_initiated',
        },
      },
    });

    return this.mapSessionToDto(updated);
  }

  async getSession(sessionId: string, userId: string) {
    const session = await this.getSessionOrThrow(sessionId, userId);
    const messages = await this.prisma.interviewMessage.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'asc' },
    });
    const report = await this.prisma.interviewReport.findUnique({
      where: { sessionId },
    });

    return {
      ...this.mapSessionToDto(session),
      messages: messages.map((m) => ({
        id: m.id,
        round: m.round,
        role: m.role,
        content: m.content,
        audioUrl: m.audioUrl,
        followupType: m.followupType,
        topic: m.topic,
        createdAt: m.createdAt,
      })),
      report: report
        ? {
            totalScore: Number(report.totalScore),
            level: report.level,
            dimensions: report.dimensions,
            summary: report.summary,
            suggestions: report.suggestions,
          }
        : null,
    };
  }

  // ── SSE Chat ──

  /**
   * M04: 构造 end_signal 请求参数，供 endChat 控制器调用 AI Service
   */
  async handleEndChat(sessionId: string, userId: string) {
    const session = await this.getSessionOrThrow(sessionId, userId);
    if (session.status !== 'IN_PROGRESS' && session.status !== 'PAUSED') {
      throw new BadRequestException('面试未在进行中');
    }

    const modelConfig = await this.getDefaultModelConfig(userId);

    const chatRequest = {
      session_id: sessionId,
      direction_code: session.directionCode,
      direction_name: '',
      model_config_data: modelConfig,
      end_signal: true,
    };

    return { chatRequest, session };
  }

  async handleChat(sessionId: string, userId: string, content: string) {
    const session = await this.getSessionOrThrow(sessionId, userId);
    if (session.status !== 'IN_PROGRESS') {
      throw new BadRequestException('面试未在进行中');
    }

    const direction = await this.prisma.interviewDirection.findUnique({
      where: { code: session.directionCode },
      select: {
        id: true,
        code: true,
        name: true,
        knowledgeMap: true,
        scoringDimensions: true,
        levelRules: true,
        maxRounds: true,
        maxProbe: true,
        timeout: true,
      },
    });

    // 保存用户消息
    const userMessage = await this.prisma.interviewMessage.create({
      data: {
        sessionId,
        round: session.currentRound,
        role: 'USER',
        content,
      },
    });

    // 获取模型配置
    const modelConfig = await this.getDefaultModelConfig(userId);

    // 获取评分规则（优先从 Mode → ScoringRule，其次从 Direction 自身）
    let scoringDimensions = direction?.scoringDimensions || null;
    let gradeThresholds: Record<string, unknown> | null = null;
    let passScore = 60;

    // 从 Session → Mode → ScoringRule 获取
    if (session.modeId) {
      const mode = await this.prisma.interviewMode.findUnique({ where: { id: session.modeId } });
      if (mode?.scoringRuleId) {
        const rule = await this.prisma.scoringRule.findUnique({
          where: { id: mode.scoringRuleId },
        });
        if (rule) {
          scoringDimensions = rule.dimensions as any;
          gradeThresholds = rule.gradeThresholds as any;
          passScore = rule.passScore;
        }
      }
    }

    // 从 Direction → ScoringRuleDirection → ScoringRule 获取（兜底）
    if (!scoringDimensions && direction) {
      const ruleDir = await this.prisma.scoringRuleDirection.findFirst({
        where: { directionId: direction.id },
        include: { rule: true },
      });
      if (ruleDir?.rule) {
        scoringDimensions = ruleDir.rule.dimensions as any;
        gradeThresholds = ruleDir.rule.gradeThresholds as any;
        passScore = ruleDir.rule.passScore;
      }
    }

    // 获取系统提示词（从 Direction → SystemPromptDirection → SystemPromptTemplate）
    let systemPrompts: Record<string, string> = {
      persona: '',
      questioning: '',
      followup: '',
      scoring: '',
      closing: '',
      reverse_ask: '',
    };
    if (direction) {
      const promptDir = await this.prisma.systemPromptDirection.findFirst({
        where: { directionId: direction.id },
        include: { prompt: true },
      });
      if (promptDir?.prompt) {
        const sp = promptDir.prompt;
        systemPrompts = {
          persona: sp.persona || '',
          questioning: sp.questioning || '',
          followup: sp.followup || '',
          scoring: sp.scoring || '',
          closing: sp.closing || '',
          reverse_ask: sp.reverseAsk || '',
        };
      }
    }

    // 获取知识点
    const knowledgePoints = direction?.knowledgeMap || [];

    // 构造 Workflow V2 请求参数
    const chatRequest = {
      session_id: sessionId,
      direction_code: session.directionCode,
      direction_name: direction?.name,
      difficulty: 'medium',
      mode_code: session.modeId || 'mock_interview',
      jd: session.jdText || undefined,
      knowledge_points: knowledgePoints,
      system_prompts: systemPrompts,
      max_duration: (direction?.timeout || 180) * 10, // timeout 是分钟，转秒
      coverage_threshold: 0.8,
      model_config_data: modelConfig,
      scoring_dimensions: scoringDimensions,
      grade_thresholds: gradeThresholds,
      pass_score: passScore,
      // M04: 多轮对话支持
      user_message: content,
    };

    return { chatRequest, userMessage, direction, session };
  }

  async saveAiMessage(sessionId: string, content: string, analysis: any, currentRound: number) {
    const isLastRound = await this.isLastRound(sessionId);

    await this.prisma.interviewMessage.create({
      data: {
        sessionId,
        round: currentRound,
        role: 'AI',
        content,
        score: analysis?.score ?? null,
        comment: analysis?.comment ?? null,
        analysis: analysis ?? null,
        bestAnswer: analysis?.best_answer ?? null,
        followupType: analysis?.followup_type ?? null,
        topic: analysis?.topic ?? null,
        metadata: analysis ?? null,
      },
    });

    // 更新轮次
    await this.prisma.interviewSession.update({
      where: { id: sessionId },
      data: { currentRound: currentRound + 1 },
    });

    return isLastRound;
  }

  // ── Dashboard ──

  async getDashboard(userId: string) {
    const sessions = await this.prisma.interviewSession.findMany({
      where: { userId, status: 'ENDED' },
      select: { totalScore: true, level: true, directionCode: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });

    const totalSessions = sessions.length;
    const averageScore =
      totalSessions > 0
        ? sessions.reduce((sum, s) => sum + (s.totalScore ? Number(s.totalScore) : 0), 0) /
          totalSessions
        : 0;

    // 最高等级
    const levelOrder = ['L1', 'L2', 'L3', 'L4'];
    const highestLevel =
      sessions.length > 0
        ? sessions
            .map((s) => s.level || 'L1')
            .sort((a, b) => levelOrder.indexOf(b) - levelOrder.indexOf(a))[0]
        : null;

    // 连续打卡天数
    const streakDays = this.calculateStreak(sessions.map((s) => s.createdAt));

    // 方向等级
    const directionLevels = await this.prisma.directionLevel.findMany({
      where: { userId },
    });

    return {
      totalSessions,
      averageScore: Math.round(averageScore * 10) / 10,
      highestLevel,
      streakDays,
      directionLevels: directionLevels.map((dl) => ({
        directionCode: dl.directionCode,
        level: dl.level,
        weightedScore: dl.weightedScore ? Number(dl.weightedScore) : null,
        recentScores: dl.recentScores,
      })),
    };
  }

  async getDirections(userId?: string) {
    const categories = await this.prisma.directionCategory.findMany({
      where: { enabled: true },
      orderBy: { sortOrder: 'asc' },
      include: {
        directions: {
          where: userId
            ? {
                OR: [
                  { isActive: true, isSystem: true },
                  { isActive: true, createdBy: userId },
                ],
              }
            : { isActive: true, isSystem: true },
          orderBy: { sortOrder: 'asc' },
          select: {
            id: true,
            code: true,
            name: true,
            icon: true,
            color: true,
            minRounds: true,
            maxRounds: true,
            isSystem: true,
            createdBy: true,
          },
        },
      },
    });
    return categories;
  }

  async getHistory(userId: string, query: HistoryQueryDto) {
    const page = Number(query.page) || 1;
    const pageSize = Number(query.pageSize) || 10;
    const directionCode = query.directionCode;
    const where: any = { userId, status: 'ENDED' };
    if (directionCode) where.directionCode = directionCode;

    const [list, total] = await Promise.all([
      this.prisma.interviewSession.findMany({
        where,
        select: {
          id: true,
          directionCode: true,
          totalScore: true,
          level: true,
          currentRound: true,
          maxRounds: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.interviewSession.count({ where }),
    ]);

    return {
      list: list.map((s) => ({
        ...s,
        totalScore: s.totalScore ? Number(s.totalScore) : null,
      })),
      total,
      page,
      pageSize,
    };
  }

  async getTrend(userId: string, query: TrendQueryDto) {
    const limit = Number(query.limit) || 20;
    const directionCode = query.directionCode;
    const where: any = { userId, status: 'ENDED' };
    if (directionCode) where.directionCode = directionCode;

    const sessions = await this.prisma.interviewSession.findMany({
      where,
      select: { totalScore: true, level: true, directionCode: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return sessions.reverse().map((s) => ({
      score: s.totalScore ? Number(s.totalScore) : 0,
      level: s.level,
      directionCode: s.directionCode,
      date: s.createdAt,
    }));
  }

  // ── 打卡日历 ──

  async getCheckinDays(userId: string, year: number, month: number) {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 1);

    const sessions = await this.prisma.interviewSession.findMany({
      where: {
        userId,
        status: 'ENDED',
        createdAt: { gte: startDate, lt: endDate },
      },
      select: { createdAt: true },
    });

    const days = new Set<string>();
    for (const s of sessions) {
      const d = new Date(s.createdAt);
      days.add(
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
      );
    }

    return Array.from(days).sort();
  }

  // ── 目标面试日 ──

  async upsertGoal(userId: string, targetDate: string) {
    const goal = await this.prisma.interviewGoal.upsert({
      where: { userId },
      update: { targetDate: new Date(targetDate) },
      create: { userId, targetDate: new Date(targetDate) },
    });

    return this.mapGoalToDto(goal);
  }

  async getGoal(userId: string) {
    const goal = await this.prisma.interviewGoal.findUnique({ where: { userId } });
    if (!goal) return null;
    return this.mapGoalToDto(goal);
  }

  async deleteGoal(userId: string) {
    await this.prisma.interviewGoal.deleteMany({ where: { userId } });
  }

  // ── 删除会话（软删除） ──

  async deleteSession(userId: string, sessionId: string) {
    const session = await this.prisma.interviewSession.findUnique({ where: { id: sessionId } });
    if (!session || session.userId !== userId) {
      throw new NotFoundException('面试会话不存在');
    }
    await this.prisma.interviewSession.update({
      where: { id: sessionId },
      data: { status: 'DELETED' },
    });
  }

  private mapGoalToDto(goal: any) {
    const now = new Date();
    const created = new Date(goal.createdAt);
    const target = new Date(goal.targetDate);
    const daysTotal = Math.ceil((target.getTime() - created.getTime()) / (1000 * 60 * 60 * 24));
    const daysElapsed = Math.ceil((now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24));
    return {
      startDate: goal.createdAt.toISOString().split('T')[0],
      targetDate: goal.targetDate.toISOString().split('T')[0],
      daysTotal: Math.max(daysTotal, 0),
      daysElapsed: Math.max(daysElapsed, 0),
    };
  }

  // ── Dashboard Full ──

  async getDashboardFull(userId: string, directionCode?: string) {
    // 1. 获取用户方向列表
    const userDirections = await this.getUserDirections(userId);

    // 2. 确定当前方向
    let currentCode = directionCode;
    if (!currentCode) {
      const primary = userDirections.find((d) => d.isPrimary);
      currentCode = primary?.code || userDirections[0]?.code;
    }
    if (!currentCode) {
      // 无方向时返回空态数据
      return this.buildEmptyDashboard(userDirections);
    }

    // 3. 获取方向 ID（用于 SkillTracking 查询）
    const direction = await this.prisma.interviewDirection.findUnique({
      where: { code: currentCode },
      select: { id: true, code: true, name: true },
    });
    const directionId = direction?.id;

    // 4. 并行聚合所有数据
    const [stats, recentSessions, radarData, progress, calendarData, hasResume] = await Promise.all(
      [
        this.getDirectionStats(userId, currentCode),
        this.getDirectionRecentSessions(userId, currentCode, 5),
        this.getDirectionRadarData(userId, currentCode),
        this.getDirectionProgress(userId, directionId),
        this.getCalendarHeatmapData(userId),
        this.checkUserHasResume(userId),
      ],
    );

    // 5. 生成 AI 教练提示
    const aiCoachTip = this.generateCoachTip(stats, radarData, hasResume);

    return {
      stats,
      recentSessions,
      radarData,
      progress,
      calendarData,
      aiCoachTip,
      hasResume,
      directions: userDirections,
      currentDirectionCode: currentCode,
    };
  }

  /** 获取用户已绑定方向列表 */
  async getUserDirections(userId: string) {
    const userDirs = await this.prisma.userDirection.findMany({
      where: { userId },
      include: { direction: { select: { code: true, name: true, icon: true } } },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
    });

    return userDirs.map((ud) => ({
      code: ud.direction.code,
      name: ud.direction.name,
      icon: ud.direction.icon,
      isPrimary: ud.isPrimary,
    }));
  }

  /** 按方向统计：练习次数/平均分/最高分/连续天数 */
  private async getDirectionStats(userId: string, directionCode: string) {
    const sessions = await this.prisma.interviewSession.findMany({
      where: { userId, directionCode, status: 'ENDED' },
      select: { totalScore: true, level: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });

    const practiceCount = sessions.length;
    const scores = sessions.map((s) => (s.totalScore ? Number(s.totalScore) : 0));
    const avgScore =
      practiceCount > 0
        ? Math.round((scores.reduce((a, b) => a + b, 0) / practiceCount) * 10) / 10
        : 0;
    const maxScore = practiceCount > 0 ? Math.max(...scores) : 0;
    const streakDays = this.calculateStreak(sessions.map((s) => s.createdAt));

    return { practiceCount, avgScore, maxScore, streakDays };
  }

  /** 按方向获取近期记录 */
  private async getDirectionRecentSessions(userId: string, directionCode: string, limit: number) {
    const sessions = await this.prisma.interviewSession.findMany({
      where: { userId, directionCode, status: 'ENDED' },
      select: {
        id: true,
        directionCode: true,
        totalScore: true,
        level: true,
        mode: { select: { code: true, name: true } },
        duration: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return sessions.map((s) => ({
      id: s.id,
      directionCode: s.directionCode,
      score: s.totalScore ? Number(s.totalScore) : 0,
      grade: s.level,
      modeName: s.mode?.name || '模拟面试',
      duration: s.duration,
      createdAt: s.createdAt,
    }));
  }

  /** 按方向获取维度雷达图数据 */
  private async getDirectionRadarData(userId: string, directionCode: string) {
    // 获取方向的 ScoringRule
    const scoringRule = await this.getDirectionScoringRule(directionCode);

    if (!scoringRule) {
      return { dimensions: [] };
    }

    const dimensions = (scoringRule.dimensions as Array<{ name: string; weight: number }>) || [];
    const gradeThresholds = (scoringRule.gradeThresholds as Record<string, number>) || {};

    if (dimensions.length === 0) {
      return { dimensions: [] };
    }

    // 获取该方向已结束的 session IDs
    const sessions = await this.prisma.interviewSession.findMany({
      where: { userId, directionCode, status: 'ENDED' },
      select: { id: true },
    });
    const sessionIds = sessions.map((s) => s.id);

    if (sessionIds.length === 0) {
      return {
        dimensions: dimensions.map((d) => ({
          name: d.name,
          avgScore: 0,
          grade: 'D',
        })),
      };
    }

    // 按 dimension 聚合平均分
    const scoreAgg = await this.prisma.interviewScore.groupBy({
      by: ['dimension'],
      where: { sessionId: { in: sessionIds } },
      _avg: { score: true },
    });

    const scoreMap = new Map(scoreAgg.map((s) => [s.dimension, s._avg.score || 0]));

    return {
      dimensions: dimensions.map((d) => {
        const rawAvg = scoreMap.get(d.name) || 0;
        // 将 1-5 分制映射到百分制
        const avgScore = Math.round(rawAvg * 20 * 10) / 10;
        const grade = this.calculateGrade(avgScore, gradeThresholds);
        return { name: d.name, avgScore, grade };
      }),
    };
  }

  /** 获取方向的 ScoringRule（优先方向关联，其次默认规则） */
  private async getDirectionScoringRule(directionCode: string) {
    const direction = await this.prisma.interviewDirection.findUnique({
      where: { code: directionCode },
      select: { id: true },
    });
    if (!direction) return null;

    // 从方向关联获取
    const ruleDir = await this.prisma.scoringRuleDirection.findFirst({
      where: { directionId: direction.id },
      include: { rule: true },
    });
    if (ruleDir?.rule) return ruleDir.rule;

    // 使用默认规则
    return this.prisma.scoringRule.findFirst({
      where: { isDefault: true, status: 'active' },
    });
  }

  /** 根据分数和等级阈值计算等级 */
  private calculateGrade(score: number, thresholds: Record<string, number>): string {
    if (score >= (thresholds.excellent || 85)) return 'S';
    if (score >= (thresholds.good || 70)) return 'A';
    if (score >= (thresholds.pass || 60)) return 'B';
    if (score >= (thresholds.fail || 40)) return 'C';
    return 'D';
  }

  /** 按方向获取通关进度 */
  private async getDirectionProgress(userId: string, directionId: string | undefined) {
    if (!directionId) {
      return { totalPoints: 0, practicedPoints: 0, masteredPoints: 0, masteryRate: 0 };
    }

    const trackings = await this.prisma.skillTracking.findMany({
      where: { userId, directionId },
      select: { mastery: true },
    });

    const totalPoints = trackings.length;
    const practicedPoints = trackings.filter((t) => t.mastery > 0).length;
    const masteredPoints = trackings.filter((t) => t.mastery >= 70).length;
    const masteryRate =
      totalPoints > 0 ? Math.round((masteredPoints / totalPoints) * 1000) / 10 : 0;

    return { totalPoints, practicedPoints, masteredPoints, masteryRate };
  }

  /** 获取近 3 个月日历热力图数据 */
  private async getCalendarHeatmapData(userId: string) {
    const now = new Date();
    const threeMonthsAgo = new Date(now);
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

    const sessions = await this.prisma.interviewSession.findMany({
      where: {
        userId,
        status: 'ENDED',
        createdAt: { gte: threeMonthsAgo },
      },
      select: { createdAt: true },
    });

    // 按日期聚合练习次数
    const dateCount = new Map<string, number>();
    for (const s of sessions) {
      const d = new Date(s.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      dateCount.set(key, (dateCount.get(key) || 0) + 1);
    }

    return Array.from(dateCount.entries())
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  /** 检查用户是否有关联简历 */
  private async checkUserHasResume(userId: string): Promise<boolean> {
    const count = await this.prisma.resume.count({
      where: { userId },
    });
    return count > 0;
  }

  /** 生成 AI 教练提示（规则模板） */
  private generateCoachTip(
    stats: { streakDays: number; practiceCount: number },
    radarData: { dimensions: Array<{ name: string; avgScore: number }> },
    hasResume: boolean,
  ): string {
    // 优先级 1：连续天数提醒
    if (stats.streakDays >= 7) {
      return `你已连续${stats.streakDays}天练习，保持节奏！`;
    }

    // 优先级 2：薄弱维度提醒
    const weakDim = radarData.dimensions.find((d) => d.avgScore > 0 && d.avgScore < 60);
    if (weakDim) {
      return `${weakDim.name}是你的薄弱项，建议专项突破`;
    }

    // 优先级 3：简历未关联提醒
    if (!hasResume) {
      return '关联简历可获得更精准的面试体验';
    }

    // 优先级 4：默认鼓励语
    if (stats.practiceCount > 0) {
      return '每一次练习，都让你离Offer更近一步';
    }

    return '开始你的第一次面试练习吧！';
  }

  /** 构建空态 Dashboard 数据 */
  private buildEmptyDashboard(
    directions: Array<{ code: string; name: string; icon: string | null; isPrimary: boolean }>,
  ) {
    return {
      stats: { practiceCount: 0, avgScore: 0, maxScore: 0, streakDays: 0 },
      recentSessions: [],
      radarData: { dimensions: [] },
      progress: { totalPoints: 0, practicedPoints: 0, masteredPoints: 0, masteryRate: 0 },
      calendarData: [],
      aiCoachTip: '开始你的第一次面试练习吧！',
      hasResume: false,
      directions,
      currentDirectionCode: null,
    };
  }

  // ── 用户自建方向 ──

  async generateDirectionConfig(
    userId: string,
    name: string,
    description: string,
    jdText?: string,
  ) {
    const modelConfig = await this.getDefaultModelConfig(userId);
    const result = await aiInterviewClient.post<any>('/ai/interview/direction/generate', {
      name,
      description,
      jd_text: jdText,
      model_config_data: modelConfig,
    });
    return result;
  }

  async createUserDirection(
    userId: string,
    data: {
      name: string;
      code: string;
      knowledgeMap: any;
      scoringDimensions: any;
      levelRules: any;
      description?: string;
    },
  ) {
    // 检查用户自建方向数量限制
    const userDirectionCount = await this.prisma.interviewDirection.count({
      where: { createdBy: userId },
    });
    if (userDirectionCount >= 5) {
      throw new BadRequestException('最多创建 5 个自定义方向');
    }

    // 检查 code 唯一性
    const existing = await this.prisma.interviewDirection.findUnique({
      where: { code: data.code },
    });
    if (existing) {
      throw new BadRequestException('方向代码已存在');
    }

    // 找到或创建"自定义"分类
    let customCategory = await this.prisma.directionCategory.findFirst({
      where: { code: 'custom' },
    });
    if (!customCategory) {
      customCategory = await this.prisma.directionCategory.create({
        data: {
          code: 'custom',
          name: '自定义',
          icon: '✨',
          sortOrder: 99,
          enabled: true,
        },
      });
    }

    return this.prisma.interviewDirection.create({
      data: {
        code: data.code,
        name: data.name,
        categoryCode: customCategory.code,
        knowledgeMap: data.knowledgeMap,
        scoringDimensions: data.scoringDimensions,
        levelRules: data.levelRules,
        minRounds: 8,
        maxRounds: 12,
        maxProbe: 3,
        timeout: 180,
        isActive: true,
        isSystem: false,
        createdBy: userId,
      },
    });
  }

  async deleteUserDirection(userId: string, directionId: string) {
    const direction = await this.prisma.interviewDirection.findUnique({
      where: { id: directionId },
    });
    if (!direction || direction.createdBy !== userId) {
      throw new NotFoundException('方向不存在');
    }
    if (direction.isSystem) {
      throw new BadRequestException('系统方向不可删除');
    }
    return this.prisma.interviewDirection.delete({ where: { id: directionId } });
  }

  // ── 管理后台 ──

  // 方向
  async listDirections() {
    return this.prisma.interviewDirection.findMany({ orderBy: { sortOrder: 'asc' } });
  }

  async getDirection(id: string) {
    const dir = await this.prisma.interviewDirection.findUnique({ where: { id } });
    if (!dir) throw new NotFoundException('方向不存在');
    return dir;
  }

  async createDirection(dto: CreateDirectionDto) {
    return this.prisma.interviewDirection.create({ data: dto as any });
  }

  async updateDirection(id: string, dto: UpdateDirectionDto) {
    await this.getDirection(id);
    if (dto.levelRules) {
      this.validateLevelRules(
        dto.levelRules as Record<string, { name?: string; min: number; max: number }>,
      );
    }
    return this.prisma.interviewDirection.update({ where: { id }, data: dto as any });
  }

  /**
   * 校验 levelRules：区间不重叠、无间隙、min < max
   */
  private validateLevelRules(rules: Record<string, { name?: string; min: number; max: number }>) {
    const entries = Object.entries(rules);
    if (entries.length === 0) {
      throw new BadRequestException('等级规则不能为空');
    }

    const sorted = entries
      .map(([level, rule]) => ({ level, min: rule.min, max: rule.max }))
      .sort((a, b) => a.min - b.min);

    for (let i = 0; i < sorted.length; i++) {
      const { level, min, max } = sorted[i];
      if (min >= max) {
        throw new BadRequestException(`等级 ${level} 的最低分必须小于最高分 (当前: ${min}-${max})`);
      }
      if (i > 0 && sorted[i - 1].max !== min) {
        throw new BadRequestException(
          `等级 ${sorted[i - 1].level} 和 ${level} 之间存在间隙或重叠 (期望 ${sorted[i - 1].max} == ${min})`,
        );
      }
    }
  }

  async deleteDirection(id: string) {
    await this.getDirection(id);
    return this.prisma.interviewDirection.delete({ where: { id } });
  }

  async toggleDirection(id: string) {
    const dir = await this.getDirection(id);
    return this.prisma.interviewDirection.update({
      where: { id },
      data: { isActive: !dir.isActive },
    });
  }

  // 分类
  async listCategories() {
    return this.prisma.directionCategory.findMany({ orderBy: { sortOrder: 'asc' } });
  }

  async createCategory(dto: CreateCategoryDto) {
    return this.prisma.directionCategory.create({ data: dto as any });
  }

  async updateCategory(id: string, dto: UpdateCategoryDto) {
    return this.prisma.directionCategory.update({ where: { id }, data: dto as any });
  }

  async deleteCategory(id: string) {
    return this.prisma.directionCategory.delete({ where: { id } });
  }

  // 提示词
  async listPrompts(type?: string) {
    const where: any = {};
    if (type) where.type = type;
    return this.prisma.promptTemplate.findMany({ where, orderBy: { createdAt: 'desc' } });
  }

  async getPrompt(id: string) {
    const prompt = await this.prisma.promptTemplate.findUnique({ where: { id } });
    if (!prompt) throw new NotFoundException('提示词不存在');
    return prompt;
  }

  async createPrompt(dto: CreatePromptDto) {
    return this.prisma.promptTemplate.create({ data: dto as any });
  }

  async updatePrompt(id: string, dto: UpdatePromptDto) {
    await this.getPrompt(id);
    return this.prisma.promptTemplate.update({ where: { id }, data: dto as any });
  }

  async deletePrompt(id: string) {
    await this.getPrompt(id);
    return this.prisma.promptTemplate.delete({ where: { id } });
  }

  // 追问策略
  async listFollowupRules() {
    return this.prisma.followupRule.findMany({ orderBy: { priority: 'asc' } });
  }

  async createFollowupRule(dto: CreateFollowupRuleDto) {
    return this.prisma.followupRule.create({ data: dto as any });
  }

  async updateFollowupRule(id: string, dto: UpdateFollowupRuleDto) {
    return this.prisma.followupRule.update({ where: { id }, data: dto as any });
  }

  async deleteFollowupRule(id: string) {
    return this.prisma.followupRule.delete({ where: { id } });
  }

  // 语气规则
  async listToneRules() {
    return this.prisma.toneRule.findMany({ orderBy: { priority: 'asc' } });
  }

  async createToneRule(dto: CreateToneRuleDto) {
    return this.prisma.toneRule.create({ data: dto as any });
  }

  async updateToneRule(id: string, dto: UpdateToneRuleDto) {
    return this.prisma.toneRule.update({ where: { id }, data: dto as any });
  }

  async deleteToneRule(id: string) {
    return this.prisma.toneRule.delete({ where: { id } });
  }

  // 阶段配置
  async listPhaseConfigs() {
    return this.prisma.phaseConfig.findMany({ orderBy: { sortOrder: 'asc' } });
  }

  async updatePhaseConfig(id: string, dto: UpdatePhaseConfigDto) {
    return this.prisma.phaseConfig.update({ where: { id }, data: dto as any });
  }

  // 模型配置
  async listModelConfigs() {
    return this.prisma.interviewModelConfig.findMany();
  }

  async createModelConfig(dto: CreateModelConfigDto) {
    return this.prisma.interviewModelConfig.create({ data: dto as any });
  }

  async updateModelConfig(id: string, dto: UpdateModelConfigDto) {
    return this.prisma.interviewModelConfig.update({ where: { id }, data: dto as any });
  }

  async deleteModelConfig(id: string) {
    return this.prisma.interviewModelConfig.delete({ where: { id } });
  }

  // ── 私有方法 ──

  private async getSessionOrThrow(sessionId: string, userId: string) {
    const session = await this.prisma.interviewSession.findUnique({ where: { id: sessionId } });
    if (!session || session.userId !== userId) {
      throw new NotFoundException('面试会话不存在');
    }
    return session;
  }

  private mapSessionToDto(session: any) {
    return {
      id: session.id,
      userId: session.userId,
      directionCode: session.directionCode,
      resumeId: session.resumeId,
      jdText: session.jdText,
      status: session.status,
      currentRound: session.currentRound,
      maxRounds: session.maxRounds,
      totalScore: session.totalScore ? Number(session.totalScore) : null,
      level: session.level,
      metadata: session.metadata,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
    };
  }

  private async getDefaultModelConfig(userId?: string) {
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

  private async isLastRound(sessionId: string): Promise<boolean> {
    const session = await this.prisma.interviewSession.findUnique({ where: { id: sessionId } });
    return session ? session.currentRound >= session.maxRounds : false;
  }

  private async updateDirectionLevel(
    userId: string,
    directionCode: string,
    score: number,
    level: string,
  ) {
    const existing = await this.prisma.directionLevel.findUnique({
      where: { userId_directionCode: { userId, directionCode } },
    });

    const recentScores = (existing?.recentScores as number[]) ?? [];
    recentScores.push(score);
    // 保留最近 10 次分数
    const trimmedScores = recentScores.slice(-10);

    await this.prisma.directionLevel.upsert({
      where: { userId_directionCode: { userId, directionCode } },
      update: {
        level,
        weightedScore: score,
        recentScores: trimmedScores,
      },
      create: {
        userId,
        directionCode,
        level,
        weightedScore: score,
        recentScores: trimmedScores,
      },
    });
  }

  // ── 数据分析 ──

  async getAnalyticsOverview() {
    const [totalSessions, totalUsers, scoreResult, topDirections] = await Promise.all([
      this.prisma.interviewSession.count({ where: { status: 'ENDED' } }),
      this.prisma.interviewSession
        .groupBy({ by: ['userId'], where: { status: 'ENDED' } })
        .then((r) => r.length),
      this.prisma.interviewReport.aggregate({ _avg: { totalScore: true } }),
      this.prisma.interviewSession.groupBy({
        by: ['directionCode'],
        where: { status: 'ENDED' },
        _count: { directionCode: true },
        orderBy: { _count: { directionCode: 'desc' } },
        take: 5,
      }),
    ]);

    return {
      totalSessions,
      totalUsers,
      averageScore: Math.round(Number(scoreResult._avg.totalScore ?? 0) * 10) / 10,
      topDirections: topDirections.map((d) => ({
        directionCode: d.directionCode,
        count: d._count.directionCode,
      })),
    };
  }

  async getAnalyticsTrend(period: string = '7d') {
    const days = period === '90d' ? 90 : period === '30d' ? 30 : 7;
    const since = new Date();
    since.setDate(since.getDate() - days);

    const sessions = await this.prisma.interviewSession.findMany({
      where: { status: 'ENDED', createdAt: { gte: since } },
      select: { createdAt: true, id: true },
    });

    const sessionIds = sessions.map((s) => s.id);
    const reports =
      sessionIds.length > 0
        ? await this.prisma.interviewReport.findMany({
            where: { sessionId: { in: sessionIds } },
            select: { sessionId: true, totalScore: true },
          })
        : [];

    const scoreMap = new Map(reports.map((r) => [r.sessionId, r.totalScore]));

    // 按日聚合
    const dailyMap = new Map<string, { count: number; totalScore: number }>();
    for (const s of sessions) {
      const day = s.createdAt.toISOString().slice(0, 10);
      const entry = dailyMap.get(day) ?? { count: 0, totalScore: 0 };
      entry.count++;
      entry.totalScore += Number(scoreMap.get(s.id) ?? 0);
      dailyMap.set(day, entry);
    }

    const trend: Array<{ date: string; count: number; averageScore: number }> = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const day = d.toISOString().slice(0, 10);
      const entry = dailyMap.get(day);
      trend.push({
        date: day,
        count: entry?.count ?? 0,
        averageScore: entry ? Math.round((entry.totalScore / entry.count) * 10) / 10 : 0,
      });
    }

    return trend;
  }

  async getAnalyticsUserDetail(userId: string) {
    const sessions = await this.prisma.interviewSession.findMany({
      where: { userId, status: 'ENDED' },
      select: {
        id: true,
        directionCode: true,
        createdAt: true,
        report: { select: { totalScore: true, level: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return sessions.map((s) => ({
      id: s.id,
      directionCode: s.directionCode,
      totalScore: s.report?.totalScore ?? null,
      level: s.report?.level ?? null,
      createdAt: s.createdAt,
    }));
  }

  // ── 系统配置 ──

  async listSystemConfigs() {
    return this.prisma.systemConfig.findMany({ orderBy: { configKey: 'asc' } });
  }

  async createSystemConfig(dto: CreateSystemConfigDto) {
    return this.prisma.systemConfig.create({
      data: {
        configKey: dto.configKey,
        configValue: dto.configValue,
        description: dto.description ?? null,
      },
    });
  }

  async updateSystemConfig(id: string, dto: UpdateSystemConfigDto) {
    const existing = await this.prisma.systemConfig.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('系统配置不存在');
    return this.prisma.systemConfig.update({
      where: { id },
      data: { configValue: dto.configValue, description: dto.description },
    });
  }

  async deleteSystemConfig(id: string) {
    const existing = await this.prisma.systemConfig.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('系统配置不存在');
    return this.prisma.systemConfig.delete({ where: { id } });
  }

  // ── M02 方向管理 ──

  async getDirectionList(filters: DirectionListQueryDto) {
    const where: any = {};
    if (filters.status === 'active') where.isActive = true;
    if (filters.status === 'inactive') where.isActive = false;
    if (filters.industry) where.industry = filters.industry;
    if (filters.category) where.category = filters.category;

    return this.prisma.interviewDirection.findMany({
      where,
      include: { _count: { select: { knowledgePoints: true } } },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async getDirectionDetail(code: string) {
    const dir = await this.prisma.interviewDirection.findUnique({
      where: { code },
      include: { knowledgePoints: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!dir) throw new NotFoundException('方向不存在');
    return dir;
  }

  async createDirectionM02(dto: CreateDirectionM02Dto) {
    const existing = await this.prisma.interviewDirection.findUnique({ where: { code: dto.code } });
    if (existing) throw new BadRequestException('方向代码已存在');
    return this.prisma.interviewDirection.create({
      data: {
        code: dto.code,
        name: dto.name,
        industry: dto.industry,
        category: dto.category,
        icon: dto.icon,
        description: dto.description,
        sortOrder: dto.sortOrder ?? 0,
        categoryCode: 'tech',
        knowledgeMap: {},
        scoringDimensions: [],
        levelRules: {},
      },
    });
  }

  async updateDirectionM02(code: string, dto: UpdateDirectionM02Dto) {
    const dir = await this.prisma.interviewDirection.findUnique({ where: { code } });
    if (!dir) throw new NotFoundException('方向不存在');
    return this.prisma.interviewDirection.update({
      where: { code },
      data: {
        name: dto.name,
        icon: dto.icon,
        description: dto.description,
        industry: dto.industry,
        category: dto.category,
        sortOrder: dto.sortOrder,
      },
    });
  }

  async deleteDirectionM02(code: string) {
    const dir = await this.prisma.interviewDirection.findUnique({ where: { code } });
    if (!dir) throw new NotFoundException('方向不存在');
    const sessionCount = await this.prisma.interviewSession.count({
      where: { directionCode: code },
    });
    if (sessionCount > 0) {
      throw new BadRequestException('该方向已有面试记录，无法删除，请禁用');
    }
    return this.prisma.interviewDirection.delete({ where: { code } });
  }

  async toggleDirectionM02(code: string) {
    const dir = await this.prisma.interviewDirection.findUnique({ where: { code } });
    if (!dir) throw new NotFoundException('方向不存在');
    const updated = await this.prisma.interviewDirection.update({
      where: { code },
      data: { isActive: !dir.isActive },
    });
    return { status: updated.isActive ? 'active' : 'inactive' };
  }

  async reorderDirections(dto: ReorderDirectionsDto) {
    await this.prisma.$transaction(
      dto.items.map((item) =>
        this.prisma.interviewDirection.update({
          where: { code: item.code },
          data: { sortOrder: item.sortOrder },
        }),
      ),
    );
  }

  // ── 知识点 ──

  async getKnowledgePoints(directionCode: string, category?: string) {
    const dir = await this.prisma.interviewDirection.findUnique({ where: { code: directionCode } });
    if (!dir) throw new NotFoundException('方向不存在');
    const where: any = { directionId: dir.id };
    if (category) where.category = category;
    return this.prisma.knowledgePoint.findMany({
      where,
      orderBy: { sortOrder: 'asc' },
    });
  }

  async createKnowledgePoint(directionCode: string, dto: CreateKnowledgePointDto) {
    const dir = await this.prisma.interviewDirection.findUnique({ where: { code: directionCode } });
    if (!dir) throw new NotFoundException('方向不存在');
    return this.prisma.knowledgePoint.create({
      data: {
        directionId: dir.id,
        name: dto.name,
        category: dto.category,
        difficulty: dto.difficulty ?? 'medium',
        description: dto.description,
        sortOrder: dto.sortOrder ?? 0,
      },
    });
  }

  async updateKnowledgePoint(id: string, dto: UpdateKnowledgePointDto) {
    const kp = await this.prisma.knowledgePoint.findUnique({ where: { id } });
    if (!kp) throw new NotFoundException('知识点不存在');
    return this.prisma.knowledgePoint.update({ where: { id }, data: dto });
  }

  async deleteKnowledgePoint(id: string) {
    const kp = await this.prisma.knowledgePoint.findUnique({ where: { id } });
    if (!kp) throw new NotFoundException('知识点不存在');
    return this.prisma.knowledgePoint.delete({ where: { id } });
  }

  async reorderKnowledgePoints(dto: ReorderKnowledgePointsDto) {
    await this.prisma.$transaction(
      dto.items.map((item) =>
        this.prisma.knowledgePoint.update({
          where: { id: item.id },
          data: { sortOrder: item.sortOrder },
        }),
      ),
    );
  }

  // ── 用户方向绑定 ──

  async bindUserDirection(userId: string, dto: BindUserDirectionDto) {
    const dir = await this.prisma.interviewDirection.findUnique({
      where: { code: dto.directionCode },
    });
    if (!dir || !dir.isActive) throw new NotFoundException('方向不存在或未启用');

    const existing = await this.prisma.userDirection.findUnique({
      where: { userId_directionId: { userId, directionId: dir.id } },
    });
    if (existing) throw new BadRequestException('已绑定该方向');

    if (dto.isPrimary) {
      await this.prisma.userDirection.updateMany({
        where: { userId, isPrimary: true },
        data: { isPrimary: false },
      });
    }

    return this.prisma.userDirection.create({
      data: {
        userId,
        directionId: dir.id,
        targetGoal: dto.targetGoal,
        deadline: dto.deadline ? new Date(dto.deadline) : null,
        isPrimary: dto.isPrimary ?? false,
      },
      include: { direction: true },
    });
  }

  async updateUserDirectionBind(userId: string, id: string, dto: UpdateUserDirectionDto) {
    const ud = await this.prisma.userDirection.findUnique({ where: { id } });
    if (!ud || ud.userId !== userId) throw new NotFoundException('绑定记录不存在');
    return this.prisma.userDirection.update({
      where: { id },
      data: {
        targetGoal: dto.targetGoal,
        deadline: dto.deadline ? new Date(dto.deadline) : null,
      },
    });
  }

  async removeUserDirection(userId: string, id: string) {
    const ud = await this.prisma.userDirection.findUnique({ where: { id } });
    if (!ud || ud.userId !== userId) throw new NotFoundException('绑定记录不存在');
    return this.prisma.userDirection.delete({ where: { id } });
  }

  async setPrimaryDirection(userId: string, id: string) {
    const ud = await this.prisma.userDirection.findUnique({ where: { id } });
    if (!ud || ud.userId !== userId) throw new NotFoundException('绑定记录不存在');
    await this.prisma.userDirection.updateMany({
      where: { userId, isPrimary: true },
      data: { isPrimary: false },
    });
    return this.prisma.userDirection.update({
      where: { id },
      data: { isPrimary: true },
      include: { direction: true },
    });
  }

  private calculateStreak(dates: Date[]): number {
    if (dates.length === 0) return 0;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const uniqueDays = [
      ...new Set(
        dates.map((d) => {
          const date = new Date(d);
          date.setHours(0, 0, 0, 0);
          return date.getTime();
        }),
      ),
    ].sort((a, b) => b - a);

    // 检查今天或昨天是否有面试
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (uniqueDays[0] !== today.getTime() && uniqueDays[0] !== yesterday.getTime()) {
      return 0;
    }

    let streak = 1;
    for (let i = 1; i < uniqueDays.length; i++) {
      const prev = new Date(uniqueDays[i - 1]);
      const curr = new Date(uniqueDays[i]);
      const diffDays = (prev.getTime() - curr.getTime()) / (1000 * 60 * 60 * 24);
      if (diffDays === 1) {
        streak++;
      } else {
        break;
      }
    }
    return streak;
  }

  // ── M03 面试模式 ──

  async listModes(directionCode?: string, status?: string) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = {};
    if (status) where.status = status;
    if (directionCode) {
      where.directions = { some: { direction: { code: directionCode } } };
    }
    return this.prisma.interviewMode.findMany({
      where,
      include: { directions: { include: { direction: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getMode(id: string) {
    const mode = await this.prisma.interviewMode.findUnique({
      where: { id },
      include: {
        directions: { include: { direction: true } },
        promptTemplate: true,
        scoringRule: true,
      },
    });
    if (!mode) throw new NotFoundException('面试模式不存在');
    return mode;
  }

  async createMode(dto: CreateModeDto) {
    const { directionIds, ...data } = dto;
    if (dto.durationMin >= dto.durationMax) {
      throw new BadRequestException('durationMin 必须小于 durationMax');
    }
    const existing = await this.prisma.interviewMode.findUnique({ where: { code: dto.code } });
    if (existing) throw new BadRequestException('模式代码已存在');
    return this.prisma.interviewMode.create({
      data: {
        ...data,
        directions: directionIds
          ? { create: directionIds.map((directionId) => ({ directionId })) }
          : undefined,
      },
      include: { directions: { include: { direction: true } } },
    });
  }

  async updateMode(id: string, dto: UpdateModeDto) {
    await this.getMode(id);
    if (
      dto.durationMin !== undefined &&
      dto.durationMax !== undefined &&
      dto.durationMin >= dto.durationMax
    ) {
      throw new BadRequestException('durationMin 必须小于 durationMax');
    }
    return this.prisma.interviewMode.update({
      where: { id },
      data: dto,
      include: { directions: { include: { direction: true } } },
    });
  }

  async deleteMode(id: string) {
    const mode = await this.getMode(id);
    if (mode.isDefault) throw new BadRequestException('内置模式不可删除');
    return this.prisma.interviewMode.delete({ where: { id } });
  }

  async updateModeDirections(id: string, dto: UpdateModeDirectionsDto) {
    await this.getMode(id);
    await this.prisma.interviewModeDirection.deleteMany({ where: { modeId: id } });
    await this.prisma.interviewModeDirection.createMany({
      data: dto.directionIds.map((directionId) => ({ modeId: id, directionId })),
    });
    return this.getMode(id);
  }

  async listActiveModes(directionCode?: string) {
    return this.listModes(directionCode, 'active');
  }

  // ── M03 系统提示词 ──

  async listSystemPrompts(directionCode?: string, status?: string) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = {};
    if (status) where.status = status;
    if (directionCode) {
      where.directions = { some: { direction: { code: directionCode } } };
    }
    return this.prisma.systemPromptTemplate.findMany({
      where,
      include: { directions: { include: { direction: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getSystemPrompt(id: string) {
    const prompt = await this.prisma.systemPromptTemplate.findUnique({
      where: { id },
      include: { directions: { include: { direction: true } } },
    });
    if (!prompt) throw new NotFoundException('系统提示词不存在');
    return prompt;
  }

  async createSystemPrompt(dto: CreateSystemPromptDto) {
    const { directionIds, ...data } = dto;
    return this.prisma.systemPromptTemplate.create({
      data: {
        ...data,
        directions: directionIds
          ? { create: directionIds.map((directionId) => ({ directionId })) }
          : undefined,
      },
      include: { directions: { include: { direction: true } } },
    });
  }

  async updateSystemPrompt(id: string, dto: UpdateSystemPromptDto) {
    await this.getSystemPrompt(id);
    return this.prisma.systemPromptTemplate.update({
      where: { id },
      data: dto,
      include: { directions: { include: { direction: true } } },
    });
  }

  async deleteSystemPrompt(id: string) {
    const prompt = await this.getSystemPrompt(id);
    if (prompt.isDefault) throw new BadRequestException('默认提示词模板不可删除');
    return this.prisma.systemPromptTemplate.delete({ where: { id } });
  }

  async updatePromptDirections(id: string, dto: UpdatePromptDirectionsDto) {
    await this.getSystemPrompt(id);
    await this.prisma.systemPromptDirection.deleteMany({ where: { promptId: id } });
    await this.prisma.systemPromptDirection.createMany({
      data: dto.directionIds.map((directionId) => ({ promptId: id, directionId })),
    });
    return this.getSystemPrompt(id);
  }

  async previewPrompt(id: string, dto: PreviewPromptDto) {
    const prompt = await this.getSystemPrompt(id);
    return {
      personaPrompt: replaceVariables(prompt.personaPrompt, dto.variables),
      questioningPrompt: replaceVariables(prompt.questioningPrompt, dto.variables),
      followupPrompt: replaceVariables(prompt.followupPrompt, dto.variables),
      scoringPrompt: replaceVariables(prompt.scoringPrompt, dto.variables),
      closingPrompt: replaceVariables(prompt.closingPrompt, dto.variables),
      reverseAskPrompt: replaceVariables(prompt.reverseAskPrompt, dto.variables),
    };
  }

  // ── M04 评分规则 CRUD ──

  async listScoringRules(query: ScoringRuleListQueryDto) {
    const where: Record<string, unknown> = {};
    if (query.status) where.status = query.status;
    if (query.directionCode) {
      where.directions = { some: { direction: { code: query.directionCode } } };
    }
    return this.prisma.scoringRule.findMany({
      where,
      include: { directions: { include: { direction: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getScoringRule(id: string) {
    const rule = await this.prisma.scoringRule.findUnique({
      where: { id },
      include: { directions: { include: { direction: true } }, modeReferences: true },
    });
    if (!rule) throw new NotFoundException({ code: 'NOT_FOUND', message: '评分规则不存在' });
    return rule;
  }

  async createScoringRule(dto: CreateScoringRuleDto) {
    this.validateDimensions(dto.dimensions);
    this.validateGradeThresholds(dto.gradeThresholds);
    return this.prisma.scoringRule.create({
      data: {
        name: dto.name,
        dimensions: dto.dimensions as unknown as object[],
        gradeThresholds: dto.gradeThresholds as unknown as object,
        passScore: dto.passScore ?? 60,
        status: dto.status ?? 'draft',
        isDefault: dto.isDefault ?? false,
        directions: dto.directionIds
          ? { create: dto.directionIds.map((id: string) => ({ directionId: id })) }
          : undefined,
      },
      include: { directions: { include: { direction: true } } },
    });
  }

  async updateScoringRule(id: string, dto: UpdateScoringRuleDto) {
    await this.getScoringRule(id);
    if (dto.dimensions) this.validateDimensions(dto.dimensions);
    if (dto.gradeThresholds) this.validateGradeThresholds(dto.gradeThresholds);
    return this.prisma.scoringRule.update({
      where: { id },
      data: {
        ...(dto.name && { name: dto.name }),
        ...(dto.dimensions && { dimensions: dto.dimensions as unknown as object[] }),
        ...(dto.gradeThresholds && { gradeThresholds: dto.gradeThresholds as unknown as object }),
        ...(dto.passScore !== undefined && { passScore: dto.passScore }),
        ...(dto.status && { status: dto.status }),
      },
      include: { directions: { include: { direction: true } } },
    });
  }

  async deleteScoringRule(id: string) {
    const rule = await this.getScoringRule(id);
    if (rule.isDefault) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: '默认评分规则不可删除' });
    }
    await this.prisma.scoringRule.delete({ where: { id } });
  }

  async updateScoringRuleDirections(id: string, dto: UpdateScoringRuleDirectionsDto) {
    await this.getScoringRule(id);
    await this.prisma.$transaction([
      this.prisma.scoringRuleDirection.deleteMany({ where: { ruleId: id } }),
      this.prisma.scoringRuleDirection.createMany({
        data: dto.directionIds.map((directionId: string) => ({ ruleId: id, directionId })),
      }),
    ]);
  }

  private validateDimensions(dimensions: { weight: number }[]) {
    const totalWeight = dimensions.reduce((sum, d) => sum + d.weight, 0);
    if (Math.abs(totalWeight - 1.0) > 0.01) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: `维度权重总和必须为1.0，当前为${totalWeight.toFixed(2)}`,
      });
    }
  }

  private validateGradeThresholds(thresholds: {
    excellent: number;
    good: number;
    pass: number;
    fail: number;
  }) {
    if (
      !(
        thresholds.excellent > thresholds.good &&
        thresholds.good > thresholds.pass &&
        thresholds.pass > thresholds.fail
      )
    ) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: '等级阈值必须递减: excellent > good > pass > fail',
      });
    }
  }

  // ── M04 Wrapup ──

  async wrapupSession(sessionId: string, dto: WrapupDto) {
    const session = await this.prisma.interviewSession.findUnique({
      where: { id: sessionId },
    });
    if (!session) throw new NotFoundException({ code: 'NOT_FOUND', message: '面试会话不存在' });

    // 幂等性检查：Session 已为 ENDED 状态时返回幂等成功响应
    if (session.status === 'ENDED') {
      const existingScores = await this.prisma.interviewScore.count({ where: { sessionId } });
      return {
        scoreCount: existingScores,
        trackingUpdated: 0,
        trackingCreated: 0,
        idempotent: true,
      };
    }

    // 获取 direction id（SkillTracking.directionId 是 ID 不是 code）
    const direction = await this.prisma.interviewDirection.findUnique({
      where: { code: session.directionCode },
      select: { id: true },
    });
    if (!direction) throw new NotFoundException({ code: 'NOT_FOUND', message: '面试方向不存在' });

    return this.prisma.$transaction(async (tx) => {
      // 1. 批量写入 InterviewScore
      await tx.interviewScore.createMany({
        data: dto.scores.map((s) => ({
          sessionId,
          knowledgePointId: s.knowledgePointId,
          dimension: s.dimension,
          score: s.score,
          feedback: s.feedback ?? null,
        })),
      });

      // 2. 批量 upsert SkillTracking
      const allKpIds = [
        ...new Set(dto.scores.map((s) => s.knowledgePointId).filter(Boolean)),
      ] as string[];
      let trackingUpdated = 0;
      let trackingCreated = 0;

      // 批量查询已有追踪
      const existingTrackings = await tx.skillTracking.findMany({
        where: {
          userId: session.userId,
          knowledgePointId: { in: allKpIds },
        },
      });
      const existingMap = new Map(existingTrackings.map((t) => [t.knowledgePointId, t]));

      for (const kpId of allKpIds) {
        const kpScores = dto.scores.filter((s) => s.knowledgePointId === kpId);
        const avgScore = kpScores.reduce((sum, s) => sum + s.score, 0) / kpScores.length;
        const isPass = avgScore >= 3;

        const existing = existingMap.get(kpId);
        if (existing) {
          const totalPractice = existing.totalPractice + 1;
          const passPractice = existing.passPractice + (isPass ? 1 : 0);
          await tx.skillTracking.update({
            where: { id: existing.id },
            data: {
              totalPractice,
              passPractice,
              mastery: Math.round((passPractice / totalPractice) * 100),
              lastPracticeAt: new Date(),
              source: 'interview',
              sourceDetail: `session:${sessionId}`,
            },
          });
          trackingUpdated++;
        } else {
          await tx.skillTracking.create({
            data: {
              userId: session.userId,
              directionId: direction.id,
              knowledgePointId: kpId,
              totalPractice: 1,
              passPractice: isPass ? 1 : 0,
              mastery: isPass ? 100 : 0,
              lastPracticeAt: new Date(),
              source: 'interview',
              sourceDetail: `session:${sessionId}`,
            },
          });
          trackingCreated++;
        }
      }

      // 3. 更新 Session 状态
      await tx.interviewSession.update({
        where: { id: sessionId },
        data: {
          status: 'ENDED',
          metadata: {
            ...((session.metadata as Record<string, unknown>) || {}),
            overallScore: dto.overallScore,
            endReason: dto.endReason,
            topicsCovered: dto.topicsCovered,
            topicsWeak: dto.topicsWeak,
          },
        },
      });

      return {
        scoreCount: dto.scores.length,
        trackingUpdated,
        trackingCreated,
      };
    });
  }
}

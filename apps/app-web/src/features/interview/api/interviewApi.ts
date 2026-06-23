import { apiClient } from '@fatnet/http-client';
import { INTERVIEW } from './endpoints';
import type {
  InterviewSession,
  InterviewSessionDetail,
  CreateSessionDto,
  DashboardData,
  DashboardFullData,
  DirectionCategory,
  HistoryResponse,
  TrendItem,
  InterviewDirection,
  DirectionCategoryAdmin,
  PromptTemplate,
  FollowupRule,
  ToneRule,
  PhaseConfig,
  InterviewModelConfig,
  AnalyticsOverview,
  AnalyticsTrendItem,
  AnalyticsUserSession,
  SystemConfig,
  GenerateDirectionDto,
  GeneratedDirectionConfig,
  CreateUserDirectionDto,
  UserDirection,
  Direction,
  DirectionDetail,
  KnowledgePointItem,
  UserDirectionBind,
  InterviewMode,
  SystemPromptTemplateDetail,
  PromptPreviewResult,
  ScoringRule,
  ScoringRuleListQuery,
  CreateScoringRuleDto,
  UpdateScoringRuleDto,
  WrapupDto,
  WrapupResult,
} from './types';

// ── 会话管理 ──

export async function createSession(dto: CreateSessionDto): Promise<InterviewSession> {
  const { data } = await apiClient.post<{ success: boolean; data: InterviewSession }>(
    INTERVIEW.createSession,
    dto,
  );
  return data.data;
}

export async function getSession(id: string): Promise<InterviewSessionDetail> {
  const { data } = await apiClient.get<{ success: boolean; data: InterviewSessionDetail }>(
    INTERVIEW.session(id),
  );
  return data.data;
}

export async function startSession(id: string): Promise<InterviewSession> {
  const { data } = await apiClient.post<{ success: boolean; data: InterviewSession }>(
    INTERVIEW.startSession(id),
  );
  return data.data;
}

export async function pauseSession(id: string): Promise<InterviewSession> {
  const { data } = await apiClient.post<{ success: boolean; data: InterviewSession }>(
    INTERVIEW.pauseSession(id),
  );
  return data.data;
}

export async function resumeSession(id: string): Promise<InterviewSession> {
  const { data } = await apiClient.post<{ success: boolean; data: InterviewSession }>(
    INTERVIEW.resumeSession(id),
  );
  return data.data;
}

export async function endSession(id: string): Promise<InterviewSession> {
  const { data } = await apiClient.post<{ success: boolean; data: InterviewSession }>(
    INTERVIEW.endSession(id),
  );
  return data.data;
}

// ── Dashboard ──

export async function getDashboard(): Promise<DashboardData> {
  const { data } = await apiClient.get<{ success: boolean; data: DashboardData }>(
    INTERVIEW.dashboard,
  );
  return data.data;
}

export async function getDashboardFull(directionCode?: string): Promise<DashboardFullData> {
  const params = directionCode ? { directionCode } : undefined;
  const { data } = await apiClient.get<{ success: boolean; data: DashboardFullData }>(
    INTERVIEW.dashboardFull,
    { params },
  );
  return data.data;
}

export async function getDirections(): Promise<DirectionCategory[]> {
  const { data } = await apiClient.get<{ success: boolean; data: DirectionCategory[] }>(
    INTERVIEW.directions,
  );
  return data.data;
}

export async function getHistory(
  page = 1,
  pageSize = 10,
  directionCode?: string,
): Promise<HistoryResponse> {
  const { data } = await apiClient.get<{ success: boolean; data: HistoryResponse }>(
    INTERVIEW.history,
    { params: { page, pageSize, directionCode } },
  );
  return data.data;
}

export async function getTrend(directionCode?: string, limit = 20): Promise<TrendItem[]> {
  const { data } = await apiClient.get<{ success: boolean; data: TrendItem[] }>(INTERVIEW.trend, {
    params: { directionCode, limit },
  });
  return data.data;
}

export async function getCheckinDays(year: number, month: number): Promise<string[]> {
  const { data } = await apiClient.get<{ success: boolean; data: string[] }>(INTERVIEW.checkin, {
    params: { year, month },
  });
  return data.data;
}

export async function getGoal(): Promise<{
  targetDate: string;
  daysTotal: number;
  daysElapsed: number;
} | null> {
  const { data } = await apiClient.get<{
    success: boolean;
    data: { targetDate: string; daysTotal: number; daysElapsed: number } | null;
  }>(INTERVIEW.goal);
  return data.data;
}

export async function upsertGoal(targetDate: string): Promise<{
  targetDate: string;
  daysTotal: number;
  daysElapsed: number;
}> {
  const { data } = await apiClient.put<{
    success: boolean;
    data: { targetDate: string; daysTotal: number; daysElapsed: number };
  }>(INTERVIEW.goal, { targetDate });
  return data.data;
}

export async function deleteGoal(): Promise<void> {
  await apiClient.delete(INTERVIEW.goal);
}

export async function deleteSession(id: string): Promise<void> {
  await apiClient.delete(INTERVIEW.session(id));
}

// ── Admin: 方向 ──

export async function listDirections(): Promise<InterviewDirection[]> {
  const { data } = await apiClient.get<{ success: boolean; data: InterviewDirection[] }>(
    INTERVIEW.adminDirections,
  );
  return data.data;
}

export async function getDirection(id: string): Promise<InterviewDirection> {
  const { data } = await apiClient.get<{ success: boolean; data: InterviewDirection }>(
    INTERVIEW.adminDirection(id),
  );
  return data.data;
}

export async function createDirection(
  dto: Partial<InterviewDirection>,
): Promise<InterviewDirection> {
  const { data } = await apiClient.post<{ success: boolean; data: InterviewDirection }>(
    INTERVIEW.adminDirections,
    dto,
  );
  return data.data;
}

export async function updateDirection(
  id: string,
  dto: Partial<InterviewDirection>,
): Promise<InterviewDirection> {
  const { data } = await apiClient.put<{ success: boolean; data: InterviewDirection }>(
    INTERVIEW.adminDirection(id),
    dto,
  );
  return data.data;
}

export async function deleteDirection(id: string): Promise<void> {
  await apiClient.delete(INTERVIEW.adminDirection(id));
}

export async function toggleDirection(id: string): Promise<InterviewDirection> {
  const { data } = await apiClient.post<{ success: boolean; data: InterviewDirection }>(
    INTERVIEW.adminToggleDirection(id),
  );
  return data.data;
}

// ── Admin: 分类 ──

export async function listCategories(): Promise<DirectionCategoryAdmin[]> {
  const { data } = await apiClient.get<{ success: boolean; data: DirectionCategoryAdmin[] }>(
    INTERVIEW.adminCategories,
  );
  return data.data;
}

export async function createCategory(
  dto: Partial<DirectionCategoryAdmin>,
): Promise<DirectionCategoryAdmin> {
  const { data } = await apiClient.post<{ success: boolean; data: DirectionCategoryAdmin }>(
    INTERVIEW.adminCategories,
    dto,
  );
  return data.data;
}

export async function updateCategory(
  id: string,
  dto: Partial<DirectionCategoryAdmin>,
): Promise<DirectionCategoryAdmin> {
  const { data } = await apiClient.put<{ success: boolean; data: DirectionCategoryAdmin }>(
    INTERVIEW.adminCategory(id),
    dto,
  );
  return data.data;
}

export async function deleteCategory(id: string): Promise<void> {
  await apiClient.delete(INTERVIEW.adminCategory(id));
}

// ── Admin: 提示词 ──

export async function listPrompts(type?: string): Promise<PromptTemplate[]> {
  const { data } = await apiClient.get<{ success: boolean; data: PromptTemplate[] }>(
    INTERVIEW.adminPrompts,
    { params: type ? { type } : undefined },
  );
  return data.data;
}

export async function createPrompt(dto: Partial<PromptTemplate>): Promise<PromptTemplate> {
  const { data } = await apiClient.post<{ success: boolean; data: PromptTemplate }>(
    INTERVIEW.adminPrompts,
    dto,
  );
  return data.data;
}

export async function updatePrompt(
  id: string,
  dto: Partial<PromptTemplate>,
): Promise<PromptTemplate> {
  const { data } = await apiClient.put<{ success: boolean; data: PromptTemplate }>(
    INTERVIEW.adminPrompt(id),
    dto,
  );
  return data.data;
}

export async function deletePrompt(id: string): Promise<void> {
  await apiClient.delete(INTERVIEW.adminPrompt(id));
}

// ── Admin: 追问策略 ──

export async function listFollowupRules(): Promise<FollowupRule[]> {
  const { data } = await apiClient.get<{ success: boolean; data: FollowupRule[] }>(
    INTERVIEW.adminFollowupRules,
  );
  return data.data;
}

export async function createFollowupRule(dto: Partial<FollowupRule>): Promise<FollowupRule> {
  const { data } = await apiClient.post<{ success: boolean; data: FollowupRule }>(
    INTERVIEW.adminFollowupRules,
    dto,
  );
  return data.data;
}

export async function updateFollowupRule(
  id: string,
  dto: Partial<FollowupRule>,
): Promise<FollowupRule> {
  const { data } = await apiClient.put<{ success: boolean; data: FollowupRule }>(
    INTERVIEW.adminFollowupRule(id),
    dto,
  );
  return data.data;
}

export async function deleteFollowupRule(id: string): Promise<void> {
  await apiClient.delete(INTERVIEW.adminFollowupRule(id));
}

// ── Admin: 语气规则 ──

export async function listToneRules(): Promise<ToneRule[]> {
  const { data } = await apiClient.get<{ success: boolean; data: ToneRule[] }>(
    INTERVIEW.adminToneRules,
  );
  return data.data;
}

export async function createToneRule(dto: Partial<ToneRule>): Promise<ToneRule> {
  const { data } = await apiClient.post<{ success: boolean; data: ToneRule }>(
    INTERVIEW.adminToneRules,
    dto,
  );
  return data.data;
}

export async function updateToneRule(id: string, dto: Partial<ToneRule>): Promise<ToneRule> {
  const { data } = await apiClient.put<{ success: boolean; data: ToneRule }>(
    INTERVIEW.adminToneRule(id),
    dto,
  );
  return data.data;
}

export async function deleteToneRule(id: string): Promise<void> {
  await apiClient.delete(INTERVIEW.adminToneRule(id));
}

// ── Admin: 阶段配置 ──

export async function listPhaseConfigs(): Promise<PhaseConfig[]> {
  const { data } = await apiClient.get<{ success: boolean; data: PhaseConfig[] }>(
    INTERVIEW.adminPhaseConfigs,
  );
  return data.data;
}

export async function updatePhaseConfig(
  id: string,
  dto: Partial<PhaseConfig>,
): Promise<PhaseConfig> {
  const { data } = await apiClient.put<{ success: boolean; data: PhaseConfig }>(
    INTERVIEW.adminPhaseConfig(id),
    dto,
  );
  return data.data;
}

// ── Admin: 模型配置 ──

export async function listModelConfigs(): Promise<InterviewModelConfig[]> {
  const { data } = await apiClient.get<{ success: boolean; data: InterviewModelConfig[] }>(
    INTERVIEW.adminModelConfigs,
  );
  return data.data;
}

export async function createModelConfig(
  dto: Partial<InterviewModelConfig>,
): Promise<InterviewModelConfig> {
  const { data } = await apiClient.post<{ success: boolean; data: InterviewModelConfig }>(
    INTERVIEW.adminModelConfigs,
    dto,
  );
  return data.data;
}

export async function updateModelConfig(
  id: string,
  dto: Partial<InterviewModelConfig>,
): Promise<InterviewModelConfig> {
  const { data } = await apiClient.put<{ success: boolean; data: InterviewModelConfig }>(
    INTERVIEW.adminModelConfig(id),
    dto,
  );
  return data.data;
}

export async function deleteModelConfig(id: string): Promise<void> {
  await apiClient.delete(INTERVIEW.adminModelConfig(id));
}

// ── Admin: 数据分析 ──

export async function getAnalyticsOverview(): Promise<AnalyticsOverview> {
  const { data } = await apiClient.get<{ success: boolean; data: AnalyticsOverview }>(
    INTERVIEW.adminAnalyticsOverview,
  );
  return data.data;
}

export async function getAnalyticsTrend(period?: string): Promise<AnalyticsTrendItem[]> {
  const { data } = await apiClient.get<{ success: boolean; data: AnalyticsTrendItem[] }>(
    INTERVIEW.adminAnalyticsTrend,
    { params: period ? { period } : undefined },
  );
  return data.data;
}

export async function getAnalyticsUserDetail(userId: string): Promise<AnalyticsUserSession[]> {
  const { data } = await apiClient.get<{ success: boolean; data: AnalyticsUserSession[] }>(
    INTERVIEW.adminAnalyticsUser(userId),
  );
  return data.data;
}

// ── Admin: 系统配置 ──

export async function listSystemConfigs(): Promise<SystemConfig[]> {
  const { data } = await apiClient.get<{ success: boolean; data: SystemConfig[] }>(
    INTERVIEW.adminSystemConfigs,
  );
  return data.data;
}

export async function createSystemConfig(dto: Partial<SystemConfig>): Promise<SystemConfig> {
  const { data } = await apiClient.post<{ success: boolean; data: SystemConfig }>(
    INTERVIEW.adminSystemConfigs,
    dto,
  );
  return data.data;
}

export async function updateSystemConfig(
  id: string,
  dto: Partial<SystemConfig>,
): Promise<SystemConfig> {
  const { data } = await apiClient.put<{ success: boolean; data: SystemConfig }>(
    INTERVIEW.adminSystemConfig(id),
    dto,
  );
  return data.data;
}

export async function deleteSystemConfig(id: string): Promise<void> {
  await apiClient.delete(INTERVIEW.adminSystemConfig(id));
}

// ── 用户自建方向 ──

export async function generateDirectionConfig(
  dto: GenerateDirectionDto,
): Promise<GeneratedDirectionConfig> {
  const { data } = await apiClient.post<{
    success: boolean;
    data: GeneratedDirectionConfig;
  }>(INTERVIEW.generateDirection, dto);
  return data.data;
}

export async function createUserDirection(dto: CreateUserDirectionDto): Promise<UserDirection> {
  const { data } = await apiClient.post<{ success: boolean; data: UserDirection }>(
    INTERVIEW.userDirection,
    dto,
  );
  return data.data;
}

export async function deleteUserDirection(id: string): Promise<void> {
  await apiClient.delete(INTERVIEW.deleteUserDirection(id));
}

// ── M02 方向管理（用户端） ──

export async function getDirectionList(params?: {
  status?: string;
  industry?: string;
  category?: string;
}): Promise<Direction[]> {
  const { data } = await apiClient.get<{ success: boolean; data: Direction[] }>(
    INTERVIEW.directionList,
    { params },
  );
  return data.data;
}

export async function getDirectionDetail(code: string): Promise<DirectionDetail> {
  const { data } = await apiClient.get<{ success: boolean; data: DirectionDetail }>(
    INTERVIEW.directionDetail(code),
  );
  return data.data;
}

export async function getUserDirections(): Promise<UserDirectionBind[]> {
  const { data } = await apiClient.get<{ success: boolean; data: UserDirectionBind[] }>(
    INTERVIEW.userDirections,
  );
  return data.data;
}

export async function bindUserDirection(dto: {
  directionCode: string;
  targetGoal?: string;
  deadline?: string;
  isPrimary?: boolean;
}): Promise<UserDirectionBind> {
  const { data } = await apiClient.post<{ success: boolean; data: UserDirectionBind }>(
    INTERVIEW.userDirections,
    dto,
  );
  return data.data;
}

export async function updateUserDirectionBind(
  id: string,
  dto: { targetGoal?: string; deadline?: string },
): Promise<UserDirectionBind> {
  const { data } = await apiClient.put<{ success: boolean; data: UserDirectionBind }>(
    INTERVIEW.userDirectionBind(id),
    dto,
  );
  return data.data;
}

export async function removeUserDirection(id: string): Promise<void> {
  await apiClient.delete(INTERVIEW.userDirectionBind(id));
}

export async function setPrimaryDirection(id: string): Promise<UserDirectionBind> {
  const { data } = await apiClient.put<{ success: boolean; data: UserDirectionBind }>(
    INTERVIEW.userDirectionPrimary(id),
  );
  return data.data;
}

// ── M02 知识点管理（管理端） ──

export async function getKnowledgePoints(
  directionCode: string,
  category?: string,
): Promise<KnowledgePointItem[]> {
  const { data } = await apiClient.get<{ success: boolean; data: KnowledgePointItem[] }>(
    INTERVIEW.adminKnowledgePoints(directionCode),
    { params: category ? { category } : undefined },
  );
  return data.data;
}

export async function createKnowledgePoint(
  directionCode: string,
  dto: {
    name: string;
    category: string;
    difficulty?: string;
    description?: string;
    sortOrder?: number;
  },
): Promise<KnowledgePointItem> {
  const { data } = await apiClient.post<{ success: boolean; data: KnowledgePointItem }>(
    INTERVIEW.adminKnowledgePoints(directionCode),
    dto,
  );
  return data.data;
}

export async function updateKnowledgePoint(
  directionCode: string,
  id: string,
  dto: Partial<KnowledgePointItem>,
): Promise<KnowledgePointItem> {
  const { data } = await apiClient.put<{ success: boolean; data: KnowledgePointItem }>(
    INTERVIEW.adminKnowledgePoint(directionCode, id),
    dto,
  );
  return data.data;
}

export async function deleteKnowledgePoint(directionCode: string, id: string): Promise<void> {
  await apiClient.delete(INTERVIEW.adminKnowledgePoint(directionCode, id));
}

// ── M03 面试模式 ──

export async function listModes(params?: {
  directionCode?: string;
  status?: string;
}): Promise<InterviewMode[]> {
  const { data } = await apiClient.get<{ success: boolean; data: InterviewMode[] }>(
    INTERVIEW.adminModes,
    { params },
  );
  return data.data;
}

export async function getMode(id: string): Promise<InterviewMode> {
  const { data } = await apiClient.get<{ success: boolean; data: InterviewMode }>(
    INTERVIEW.adminMode(id),
  );
  return data.data;
}

export async function createMode(dto: {
  code: string;
  name: string;
  durationMin: number;
  durationMax: number;
  description?: string;
  promptTemplateId?: string;
  scoringRuleId?: string;
  directionIds?: string[];
  status?: string;
  isDefault?: boolean;
}): Promise<InterviewMode> {
  const { data } = await apiClient.post<{ success: boolean; data: InterviewMode }>(
    INTERVIEW.adminModes,
    dto,
  );
  return data.data;
}

export async function updateMode(id: string, dto: Partial<InterviewMode>): Promise<InterviewMode> {
  const { data } = await apiClient.put<{ success: boolean; data: InterviewMode }>(
    INTERVIEW.adminMode(id),
    dto,
  );
  return data.data;
}

export async function deleteMode(id: string): Promise<void> {
  await apiClient.delete(INTERVIEW.adminMode(id));
}

export async function updateModeDirections(id: string, directionIds: string[]): Promise<void> {
  await apiClient.put(INTERVIEW.adminModeDirections(id), { directionIds });
}

export async function listClientModes(directionCode?: string): Promise<InterviewMode[]> {
  const { data } = await apiClient.get<{ success: boolean; data: InterviewMode[] }>(
    INTERVIEW.clientModes,
    { params: directionCode ? { directionCode } : undefined },
  );
  return data.data;
}

// ── M03 系统提示词 ──

export async function listSystemPrompts(params?: {
  directionCode?: string;
  status?: string;
}): Promise<SystemPromptTemplateDetail[]> {
  const { data } = await apiClient.get<{ success: boolean; data: SystemPromptTemplateDetail[] }>(
    INTERVIEW.adminSystemPrompts,
    { params },
  );
  return data.data;
}

export async function getSystemPrompt(id: string): Promise<SystemPromptTemplateDetail> {
  const { data } = await apiClient.get<{ success: boolean; data: SystemPromptTemplateDetail }>(
    INTERVIEW.adminSystemPrompt(id),
  );
  return data.data;
}

export async function createSystemPrompt(dto: {
  name: string;
  directionIds?: string[];
  personaPrompt?: string;
  questioningPrompt?: string;
  followupPrompt?: string;
  scoringPrompt?: string;
  closingPrompt?: string;
  reverseAskPrompt?: string;
  variables?: { name: string; description: string; example: string }[];
  status?: string;
}): Promise<SystemPromptTemplateDetail> {
  const { data } = await apiClient.post<{ success: boolean; data: SystemPromptTemplateDetail }>(
    INTERVIEW.adminSystemPrompts,
    dto,
  );
  return data.data;
}

export async function updateSystemPrompt(
  id: string,
  dto: Partial<SystemPromptTemplateDetail>,
): Promise<SystemPromptTemplateDetail> {
  const { data } = await apiClient.put<{ success: boolean; data: SystemPromptTemplateDetail }>(
    INTERVIEW.adminSystemPrompt(id),
    dto,
  );
  return data.data;
}

export async function deleteSystemPrompt(id: string): Promise<void> {
  await apiClient.delete(INTERVIEW.adminSystemPrompt(id));
}

export async function updatePromptDirections(id: string, directionIds: string[]): Promise<void> {
  await apiClient.put(INTERVIEW.adminSystemPromptDirections(id), { directionIds });
}

export async function previewPrompt(
  id: string,
  variables: Record<string, string>,
): Promise<PromptPreviewResult> {
  const { data } = await apiClient.post<{ success: boolean; data: PromptPreviewResult }>(
    INTERVIEW.adminSystemPromptPreview(id),
    { variables },
  );
  return data.data;
}

// ── M04 评分规则 ──

export async function listScoringRules(params?: ScoringRuleListQuery): Promise<ScoringRule[]> {
  const { data } = await apiClient.get<{ success: boolean; data: ScoringRule[] }>(
    INTERVIEW.adminScoringRules,
    { params },
  );
  return data.data;
}

export async function getScoringRule(id: string): Promise<ScoringRule> {
  const { data } = await apiClient.get<{ success: boolean; data: ScoringRule }>(
    INTERVIEW.adminScoringRule(id),
  );
  return data.data;
}

export async function createScoringRule(dto: CreateScoringRuleDto): Promise<ScoringRule> {
  const { data } = await apiClient.post<{ success: boolean; data: ScoringRule }>(
    INTERVIEW.adminScoringRules,
    dto,
  );
  return data.data;
}

export async function updateScoringRule(
  id: string,
  dto: UpdateScoringRuleDto,
): Promise<ScoringRule> {
  const { data } = await apiClient.put<{ success: boolean; data: ScoringRule }>(
    INTERVIEW.adminScoringRule(id),
    dto,
  );
  return data.data;
}

export async function deleteScoringRule(id: string): Promise<void> {
  await apiClient.delete(INTERVIEW.adminScoringRule(id));
}

export async function updateScoringRuleDirections(
  id: string,
  directionIds: string[],
): Promise<void> {
  await apiClient.put(INTERVIEW.adminScoringRuleDirections(id), { directionIds });
}

// ── M04 Wrapup ──

export async function wrapupSession(sessionId: string, dto: WrapupDto): Promise<WrapupResult> {
  const { data } = await apiClient.post<{ success: boolean; data: WrapupResult }>(
    INTERVIEW.wrapupSession(sessionId),
    dto,
  );
  return data.data;
}

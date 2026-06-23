// ── 会话 ──

export type InterviewSessionStatus = 'CREATED' | 'IN_PROGRESS' | 'PAUSED' | 'ENDED' | 'DELETED';

export interface InterviewSession {
  id: string;
  userId: string;
  directionCode: string;
  resumeId: string | null;
  jdText: string | null;
  status: InterviewSessionStatus;
  currentRound: number;
  maxRounds: number;
  totalScore: number | null;
  level: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface InterviewMessage {
  id: string;
  round: number;
  role: 'AI' | 'USER';
  content: string;
  audioUrl?: string | null;
  followupType?: string | null;
  topic?: string | null;
  createdAt: string;
}

export interface InterviewReport {
  totalScore: number;
  level: string;
  dimensions: { name: string; score: number; comment: string }[];
  summary: string;
  suggestions: string[];
}

export interface InterviewSessionDetail extends InterviewSession {
  messages: InterviewMessage[];
  report: InterviewReport | null;
}

export interface CreateSessionDto {
  directionCode: string;
  resumeId?: string;
  jdText?: string;
  modeId?: string;
}

// ── Dashboard ──

export interface DashboardData {
  totalSessions: number;
  averageScore: number;
  highestLevel: string | null;
  streakDays: number;
  directionLevels: {
    directionCode: string;
    level: string;
    weightedScore: number | null;
    recentScores: number[];
  }[];
}

export interface DirectionCategory {
  id: string;
  code: string;
  name: string;
  icon: string | null;
  directions: {
    id: string;
    code: string;
    name: string;
    icon: string | null;
    color: string | null;
    minRounds: number;
    maxRounds: number;
    isSystem: boolean;
    createdBy: string | null;
  }[];
}

export interface HistoryItem {
  id: string;
  directionCode: string;
  totalScore: number | null;
  level: string | null;
  currentRound: number;
  maxRounds: number;
  createdAt: string;
}

export interface HistoryResponse {
  list: HistoryItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface TrendItem {
  score: number;
  level: string;
  directionCode: string;
  date: string;
}

export interface DashboardFullData {
  stats: {
    practiceCount: number;
    avgScore: number;
    maxScore: number;
    streakDays: number;
  };
  recentSessions: {
    id: string;
    directionCode: string;
    score: number;
    grade: string | null;
    modeName: string;
    duration: number | null;
    createdAt: string;
  }[];
  radarData: {
    dimensions: {
      name: string;
      avgScore: number;
      grade: string;
    }[];
  };
  progress: {
    totalPoints: number;
    practicedPoints: number;
    masteredPoints: number;
    masteryRate: number;
  };
  calendarData: {
    date: string;
    count: number;
  }[];
  aiCoachTip: string;
  hasResume: boolean;
  directions: {
    code: string;
    name: string;
    icon: string | null;
    isPrimary: boolean;
  }[];
  currentDirectionCode: string | null;
}

// ── Admin ──

export interface InterviewDirection {
  id: string;
  code: string;
  name: string;
  categoryCode: string;
  icon: string | null;
  color: string | null;
  promptId: string | null;
  knowledgeMap: unknown;
  scoringDimensions: unknown;
  levelRules: unknown;
  minRounds: number;
  maxRounds: number;
  maxProbe: number;
  timeout: number;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DirectionCategoryAdmin {
  id: string;
  code: string;
  name: string;
  icon: string | null;
  sortOrder: number;
  enabled: boolean;
}

export interface PromptTemplate {
  id: string;
  type: string;
  name: string;
  content: string;
  variables: unknown;
  version: number;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface FollowupRule {
  id: string;
  priority: number;
  enabled: boolean;
  correctnessMin: number | null;
  correctnessMax: number | null;
  depthLevels: unknown;
  completenessMin: number | null;
  completenessMax: number | null;
  expressionClarity: unknown;
  phases: unknown;
  strategy: string;
  defaultTone: string | null;
  instructionTemplate: string;
}

export interface ToneRule {
  id: string;
  priority: number;
  enabled: boolean;
  recentAvgMin: number | null;
  recentAvgMax: number | null;
  phase: unknown;
  tone: string;
}

export interface PhaseConfig {
  id: string;
  displayName: string;
  roundStart: number;
  roundEnd: number;
  difficulty: string;
  instruction: string | null;
  sortOrder: number;
  enabled: boolean;
}

export interface InterviewModelConfig {
  id: string;
  scene: string;
  model: string;
  temperature: number | null;
  maxTokens: number | null;
  topP: number | null;
  frequencyPenalty: number | null;
  enabled: boolean;
}

// ── Analytics ──

export interface AnalyticsOverview {
  totalSessions: number;
  totalUsers: number;
  averageScore: number;
  topDirections: { directionCode: string; count: number }[];
}

export interface AnalyticsTrendItem {
  date: string;
  count: number;
  averageScore: number;
}

export interface AnalyticsUserSession {
  id: string;
  directionCode: string;
  totalScore: number | null;
  level: string | null;
  createdAt: string;
}

// ── SystemConfig ──

export interface SystemConfig {
  id: string;
  configKey: string;
  configValue: string;
  description: string | null;
  updatedAt: string;
}

// ── User Direction ──

export interface GenerateDirectionDto {
  name: string;
  description: string;
  jdText?: string;
}

export interface GeneratedDirectionConfig {
  code: string;
  knowledge_map: { name: string; topics: string[] }[];
  scoring_dimensions: { name: string; weight: number; description: string }[];
  level_rules: Record<string, { name: string; min: number; max: number }>;
}

export interface CreateUserDirectionDto {
  name: string;
  code: string;
  knowledgeMap: GeneratedDirectionConfig['knowledge_map'];
  scoringDimensions: GeneratedDirectionConfig['scoring_dimensions'];
  levelRules: GeneratedDirectionConfig['level_rules'];
  description?: string;
}

export interface UserDirection {
  id: string;
  code: string;
  name: string;
  categoryCode: string;
  isSystem: boolean;
  createdBy: string | null;
  createdAt: string;
}

// ── M02 方向管理 ──

export interface Direction {
  id: string;
  code: string;
  name: string;
  icon: string | null;
  industry: string;
  category: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  knowledgePointCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface DirectionDetail extends Direction {
  knowledgePoints: KnowledgePointItem[];
}

export interface KnowledgePointItem {
  id: string;
  directionId: string;
  name: string;
  category: string;
  difficulty: string;
  description: string | null;
  sortOrder: number;
}

export interface UserDirectionBind {
  id: string;
  userId: string;
  directionId: string;
  direction: Direction;
  targetGoal: string | null;
  deadline: string | null;
  isPrimary: boolean;
}

// ── M03 面试模式 ──

export interface InterviewMode {
  id: string;
  code: string;
  name: string;
  description: string | null;
  durationMin: number;
  durationMax: number;
  promptTemplateId: string | null;
  scoringRuleId: string | null;
  status: 'active' | 'draft';
  isDefault: boolean;
  directions?: { direction: Direction }[];
  promptTemplate?: SystemPromptTemplateDetail;
  createdAt: string;
  updatedAt: string;
}

export interface SystemPromptTemplateDetail {
  id: string;
  name: string;
  personaPrompt: string;
  questioningPrompt: string;
  followupPrompt: string;
  scoringPrompt: string;
  closingPrompt: string;
  reverseAskPrompt: string;
  variables: { name: string; description: string; example: string }[];
  status: 'draft' | 'active';
  isDefault: boolean;
  directions?: { direction: Direction }[];
  createdAt: string;
  updatedAt: string;
}

export interface PromptPreviewResult {
  personaPrompt: string;
  questioningPrompt: string;
  followupPrompt: string;
  scoringPrompt: string;
  closingPrompt: string;
  reverseAskPrompt: string;
}

// ── M04 评分规则 ──

export interface ScoringDimension {
  name: string;
  weight: number;
  descriptions: { 1: string; 3: string; 5: string };
}

export interface GradeThresholds {
  excellent: number;
  good: number;
  pass: number;
  fail: number;
}

export interface ScoringRule {
  id: string;
  name: string;
  dimensions: ScoringDimension[];
  gradeThresholds: GradeThresholds;
  passScore: number;
  status: 'active' | 'draft';
  isDefault: boolean;
  directions?: { direction: Direction }[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateScoringRuleDto {
  name: string;
  dimensions: ScoringDimension[];
  gradeThresholds: GradeThresholds;
  passScore?: number;
  directionIds?: string[];
  status?: 'active' | 'draft';
  isDefault?: boolean;
}

export interface UpdateScoringRuleDto {
  name?: string;
  dimensions?: ScoringDimension[];
  gradeThresholds?: GradeThresholds;
  passScore?: number;
  status?: 'active' | 'draft';
  isDefault?: boolean;
}

export interface UpdateScoringRuleDirectionsDto {
  directionIds: string[];
}

export interface ScoringRuleListQuery {
  status?: 'active' | 'draft';
  directionCode?: string;
}

// ── M04 Wrapup ──

export interface WrapupScore {
  knowledgePointId: string | null;
  dimension: string;
  score: number;
  feedback?: string | null;
}

export interface WrapupDto {
  scores: WrapupScore[];
  overallScore: number;
  topicsCovered: string[];
  topicsWeak: string[];
  endReason: 'coverage_reached' | 'time_limit' | 'user_initiated' | 'max_rounds';
}

export interface WrapupResult {
  scoreCount: number;
  trackingUpdated: number;
  trackingCreated: number;
}

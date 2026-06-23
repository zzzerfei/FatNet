// ── 简历状态 ──
export type ResumeStatus = 'UPLOADING' | 'PARSING' | 'PARSED' | 'FAILED' | 'EDITING';

// ── 基础信息 ──
export interface BasicInfo {
  name?: string;
  title?: string;
  phone?: string;
  email?: string;
  city?: string;
  github?: string;
  blog?: string;
  summary?: string;
  wechat?: string;
  intention?: string;
  avatar?: string;
  [key: string]: unknown;
}

// ── 工作经历 ──
export interface WorkExperience {
  company: string;
  position: string;
  startDate: string;
  endDate: string;
  description?: string;
  highlights?: string[];
}

// ── 教育背景 ──
export interface Education {
  school: string;
  major: string;
  degree: string;
  startDate: string;
  endDate: string;
  gpa?: string;
}

// ── 技能 ──
export interface SkillGroup {
  level: string;
  items: string[];
}

// ── 项目经历 ──
export interface Project {
  name: string;
  role: string;
  startDate: string;
  endDate: string;
  description?: string;
  techStack?: string;
  highlights?: string[];
}

// ── 证书 ──
export interface Certification {
  name: string;
  issuer: string;
  date: string;
}

// ── 自定义区块 ──
export interface CustomSection {
  title: string;
  items: unknown[];
}

// ── 简历结构化数据 ──
export const DEFAULT_SECTION_ORDER = [
  'basicInfo',
  'workExperiences',
  'projects',
  'educations',
  'skills',
  'certifications',
  'customSections',
];

export interface ResumeData {
  id: string;
  resumeId: string;
  basicInfo: BasicInfo;
  workExperiences: WorkExperience[];
  educations: Education[];
  skills: SkillGroup[];
  projects: Project[];
  certifications: Certification[] | null;
  customSections: CustomSection[] | null;
  sectionOrder?: string[];
  themeColor?: string | null;
  themeConfig?: Record<string, string> | null;
  templateCode?: string;
  updatedAt: string;
}

// ── AI 分析条目 ──
export interface ItemAnalysis {
  section: string;
  index: number;
  severity: 'error' | 'warning' | 'success';
  problems: string[];
  suggestion: string;
}

// ── AI 优化建议 ──
export interface Suggestion {
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
}

// ── 采纳建议 DTO ──
export interface ApplySuggestionDto {
  section: string;
  index: number;
  content: Record<string, unknown>;
}

// ── 简历分析结果 ──
export interface ResumeAnalysis {
  id: string;
  resumeId: string;
  overallScore: number | null;
  overallComment: string | null;
  itemAnalyses: ItemAnalysis[];
  suggestions: Suggestion[];
  directionCode: string | null;
  createdAt: string;
}

// ── 简历列表项 ──
export interface ResumeListItem {
  id: string;
  name: string | null;
  status: ResumeStatus;
  createdAt: string;
}

// ── 简历列表响应 ──
export interface ResumeListResponse {
  list: ResumeListItem[];
  total: number;
  page: number;
  pageSize: number;
}

// ── 简历详情 ──
export interface ResumeDetail {
  id: string;
  userId: string;
  name: string | null;
  fileUrl: string | null;
  rawText: string | null;
  status: ResumeStatus;
  createdAt: string;
  updatedAt: string;
  resumeData: ResumeData | null;
  analysis: ResumeAnalysis | null;
}

// ── 简历模板 ──
export interface ResumeTemplate {
  id: string;
  code: string;
  name: string;
  description: string | null;
  htmlTemplate: string;
  cssTemplate: string;
  layout: string;
  style: string;
  themeColor: string;
  thumbnailUrl: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

// ── 创建/上传响应 ──
export interface ResumeCreateResult {
  id: string;
  name: string | null;
  status: ResumeStatus;
}

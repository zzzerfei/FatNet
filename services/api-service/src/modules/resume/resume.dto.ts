import { z } from 'zod';

const jsonValue: z.ZodType<unknown> = z.any();

export const createResumeSchema = z.object({
  name: z.string().min(1).max(200),
});

export const updateResumeDataSchema = z.object({
  basicInfo: z.record(jsonValue).optional(),
  workExperiences: z.array(jsonValue).optional(),
  educations: z.array(jsonValue).optional(),
  skills: z.array(jsonValue).optional(),
  projects: z.array(jsonValue).optional(),
  certifications: z.array(jsonValue).nullable().optional(),
  customSections: z.array(jsonValue).nullable().optional(),
  sectionOrder: z.array(z.string()).optional(),
  themeColor: z.string().nullable().optional(),
  templateCode: z.string().optional(),
  themeConfig: z.record(jsonValue).nullable().optional(),
});

export const resumeListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).default(10),
});

// ── 简历模板 DTO ──
export const createTemplateSchema = z.object({
  code: z.string().min(1).max(50),
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  htmlTemplate: z.string().min(1),
  cssTemplate: z.string().min(1),
  layout: z.string().default('single-column'),
  style: z.string().default('line'),
  themeColor: z.string().default('#2D3436'),
  thumbnailUrl: z.string().url().optional(),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
});

export const updateTemplateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  htmlTemplate: z.string().min(1).optional(),
  cssTemplate: z.string().min(1).optional(),
  layout: z.string().optional(),
  style: z.string().optional(),
  themeColor: z.string().optional(),
  thumbnailUrl: z.string().url().optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

// ── 简历分析 DTO ──
export const analyzeSchema = z.object({
  directionCode: z.string().max(50).optional(),
});

export const applySuggestionSchema = z.object({
  section: z.string().min(1),
  index: z.number().int().min(0),
  content: z.record(jsonValue),
});

export type CreateResumeDto = z.infer<typeof createResumeSchema>;
export type UpdateResumeDataDto = z.infer<typeof updateResumeDataSchema>;
export type ResumeListQueryDto = z.infer<typeof resumeListQuerySchema>;
export type CreateTemplateDto = z.infer<typeof createTemplateSchema>;
export type UpdateTemplateDto = z.infer<typeof updateTemplateSchema>;
export type AnalyzeDto = z.infer<typeof analyzeSchema>;
export type ApplySuggestionDto = z.infer<typeof applySuggestionSchema>;

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  listDirections,
  createDirection,
  updateDirection,
  deleteDirection,
  toggleDirection,
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  listPrompts,
  createPrompt,
  updatePrompt,
  deletePrompt,
  listFollowupRules,
  createFollowupRule,
  updateFollowupRule,
  deleteFollowupRule,
  listToneRules,
  createToneRule,
  updateToneRule,
  deleteToneRule,
  listPhaseConfigs,
  updatePhaseConfig,
  listModelConfigs,
  createModelConfig,
  updateModelConfig,
  deleteModelConfig,
  getAnalyticsOverview,
  getAnalyticsTrend,
  getAnalyticsUserDetail,
  listSystemConfigs,
  createSystemConfig,
  updateSystemConfig,
  deleteSystemConfig,
  listModes,
  createMode,
  updateMode,
  deleteMode,
  listSystemPrompts,
  createSystemPrompt,
  updateSystemPrompt,
  deleteSystemPrompt,
  previewPrompt,
} from '../api/interviewApi';
import type {
  InterviewDirection,
  DirectionCategoryAdmin,
  PromptTemplate,
  FollowupRule,
  ToneRule,
  PhaseConfig,
  InterviewModelConfig,
  SystemConfig,
  InterviewMode,
  SystemPromptTemplateDetail,
} from '../api/types';

// ── 方向 ──

export function useAdminDirections() {
  return useQuery({
    queryKey: ['interview', 'admin', 'directions'],
    queryFn: listDirections,
  });
}

export function useCreateDirection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: Partial<InterviewDirection>) => createDirection(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'directions'] }),
  });
}

export function useUpdateDirection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: Partial<InterviewDirection> }) =>
      updateDirection(id, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'directions'] }),
  });
}

export function useDeleteDirection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteDirection,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'directions'] }),
  });
}

export function useToggleDirection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: toggleDirection,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'directions'] }),
  });
}

// ── 分类 ──

export function useAdminCategories() {
  return useQuery({
    queryKey: ['interview', 'admin', 'categories'],
    queryFn: listCategories,
  });
}

export function useCreateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: Partial<DirectionCategoryAdmin>) => createCategory(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'categories'] }),
  });
}

export function useUpdateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: Partial<DirectionCategoryAdmin> }) =>
      updateCategory(id, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'categories'] }),
  });
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteCategory,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'categories'] }),
  });
}

// ── 提示词 ──

export function useAdminPrompts(type?: string) {
  return useQuery({
    queryKey: ['interview', 'admin', 'prompts', type],
    queryFn: () => listPrompts(type),
  });
}

export function useCreatePrompt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: Partial<PromptTemplate>) => createPrompt(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'prompts'] }),
  });
}

export function useUpdatePrompt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: Partial<PromptTemplate> }) =>
      updatePrompt(id, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'prompts'] }),
  });
}

export function useDeletePrompt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deletePrompt,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'prompts'] }),
  });
}

// ── 追问策略 ──

export function useAdminFollowupRules() {
  return useQuery({
    queryKey: ['interview', 'admin', 'followup-rules'],
    queryFn: listFollowupRules,
  });
}

export function useCreateFollowupRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: Partial<FollowupRule>) => createFollowupRule(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'followup-rules'] }),
  });
}

export function useUpdateFollowupRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: Partial<FollowupRule> }) =>
      updateFollowupRule(id, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'followup-rules'] }),
  });
}

export function useDeleteFollowupRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteFollowupRule,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'followup-rules'] }),
  });
}

// ── 语气规则 ──

export function useAdminToneRules() {
  return useQuery({
    queryKey: ['interview', 'admin', 'tone-rules'],
    queryFn: listToneRules,
  });
}

export function useCreateToneRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: Partial<ToneRule>) => createToneRule(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'tone-rules'] }),
  });
}

export function useUpdateToneRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: Partial<ToneRule> }) => updateToneRule(id, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'tone-rules'] }),
  });
}

export function useDeleteToneRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteToneRule,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'tone-rules'] }),
  });
}

// ── 阶段配置 ──

export function useAdminPhaseConfigs() {
  return useQuery({
    queryKey: ['interview', 'admin', 'phase-configs'],
    queryFn: listPhaseConfigs,
  });
}

export function useUpdatePhaseConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: Partial<PhaseConfig> }) =>
      updatePhaseConfig(id, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'phase-configs'] }),
  });
}

// ── 模型配置 ──

export function useAdminModelConfigs() {
  return useQuery({
    queryKey: ['interview', 'admin', 'model-configs'],
    queryFn: listModelConfigs,
  });
}

export function useCreateModelConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: Partial<InterviewModelConfig>) => createModelConfig(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'model-configs'] }),
  });
}

export function useUpdateModelConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: Partial<InterviewModelConfig> }) =>
      updateModelConfig(id, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'model-configs'] }),
  });
}

export function useDeleteModelConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteModelConfig,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'model-configs'] }),
  });
}

// ── 数据分析 ──

export function useAnalyticsOverview() {
  return useQuery({
    queryKey: ['interview', 'admin', 'analytics', 'overview'],
    queryFn: getAnalyticsOverview,
  });
}

export function useAnalyticsTrend(period?: string) {
  return useQuery({
    queryKey: ['interview', 'admin', 'analytics', 'trend', period],
    queryFn: () => getAnalyticsTrend(period),
  });
}

export function useAnalyticsUserDetail(userId: string | null) {
  return useQuery({
    queryKey: ['interview', 'admin', 'analytics', 'user', userId],
    queryFn: () => getAnalyticsUserDetail(userId as string),
    enabled: !!userId,
  });
}

// ── 系统配置 ──

export function useAdminSystemConfigs() {
  return useQuery({
    queryKey: ['interview', 'admin', 'system-configs'],
    queryFn: listSystemConfigs,
  });
}

export function useCreateSystemConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: Partial<SystemConfig>) => createSystemConfig(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'system-configs'] }),
  });
}

export function useUpdateSystemConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: Partial<SystemConfig> }) =>
      updateSystemConfig(id, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'system-configs'] }),
  });
}

export function useDeleteSystemConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteSystemConfig,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'system-configs'] }),
  });
}

// ── M03 面试模式 ──

export function useAdminModes(params?: { directionCode?: string; status?: string }) {
  return useQuery({
    queryKey: ['interview', 'admin', 'modes', params],
    queryFn: () => listModes(params),
  });
}

export function useCreateMode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: Parameters<typeof createMode>[0]) => createMode(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'modes'] }),
  });
}

export function useUpdateMode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: Partial<InterviewMode> }) => updateMode(id, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'modes'] }),
  });
}

export function useDeleteMode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteMode,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'modes'] }),
  });
}

// ── M03 系统提示词 ──

export function useAdminSystemPrompts(params?: { directionCode?: string; status?: string }) {
  return useQuery({
    queryKey: ['interview', 'admin', 'system-prompts', params],
    queryFn: () => listSystemPrompts(params),
  });
}

export function useCreateSystemPrompt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: Parameters<typeof createSystemPrompt>[0]) => createSystemPrompt(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'system-prompts'] }),
  });
}

export function useUpdateSystemPrompt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: Partial<SystemPromptTemplateDetail> }) =>
      updateSystemPrompt(id, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'system-prompts'] }),
  });
}

export function useDeleteSystemPrompt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteSystemPrompt,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', 'admin', 'system-prompts'] }),
  });
}

export function usePreviewPrompt(id: string | null) {
  return useMutation({
    mutationFn: (variables: Record<string, string>) => {
      if (!id) throw new Error('No prompt id');
      return previewPrompt(id, variables);
    },
  });
}

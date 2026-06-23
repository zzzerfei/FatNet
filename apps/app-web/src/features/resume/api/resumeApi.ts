import { apiClient } from '@fatnet/http-client';
import { RESUME } from './endpoints';
import type {
  ResumeListResponse,
  ResumeDetail,
  ResumeCreateResult,
  ResumeData,
  ResumeTemplate,
  ResumeAnalysis,
  ApplySuggestionDto,
} from './types';

/** 上传简历文件（PDF/DOCX/TXT） */
export async function uploadResume(file: File): Promise<ResumeCreateResult> {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await apiClient.post<{ success: boolean; data: ResumeCreateResult }>(
    RESUME.upload,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return data.data;
}

/** 创建空白简历 */
export async function createResume(name: string): Promise<ResumeCreateResult> {
  const { data } = await apiClient.post<{ success: boolean; data: ResumeCreateResult }>(
    RESUME.create,
    { name },
  );
  return data.data;
}

/** 获取简历列表 */
export async function getResumeList(page = 1, pageSize = 10): Promise<ResumeListResponse> {
  const { data } = await apiClient.get<{ success: boolean; data: ResumeListResponse }>(
    RESUME.list,
    { params: { page, pageSize } },
  );
  return data.data;
}

/** 获取简历详情 */
export async function getResumeDetail(id: string): Promise<ResumeDetail> {
  const { data } = await apiClient.get<{ success: boolean; data: ResumeDetail }>(RESUME.detail(id));
  return data.data;
}

/** 更新简历结构化数据 */
export async function updateResumeData(
  id: string,
  dto: Partial<
    Pick<
      ResumeData,
      | 'basicInfo'
      | 'workExperiences'
      | 'educations'
      | 'skills'
      | 'projects'
      | 'certifications'
      | 'customSections'
      | 'sectionOrder'
      | 'themeColor'
      | 'templateCode'
      | 'themeConfig'
    >
  >,
): Promise<ResumeData> {
  const { data } = await apiClient.put<{ success: boolean; data: ResumeData }>(
    RESUME.updateData(id),
    dto,
  );
  return data.data;
}

/** 删除简历 */
export async function deleteResume(id: string): Promise<void> {
  await apiClient.delete(RESUME.delete(id));
}

/** 获取简历模板列表 */
export async function getResumeTemplates(): Promise<ResumeTemplate[]> {
  const { data } = await apiClient.get<{ success: boolean; data: ResumeTemplate[] }>(
    RESUME.templates,
  );
  return data.data;
}

/** 触发简历 AI 分析 */
export async function analyzeResume(id: string, directionCode?: string): Promise<ResumeAnalysis> {
  const { data } = await apiClient.post<{ success: boolean; data: ResumeAnalysis }>(
    RESUME.analyze(id),
    { directionCode },
  );
  return data.data;
}

/** 获取简历分析结果（可能返回 null） */
export async function getAnalysis(id: string): Promise<ResumeAnalysis | null> {
  const { data } = await apiClient.get<{ success: boolean; data: ResumeAnalysis | null }>(
    RESUME.analysis(id),
  );
  return data.data;
}

/** 采纳建议，更新简历数据 */
export async function applySuggestion(id: string, dto: ApplySuggestionDto): Promise<ResumeData> {
  const { data } = await apiClient.post<{ success: boolean; data: ResumeData }>(
    RESUME.applySuggestion(id),
    dto,
  );
  return data.data;
}

/** 获取简历预览 HTML */
export async function getPreviewHtml(id: string, templateCode: string): Promise<string> {
  const { data } = await apiClient.get<string>(
    `${RESUME.preview(id)}?template=${templateCode}`,
    { responseType: 'text' },
  );
  return data;
}

/** 重新解析简历 */
export async function reparseResume(id: string): Promise<{ id: string; status: string }> {
  const { data } = await apiClient.post<{ success: boolean; data: { id: string; status: string } }>(
    RESUME.reparse(id),
  );
  return data.data;
}

/** 获取模板列表（精简） */
export async function getTemplateList(): Promise<
  { id: string; code: string; name: string; thumbnailUrl: string | null }[]
> {
  const { data } = await apiClient.get<{
    success: boolean;
    data: { id: string; code: string; name: string; thumbnailUrl: string | null }[];
  }>(RESUME.templates);
  return data.data;
}

/** 上传头像 */
export async function uploadAvatar(id: string, file: File): Promise<{ avatar: string }> {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await apiClient.post<{ success: boolean; data: { avatar: string } }>(
    RESUME.avatar(id),
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return data.data;
}

/** 删除头像 */
export async function deleteAvatar(id: string): Promise<void> {
  await apiClient.delete(RESUME.avatar(id));
}

/** 预览 Markdown 转 HTML */
export async function previewMarkdown(markdown: string): Promise<string> {
  const { data } = await apiClient.post<{ success: boolean; data: { html: string } }>(
    RESUME.previewMarkdown,
    { markdown },
  );
  return data.data.html;
}

/** AI 优化简历内容 */
export async function optimizeResumeContent(
  id: string,
  params: { section: string; index: number | null; field: string; content: string },
): Promise<string> {
  const { data } = await apiClient.post<{ success: boolean; data: { optimizedContent: string } }>(
    RESUME.optimizeContent(id),
    params,
  );
  return data.data.optimizedContent;
}

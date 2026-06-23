import { apiClient } from '@fatnet/http-client';
import type {
  ResumeTemplate,
  ResumeTemplateDetail,
  CreateTemplateDto,
  UpdateTemplateDto,
} from './types';

const BASE = '/interview/resume';

export async function listTemplatesAdmin(): Promise<ResumeTemplate[]> {
  const { data } = await apiClient.get<{ success: boolean; data: ResumeTemplate[] }>(
    `${BASE}/admin/templates`,
  );
  return data.data;
}

export async function getTemplateDetail(code: string): Promise<ResumeTemplateDetail> {
  const { data } = await apiClient.get<{ success: boolean; data: ResumeTemplateDetail }>(
    `${BASE}/templates/${code}`,
  );
  return data.data;
}

export async function createTemplate(dto: CreateTemplateDto): Promise<ResumeTemplateDetail> {
  const { data } = await apiClient.post<{ success: boolean; data: ResumeTemplateDetail }>(
    `${BASE}/templates`,
    dto,
  );
  return data.data;
}

export async function updateTemplate(
  code: string,
  dto: UpdateTemplateDto,
): Promise<ResumeTemplateDetail> {
  const { data } = await apiClient.put<{ success: boolean; data: ResumeTemplateDetail }>(
    `${BASE}/templates/${code}`,
    dto,
  );
  return data.data;
}

export async function deleteTemplate(code: string): Promise<void> {
  await apiClient.delete(`${BASE}/templates/${code}`);
}

export async function toggleTemplate(code: string): Promise<ResumeTemplate> {
  const { data } = await apiClient.post<{ success: boolean; data: ResumeTemplate }>(
    `${BASE}/admin/templates/${code}/toggle`,
  );
  return data.data;
}

export async function generateTemplate(
  description: string,
): Promise<{ htmlTemplate: string; cssTemplate: string }> {
  const { data } = await apiClient.post<{
    success: boolean;
    data: { htmlTemplate: string; cssTemplate: string };
  }>(`${BASE}/admin/templates/generate`, { description });
  return data.data;
}

export async function optimizeTemplate(
  templateCode: string,
  instruction: string,
): Promise<{ htmlTemplate: string; cssTemplate: string }> {
  const { data } = await apiClient.post<{
    success: boolean;
    data: { htmlTemplate: string; cssTemplate: string };
  }>(`${BASE}/admin/templates/optimize`, { templateCode, instruction });
  return data.data;
}

export async function previewTemplate(htmlTemplate: string, cssTemplate: string): Promise<string> {
  const { data } = await apiClient.post<string>(
    `${BASE}/admin/templates/preview`,
    { htmlTemplate, cssTemplate },
    { responseType: 'text' },
  );
  return data;
}

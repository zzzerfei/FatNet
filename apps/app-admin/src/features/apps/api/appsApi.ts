import { apiClient } from '@fatnet/http-client';
import { ADMIN } from './endpoints';
import type { AppItem, AppListResponse, AppPromptItem, AppPromptsGrouped } from './types';

export type { AppItem, AppListResponse, AppPromptItem, AppPromptsGrouped } from './types';

export async function fetchApps(): Promise<AppListResponse> {
  const res = await apiClient.get<{ success: boolean; data: AppListResponse }>(ADMIN.apps);
  return res.data.data;
}

export async function createApp(input: {
  name: string;
  route: string;
  description?: string;
}): Promise<AppItem> {
  const res = await apiClient.post<{ success: boolean; data: AppItem }>(ADMIN.apps, input);
  return res.data.data;
}

export async function updateApp(
  id: string,
  input: { name?: string; route?: string; description?: string; isActive?: boolean },
): Promise<AppItem> {
  const res = await apiClient.patch<{ success: boolean; data: AppItem }>(ADMIN.app(id), input);
  return res.data.data;
}

export async function deleteApp(id: string): Promise<void> {
  await apiClient.delete(ADMIN.app(id));
}

export async function fetchAppPrompts(appId: string): Promise<AppPromptsGrouped> {
  const res = await apiClient.get<{ success: boolean; data: AppPromptsGrouped }>(
    ADMIN.appPrompts(appId),
  );
  return res.data.data;
}

export async function createAppPrompt(
  appId: string,
  input: { role: string; name: string; content: string },
): Promise<AppPromptItem> {
  const res = await apiClient.post<{ success: boolean; data: AppPromptItem }>(
    ADMIN.appPrompts(appId),
    input,
  );
  return res.data.data;
}

export async function updateAppPrompt(
  appId: string,
  promptId: string,
  input: { role?: string; name?: string; content?: string },
): Promise<AppPromptItem> {
  const res = await apiClient.patch<{ success: boolean; data: AppPromptItem }>(
    ADMIN.appPrompt(appId, promptId),
    input,
  );
  return res.data.data;
}

export async function deleteAppPrompt(appId: string, promptId: string): Promise<void> {
  await apiClient.delete(ADMIN.appPrompt(appId, promptId));
}

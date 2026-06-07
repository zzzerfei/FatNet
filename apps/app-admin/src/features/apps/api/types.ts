export interface AppItem {
  id: string;
  name: string;
  route: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AppListResponse {
  items: AppItem[];
  total: number;
}

export interface AppPromptItem {
  id: string;
  appId: string;
  role: string;
  name: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppPromptsGrouped {
  admin: AppPromptItem[];
  user: AppPromptItem[];
  all: AppPromptItem[];
}

export type { AppFormInput } from './schemas';

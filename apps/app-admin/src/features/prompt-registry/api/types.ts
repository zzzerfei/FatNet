export interface PromptRegistryItem {
  id: string;
  key: string;
  type: string;
  name: string;
  content: string;
  variables: unknown;
  version: number;
  scope: string;
  appId: string | null;
  visibility: string;
  isActive: boolean;
  sortOrder: number;
  description: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PromptRegistryListResponse {
  items: PromptRegistryItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface PromptRegistryVersionItem {
  id: string;
  version: number;
  changeNote: string | null;
  createdBy: string | null;
  createdAt: string;
}

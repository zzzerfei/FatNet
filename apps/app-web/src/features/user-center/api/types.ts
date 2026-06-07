export interface UserProfile {
  id: string;
  email: string;
  name: string;
  avatarUrl: string;
  role: string;
  status: string;
}

export interface UserModelConfig {
  id: string;
  userId: string;
  provider: string;
  apiKeyEnc: string;
  apiKeyMasked: string;
  baseUrl: string;
  modelName: string;
  label: string | null;
  isActive: boolean;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserModelConfigListResponse {
  items: UserModelConfig[];
  total: number;
}

export interface ModelStats {
  modelName: string;
  provider: string;
  callCount: number;
  totalTokens: number;
  estimatedCost: number;
  estimatedCostUnit: string;
}

export interface UserStats {
  totalCalls: number;
  totalTokens: number;
  todayCalls: number;
  todayTokens: number;
  byModel: ModelStats[];
  totalEstimatedCost: number;
  totalEstimatedCostUnit: string;
}

export interface CreateUserModelConfigInput {
  provider: string;
  apiKey: string;
  baseUrl: string;
  modelName: string;
  label?: string;
}

export interface UpdateUserModelConfigInput {
  provider?: string;
  apiKey?: string;
  baseUrl?: string;
  modelName?: string;
  label?: string;
  isActive?: boolean;
}

export interface UpdateProfileInput {
  name?: string;
  avatarUrl?: string;
}

import { apiClient } from '@fatnet/http-client';
import { ADMIN } from './endpoints';
import type { UserItem, UserListResponse } from './types';

export type { UserItem, UserListResponse } from './types';

export async function fetchUsers(params: {
  page: number;
  pageSize: number;
  search?: string;
}): Promise<UserListResponse> {
  const res = await apiClient.get<{ success: boolean; data: UserListResponse }>(ADMIN.users, {
    params,
  });
  return res.data.data;
}

export async function updateUserRole(userId: string, role: string): Promise<UserItem> {
  const res = await apiClient.patch<{ success: boolean; data: UserItem }>(ADMIN.user(userId), {
    role,
  });
  return res.data.data;
}

export async function updateUserStatus(userId: string, status: string): Promise<UserItem> {
  const res = await apiClient.patch<{ success: boolean; data: UserItem }>(ADMIN.user(userId), {
    status,
  });
  return res.data.data;
}

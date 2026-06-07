export interface UserItem {
  id: string;
  email: string;
  name: string;
  avatarUrl: string;
  role: string;
  status: string;
  createdAt: string;
}

export interface UserListResponse {
  items: UserItem[];
  total: number;
  page: number;
  pageSize: number;
}
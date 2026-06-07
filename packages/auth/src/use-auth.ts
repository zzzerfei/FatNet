import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@fatnet/http-client';
import type { UserPublic } from './types';

interface AuthMeResponse {
  user: UserPublic | null;
}

export function useAuth() {
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery<AuthMeResponse>({
    queryKey: ['auth', 'me'],
    queryFn: async () => {
      const res = await apiClient.get<AuthMeResponse>('/auth/me');
      return res.data;
    },
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  const user = data?.user ?? undefined;
  const isLoggedIn = Boolean(user);
  const isAdmin = user?.role === 'admin';

  const logout = async () => {
    await apiClient.get('/auth/logout');
    queryClient.setQueryData(['auth', 'me'], { user: null });
  };

  return {
    user,
    isLoading,
    isLoggedIn,
    isAdmin,
    logout,
    error,
  };
}

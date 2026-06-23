import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  createSession,
  getSession,
  startSession,
  pauseSession,
  resumeSession,
  endSession,
  getDashboard,
  getDashboardFull,
  getDirections,
  getHistory,
  getTrend,
  getCheckinDays,
  getGoal,
  upsertGoal,
  deleteGoal,
  deleteSession,
  generateDirectionConfig,
  createUserDirection,
  deleteUserDirection,
} from '../api/interviewApi';
import type {
  CreateSessionDto,
  InterviewSessionStatus,
  GenerateDirectionDto,
  CreateUserDirectionDto,
} from '../api/types';

// ── 会话 ──

export function useSession(sessionId: string | null) {
  return useQuery({
    queryKey: ['interview', 'session', sessionId],
    queryFn: () => getSession(sessionId as string),
    enabled: !!sessionId,
  });
}

export function useCreateSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateSessionDto) => createSession(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interview', 'history'] });
    },
  });
}

export function useStartSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: startSession,
    onSuccess: (_data, sessionId) => {
      queryClient.invalidateQueries({ queryKey: ['interview', 'session', sessionId] });
    },
  });
}

export function usePauseSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: pauseSession,
    onSuccess: (_data, sessionId) => {
      queryClient.invalidateQueries({ queryKey: ['interview', 'session', sessionId] });
    },
  });
}

export function useResumeSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: resumeSession,
    onSuccess: (_data, sessionId) => {
      queryClient.invalidateQueries({ queryKey: ['interview', 'session', sessionId] });
    },
  });
}

export function useEndSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: endSession,
    onSuccess: (_data, sessionId) => {
      queryClient.invalidateQueries({ queryKey: ['interview', 'session', sessionId] });
      queryClient.invalidateQueries({ queryKey: ['interview', 'history'] });
      queryClient.invalidateQueries({ queryKey: ['interview', 'dashboard'] });
    },
  });
}

// ── Dashboard ──

export function useDashboard() {
  return useQuery({
    queryKey: ['interview', 'dashboard'],
    queryFn: getDashboard,
  });
}

export function useDashboardFull(directionCode?: string) {
  return useQuery({
    queryKey: ['interview', 'dashboard-full', directionCode],
    queryFn: () => getDashboardFull(directionCode),
  });
}

export function useDirections() {
  return useQuery({
    queryKey: ['interview', 'directions'],
    queryFn: getDirections,
  });
}

export function useHistory(page = 1, pageSize = 10, directionCode?: string) {
  return useQuery({
    queryKey: ['interview', 'history', page, pageSize, directionCode],
    queryFn: () => getHistory(page, pageSize, directionCode),
  });
}

export function useTrend(directionCode?: string, limit = 20) {
  return useQuery({
    queryKey: ['interview', 'trend', directionCode, limit],
    queryFn: () => getTrend(directionCode, limit),
  });
}

export function useCheckinDays(year: number, month: number) {
  return useQuery({
    queryKey: ['interview', 'checkin', year, month],
    queryFn: () => getCheckinDays(year, month),
    staleTime: 5 * 60 * 1000,
  });
}

export function useGoal() {
  return useQuery({
    queryKey: ['interview', 'goal'],
    queryFn: getGoal,
  });
}

export function useUpsertGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (targetDate: string) => upsertGoal(targetDate),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interview', 'goal'] });
      queryClient.invalidateQueries({ queryKey: ['interview', 'dashboard-full'] });
    },
  });
}

export function useDeleteGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteGoal,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interview', 'goal'] });
      queryClient.invalidateQueries({ queryKey: ['interview', 'dashboard-full'] });
    },
  });
}

export function useDeleteSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteSession,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interview', 'history'] });
      queryClient.invalidateQueries({ queryKey: ['interview', 'dashboard-full'] });
    },
  });
}

// ── 状态标签 ──

const STATUS_LABELS: Record<InterviewSessionStatus, string> = {
  CREATED: '待开始',
  IN_PROGRESS: '进行中',
  PAUSED: '已暂停',
  ENDED: '已结束',
  DELETED: '已删除',
};

const STATUS_COLORS: Record<InterviewSessionStatus, string> = {
  CREATED: 'bg-gray-100 text-gray-700',
  IN_PROGRESS: 'bg-green-100 text-green-700',
  PAUSED: 'bg-yellow-100 text-yellow-700',
  ENDED: 'bg-blue-100 text-blue-700',
  DELETED: 'bg-gray-100 text-gray-500',
};

export function useSessionStatus() {
  return { STATUS_LABELS, STATUS_COLORS };
}

// ── 用户自建方向 ──

export function useGenerateDirection() {
  return useMutation({
    mutationFn: (dto: GenerateDirectionDto) => generateDirectionConfig(dto),
  });
}

export function useCreateUserDirection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateUserDirectionDto) => createUserDirection(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interview', 'directions'] });
      queryClient.invalidateQueries({ queryKey: ['interview', 'dashboard-full'] });
    },
  });
}

export function useDeleteUserDirection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteUserDirection,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interview', 'directions'] });
      queryClient.invalidateQueries({ queryKey: ['interview', 'dashboard-full'] });
    },
  });
}

import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getResumeList, deleteResume, uploadResume, createResume } from '../api/resumeApi';
import type { ResumeStatus } from '../api/types';

export function useResumes(page = 1, pageSize = 10) {
  const listQuery = useQuery({
    queryKey: ['resumes', 'list', page, pageSize],
    queryFn: () => getResumeList(page, pageSize),
  });

  return {
    resumes: listQuery.data?.list ?? [],
    total: listQuery.data?.total ?? 0,
    page: listQuery.data?.page ?? page,
    pageSize: listQuery.data?.pageSize ?? pageSize,
    isLoading: listQuery.isLoading,
    error: listQuery.error,
    refetch: listQuery.refetch,
  };
}

export function useDeleteResume() {
  const queryClient = useQueryClient();

  const deleteMutation = useMutation({
    mutationFn: deleteResume,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resumes'] });
    },
  });

  return {
    deleteResume: deleteMutation.mutate,
    isDeleting: deleteMutation.isPending,
  };
}

export function useUploadResume() {
  const queryClient = useQueryClient();
  const [progress, setProgress] = useState(0);

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      setProgress(30);
      const result = await uploadResume(file);
      setProgress(100);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resumes'] });
      setProgress(0);
    },
    onError: () => {
      setProgress(0);
    },
  });

  return {
    upload: uploadMutation.mutate,
    isUploading: uploadMutation.isPending,
    progress,
    error: uploadMutation.error,
  };
}

export function useCreateResume() {
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: createResume,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resumes'] });
    },
  });

  return {
    createResume: createMutation.mutate,
    isCreating: createMutation.isPending,
  };
}

const STATUS_LABELS: Record<ResumeStatus, string> = {
  UPLOADING: '上传中',
  PARSING: '解析中',
  PARSED: '已解析',
  FAILED: '失败',
  EDITING: '编辑中',
};

const STATUS_COLORS: Record<ResumeStatus, string> = {
  UPLOADING: 'bg-blue-100 text-blue-700',
  PARSING: 'bg-yellow-100 text-yellow-700',
  PARSED: 'bg-green-100 text-green-700',
  FAILED: 'bg-red-100 text-red-700',
  EDITING: 'bg-purple-100 text-purple-700',
};

export function useResumeStatus() {
  const getStatusLabel = useCallback((status: ResumeStatus) => STATUS_LABELS[status], []);
  const getStatusColor = useCallback((status: ResumeStatus) => STATUS_COLORS[status], []);
  return { getStatusLabel, getStatusColor };
}

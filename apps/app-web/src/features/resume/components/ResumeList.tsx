import { useState } from 'react';
import { FileText, Trash2, Loader2 } from 'lucide-react';
import { useResumes, useDeleteResume, useResumeStatus } from '../hooks/useResumes';
import type { ResumeListItem } from '../api/types';

interface ResumeListProps {
  onSelect?: (id: string) => void;
}

function DeleteConfirmDialog({
  onConfirm,
  onCancel,
}: {
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={onCancel}
    >
      <div className="w-80 rounded-lg bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-base font-medium text-gray-900">确认删除</h3>
        <p className="mt-2 text-sm text-gray-500">删除后无法恢复，确定要删除这份简历吗？</p>
        <div className="mt-4 flex justify-end gap-3">
          <button
            onClick={onCancel}
            className="rounded-md px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100"
          >
            取消
          </button>
          <button
            onClick={onConfirm}
            className="rounded-md bg-red-500 px-3 py-1.5 text-sm text-white hover:bg-red-600"
          >
            删除
          </button>
        </div>
      </div>
    </div>
  );
}

function ResumeCard({
  item,
  onSelect,
  onDelete,
}: {
  item: ResumeListItem;
  onSelect?: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const { getStatusLabel, getStatusColor } = useResumeStatus();
  const [showConfirm, setShowConfirm] = useState(false);

  return (
    <>
      <div className="group flex items-center gap-4 rounded-lg border bg-white p-4 transition-shadow hover:shadow-md">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50">
          <FileText className="h-5 w-5 text-blue-500" />
        </div>
        <div className="flex-1 min-w-0">
          <h3
            className="cursor-pointer truncate text-sm font-medium text-gray-900 hover:text-blue-600"
            onClick={() => onSelect?.(item.id)}
          >
            {item.name || '未命名简历'}
          </h3>
          <p className="text-xs text-gray-400">
            {new Date(item.createdAt).toLocaleDateString('zh-CN')}
          </p>
        </div>
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-medium ${getStatusColor(item.status)}`}
        >
          {getStatusLabel(item.status)}
        </span>
        <button
          onClick={() => setShowConfirm(true)}
          className="opacity-0 group-hover:opacity-100 transition-opacity p-1 text-gray-400 hover:text-red-500"
          title="删除"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
      {showConfirm && (
        <DeleteConfirmDialog
          onConfirm={() => {
            onDelete(item.id);
            setShowConfirm(false);
          }}
          onCancel={() => setShowConfirm(false)}
        />
      )}
    </>
  );
}

export function ResumeList({ onSelect }: ResumeListProps) {
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const { resumes, total, isLoading, error, refetch } = useResumes(page, pageSize);
  const { deleteResume } = useDeleteResume();
  const totalPages = Math.ceil(total / pageSize);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
        <span className="ml-2 text-sm text-gray-400">加载中...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-8 text-center">
        <p className="text-sm text-red-500">加载失败</p>
        <button onClick={() => refetch()} className="mt-2 text-xs text-blue-500 hover:underline">
          重试
        </button>
      </div>
    );
  }

  if (resumes.length === 0) {
    return (
      <div className="py-12 text-center">
        <FileText className="mx-auto h-12 w-12 text-gray-300" />
        <p className="mt-2 text-sm text-gray-400">暂无简历，上传一份开始吧</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {resumes.map((item) => (
        <ResumeCard key={item.id} item={item} onSelect={onSelect} onDelete={deleteResume} />
      ))}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="rounded px-3 py-1 text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-40"
          >
            上一页
          </button>
          <span className="text-sm text-gray-500">
            {page} / {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            className="rounded px-3 py-1 text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-40"
          >
            下一页
          </button>
        </div>
      )}
    </div>
  );
}

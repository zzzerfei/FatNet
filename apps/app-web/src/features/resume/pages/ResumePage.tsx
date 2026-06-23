import { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Upload,
  FileText,
  Star,
  CheckCircle,
  Clock,
  Eye,
  Pencil,
  Trash2,
  Loader2,
  Plus,
  X,
} from 'lucide-react';
import {
  useResumes,
  useDeleteResume,
  useUploadResume,
  useCreateResume,
  useResumeStatus,
} from '../hooks/useResumes';
import { cn } from '@/lib/utils';

/* ── 共享样式常量 ── */
const btnPrimary =
  'inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-medium text-white transition-all duration-200 interview-gradient shadow-[0_2px_8px_rgba(108,92,231,0.25)] hover:-translate-y-0.5 hover:shadow-[0_4px_12px_rgba(108,92,231,0.35)]';
const btnOutline =
  'inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[12px] font-medium border border-[#E8E8F0] text-[#636E72] transition-all duration-200 hover:border-[#6C5CE7] hover:text-[#6C5CE7]';
const btnDanger =
  'inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[12px] font-medium bg-[rgba(255,118,117,0.1)] text-[#FF7675] transition-all duration-200 hover:bg-[rgba(255,118,117,0.2)]';

/* ── 删除确认弹窗 ── */
function DeleteModal({
  name,
  onConfirm,
  onCancel,
}: {
  name: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 animate-[fadeIn_0.2s_ease]"
      onClick={onCancel}
    >
      <div
        className="w-[420px] max-w-[90vw] rounded-3xl bg-white p-8 shadow-[0_8px_32px_rgba(108,92,231,0.16)] animate-[scaleIn_0.25s_ease]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-center mb-6">
          <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-[rgba(255,118,117,0.1)] flex items-center justify-center">
            <Trash2 className="w-6 h-6 text-[#FF7675]" />
          </div>
          <h3 className="text-[18px] font-bold text-[#2D3436] mb-2">确认删除简历？</h3>
          <p className="text-[14px] text-[#B2BEC3]">
            删除后无法恢复，与该简历关联的面试记录将保留。
          </p>
        </div>
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={onCancel}
            className="px-7 py-2.5 rounded-xl text-[14px] font-medium border border-[#E8E8F0] text-[#636E72] hover:border-[#6C5CE7] hover:text-[#6C5CE7] transition-all"
          >
            取消
          </button>
          <button
            onClick={onConfirm}
            className="px-7 py-2.5 rounded-xl text-[14px] font-medium bg-[rgba(255,118,117,0.1)] text-[#FF7675] hover:bg-[rgba(255,118,117,0.2)] transition-all"
          >
            确认删除
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── 简历卡片 ── */
function ResumeCard({
  item,
  isDefault,
  onSelect,
  onEdit,
  onDelete,
  onSetDefault,
}: {
  item: { id: string; name: string | null; status: string; createdAt: string };
  isDefault: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onSetDefault: () => void;
}) {
  const { getStatusLabel } = useResumeStatus();
  const status = item.status as Parameters<typeof getStatusLabel>[0];
  const isAnalyzed = status === 'PARSED' || status === 'EDITING';

  return (
    <div
      onClick={onSelect}
      className={cn(
        'rounded-2xl overflow-hidden cursor-pointer transition-all duration-250 border-2 bg-white',
        'shadow-[0_2px_8px_rgba(108,92,231,0.08)] hover:-translate-y-1 hover:shadow-[0_8px_32px_rgba(108,92,231,0.16)]',
        isDefault ? 'border-[#6C5CE7]' : 'border-transparent hover:border-[#A29BFE]',
      )}
    >
      {/* 缩略图区域 */}
      <div className="w-full h-[180px] bg-[#F8F8FE] relative flex items-center justify-center overflow-hidden">
        <FileText className="w-16 h-16 text-[#E8E8F0]" />
        {/* 默认标记 */}
        {isDefault && (
          <span className="absolute top-2 right-2 bg-[#6C5CE7] text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1">
            <Star className="w-3 h-3" /> 默认
          </span>
        )}
        {/* 状态标签 */}
        <span
          className={cn(
            'absolute top-2 left-2 text-[11px] font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1',
            isAnalyzed
              ? 'bg-[rgba(0,184,148,0.15)] text-[#00B894]'
              : 'bg-[rgba(253,203,110,0.2)] text-[#E17055]',
          )}
        >
          {isAnalyzed ? (
            <>
              <CheckCircle className="w-3 h-3" /> 已分析
            </>
          ) : (
            <>
              <Clock className="w-3 h-3" /> 待分析
            </>
          )}
        </span>
      </div>

      {/* 信息区域 */}
      <div className="px-4 py-3.5">
        <h3 className="text-[15px] font-semibold text-[#2D3436] truncate mb-1">
          {item.name || '未命名简历'}
        </h3>
        <p className="text-[12px] text-[#B2BEC3] mb-3">
          更新于 {new Date(item.createdAt).toLocaleDateString('zh-CN')}
        </p>
        <div className="flex gap-1.5">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
            }}
            className={btnOutline + ' flex-1'}
          >
            <Eye className="w-3.5 h-3.5" /> 详情
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit();
            }}
            className={btnOutline + ' flex-1'}
          >
            <Pencil className="w-3.5 h-3.5" /> 编辑
          </button>
          {isDefault ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className={btnDanger}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          ) : (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onSetDefault();
                }}
                className={btnOutline}
              >
                <Star className="w-3.5 h-3.5" /> 设为默认
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete();
                }}
                className={btnDanger}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── 主页面 ── */
export function ResumePage() {
  const navigate = useNavigate();
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [createName, setCreateName] = useState('');

  const { resumes, total, isLoading } = useResumes(1, 50);
  const { deleteResume } = useDeleteResume();
  const { upload, isUploading, error: uploadError } = useUploadResume();
  const { createResume, isCreating } = useCreateResume();

  // 默认简历取列表中第一个（后续可由后端字段判断）
  const defaultResumeId = resumes.length > 0 ? resumes[0].id : null;

  const handleUploadSuccess = useCallback(
    (id: string) => {
      navigate(`/interview/resume/${id}`);
    },
    [navigate],
  );

  const handleFiles = useCallback(
    (files: FileList | null) => {
      if (!files?.length) return;
      const file = files[0];
      if (!file) return;
      upload(file, {
        onSuccess: (result) => handleUploadSuccess(result.id),
      });
    },
    [upload, handleUploadSuccess],
  );

  const handleCreate = useCallback(() => {
    if (!createName.trim()) return;
    createResume(createName.trim(), {
      onSuccess: (result) => {
        setShowCreate(false);
        setCreateName('');
        navigate(`/interview/resume/${result.id}`);
      },
    });
  }, [createName, createResume, navigate]);

  const handleDelete = useCallback(
    (id: string) => {
      deleteResume(id);
      setDeleteTarget(null);
    },
    [deleteResume],
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#6C5CE7]" />
      </div>
    );
  }

  return (
    <div className="min-h-full animate-[pageIn_0.4s_ease]">
      <div className="max-w-[1120px] mx-auto px-6 py-7 pb-16">
        {/* 页面头部 */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-[24px] font-bold text-[#2D3436] flex items-center gap-2">
              <FileText className="w-6 h-6 text-[#6C5CE7]" />
              我的简历
            </h1>
            <p className="text-[13px] text-[#B2BEC3] mt-1">
              上传和管理你的简历，AI将为你量身定制面试题目
            </p>
          </div>
          <button onClick={() => uploadInputRef.current?.click()} className={btnPrimary}>
            <Plus className="w-4 h-4" /> 上传新简历
          </button>
        </div>

        {/* 拖拽上传区 */}
        <div
          onClick={() => uploadInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            handleFiles(e.dataTransfer.files);
          }}
          className={cn(
            'border-2 border-dashed rounded-3xl py-10 px-8 text-center mb-7 cursor-pointer transition-all duration-300',
            dragOver
              ? 'border-[#6C5CE7] bg-[rgba(108,92,231,0.08)] scale-[1.01]'
              : 'border-[#E8E8F0] bg-[rgba(108,92,231,0.02)] hover:border-[#A29BFE] hover:bg-[rgba(108,92,231,0.04)]',
            isUploading && 'pointer-events-none opacity-60',
          )}
        >
          {isUploading ? (
            <Loader2 className="w-10 h-10 mx-auto mb-3 animate-spin text-[#6C5CE7]" />
          ) : (
            <Upload
              className={cn(
                'w-10 h-10 mx-auto mb-3 transition-colors',
                dragOver ? 'text-[#6C5CE7]' : 'text-[#B2BEC3]',
              )}
            />
          )}
          <p className="text-[16px] font-semibold text-[#2D3436] mb-1.5">
            {isUploading ? '上传中...' : '拖拽简历文件到此处上传'}
          </p>
          <p className="text-[13px] text-[#B2BEC3]">
            支持 PDF、DOCX 格式，单个文件不超过 10MB
            <br />
            或者 <span className="text-[#6C5CE7] font-medium cursor-pointer">点击选择文件</span>
          </p>
          <input
            ref={uploadInputRef}
            type="file"
            accept=".pdf,.docx,.txt"
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
        </div>

        {/* 上传错误提示 */}
        {uploadError && (
          <div className="flex items-center gap-2 rounded-xl bg-[rgba(255,118,117,0.08)] p-3 mb-4 text-[13px] text-[#FF7675]">
            <X className="w-4 h-4 shrink-0" />
            <span>{(uploadError as Error)?.message || '上传失败'}</span>
          </div>
        )}

        {/* 新建简历输入框 */}
        {showCreate && (
          <div className="flex items-center gap-3 rounded-2xl bg-white p-4 mb-4 shadow-[0_2px_8px_rgba(108,92,231,0.08)]">
            <FileText className="w-5 h-5 text-[#B2BEC3]" />
            <input
              value={createName}
              onChange={(e) => setCreateName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              placeholder="输入简历名称"
              className="flex-1 rounded-xl border border-[#E8E8F0] px-3.5 py-2.5 text-[14px] outline-none transition-all focus:border-[#6C5CE7] focus:ring-2 focus:ring-[rgba(108,92,231,0.15)]"
              autoFocus
            />
            <button
              onClick={handleCreate}
              disabled={isCreating || !createName.trim()}
              className={btnPrimary + ' disabled:opacity-50'}
            >
              {isCreating ? <Loader2 className="w-4 h-4 animate-spin" /> : '创建'}
            </button>
            <button
              onClick={() => {
                setShowCreate(false);
                setCreateName('');
              }}
              className="px-3 py-2 text-[13px] text-[#636E72] hover:bg-gray-100 rounded-xl transition-colors"
            >
              取消
            </button>
          </div>
        )}

        {/* 简历卡片网格 */}
        {resumes.length === 0 ? (
          <div className="text-center py-20">
            <FileText className="w-16 h-16 mx-auto mb-4 text-[#E8E8F0]" />
            <h3 className="text-[20px] font-semibold text-[#2D3436] mb-2">暂无简历</h3>
            <p className="text-[14px] text-[#B2BEC3] max-w-[400px] mx-auto mb-6">
              上传一份简历，AI 将为你量身定制面试题目
            </p>
            <button onClick={() => uploadInputRef.current?.click()} className={btnPrimary}>
              <Upload className="w-4 h-4" /> 上传简历
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-5">
            {resumes.map((item) => (
              <ResumeCard
                key={item.id}
                item={item}
                isDefault={item.id === defaultResumeId}
                onSelect={() => navigate(`/interview/resume/${item.id}`)}
                onEdit={() => navigate(`/interview/resume/${item.id}/edit`)}
                onDelete={() => setDeleteTarget({ id: item.id, name: item.name || '未命名简历' })}
                onSetDefault={() => {
                  // TODO: 调用设为默认API
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* 删除确认弹窗 */}
      {deleteTarget && (
        <DeleteModal
          name={deleteTarget.name}
          onConfirm={() => handleDelete(deleteTarget.id)}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}

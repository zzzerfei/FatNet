import { useState, useEffect, useCallback, useRef } from 'react';
import { X, ChevronUp, ChevronDown, Trash2, Camera, Plus } from 'lucide-react';
import { MarkdownEditor } from './MarkdownEditor';
import { uploadAvatar, deleteAvatar } from '../api/resumeApi';

/* ── 类型定义 ── */
export interface SectionEditTarget {
  section: string;
  index: number | null; // null = 编辑整个模块, >= 0 = 编辑单条
}

interface SectionEditorDrawerProps {
  target: SectionEditTarget;
  data: unknown; // basicInfo 对象 或 数组
  resumeId: string;
  onSave: (section: string, index: number | null, value: unknown) => void;
  onAddItem?: (section: string) => void;
  onMoveUp?: (section: string, index: number) => void;
  onMoveDown?: (section: string, index: number) => void;
  onDelete?: (section: string, index: number) => void;
  onClose: () => void;
}

/* ── 字段定义 ── */
interface FieldDef {
  key: string;
  label: string;
  type: 'text' | 'month' | 'textarea' | 'markdown';
  placeholder?: string;
}

function getFieldsForSection(section: string): FieldDef[] {
  switch (section) {
    case 'basicInfo':
      return [
        { key: 'name', label: '姓名', type: 'text', placeholder: '请输入姓名' },
        { key: 'title', label: '职位', type: 'text', placeholder: '如：前端工程师' },
        { key: 'phone', label: '电话', type: 'text', placeholder: '138xxxx0000' },
        { key: 'email', label: '邮箱', type: 'text', placeholder: 'you@email.com' },
        { key: 'city', label: '城市', type: 'text', placeholder: '如：上海' },
        { key: 'github', label: 'GitHub', type: 'text', placeholder: 'github.com/xxx' },
        { key: 'blog', label: '博客', type: 'text', placeholder: 'https://xxx.com' },
        { key: 'wechat', label: '微信', type: 'text', placeholder: '微信号' },
        { key: 'intention', label: '求职意向', type: 'text', placeholder: '如：前端开发' },
        { key: 'summary', label: '个人简介', type: 'markdown', placeholder: '支持 Markdown 语法' },
      ];
    case 'workExperiences':
      return [
        { key: 'company', label: '公司', type: 'text', placeholder: '公司名称' },
        { key: 'position', label: '职位', type: 'text', placeholder: '岗位名称' },
        { key: 'startDate', label: '开始时间', type: 'month', placeholder: '2024-01' },
        { key: 'endDate', label: '结束时间', type: 'month', placeholder: '2024-06 或 至今' },
        {
          key: 'description',
          label: '工作描述',
          type: 'markdown',
          placeholder: '支持 Markdown 语法',
        },
      ];
    case 'projects':
      return [
        { key: 'name', label: '项目名', type: 'text', placeholder: '项目名称' },
        { key: 'role', label: '角色', type: 'text', placeholder: '你的角色' },
        { key: 'startDate', label: '开始时间', type: 'month', placeholder: '2024-01' },
        { key: 'endDate', label: '结束时间', type: 'month', placeholder: '2024-06 或 至今' },
        { key: 'techStack', label: '技术栈', type: 'text', placeholder: 'React, TypeScript, ...' },
        {
          key: 'description',
          label: '项目描述',
          type: 'markdown',
          placeholder: '支持 Markdown 语法',
        },
      ];
    case 'educations':
      return [
        { key: 'school', label: '学校', type: 'text', placeholder: '学校名称' },
        { key: 'major', label: '专业', type: 'text', placeholder: '专业名称' },
        { key: 'degree', label: '学历', type: 'text', placeholder: '本科/硕士/博士' },
        { key: 'startDate', label: '开始时间', type: 'month', placeholder: '2020-09' },
        { key: 'endDate', label: '结束时间', type: 'month', placeholder: '2024-06' },
        { key: 'gpa', label: 'GPA', type: 'text', placeholder: '3.8/4.0' },
      ];
    case 'skills':
      return [{ key: 'level', label: '等级', type: 'text', placeholder: '如：熟练' }];
    case 'certifications':
      return [
        { key: 'name', label: '证书名', type: 'text', placeholder: '证书名称' },
        { key: 'issuer', label: '颁发机构', type: 'text', placeholder: '颁发机构' },
        { key: 'date', label: '日期', type: 'month', placeholder: '2024-01' },
      ];
    default:
      return [];
  }
}

const SECTION_LABELS: Record<string, string> = {
  basicInfo: '基本信息',
  workExperiences: '工作经历',
  projects: '项目经历',
  educations: '教育背景',
  skills: '技能标签',
  certifications: '证书',
  customSections: '自定义区块',
};

/* ── 单条条目编辑卡片 ── */
function EntryEditor({
  entry,
  fields,
  section,
  index,
  totalCount,
  resumeId,
  onChange,
  onMoveUp,
  onMoveDown,
  onDelete,
}: {
  entry: Record<string, unknown>;
  fields: FieldDef[];
  section: string;
  index: number;
  totalCount: number;
  resumeId: string;
  onChange: (field: string, value: unknown) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="border border-[#E8E8F0] rounded-xl p-4 space-y-3 bg-[#FAFAFF]">
      <div className="flex items-center justify-between mb-1">
        <span className="text-[12px] font-semibold text-[#6C5CE7]">#{index + 1}</span>
        <div className="flex items-center gap-1">
          <button
            onClick={onMoveUp}
            disabled={index <= 0}
            className="w-7 h-7 rounded-md flex items-center justify-center text-[#636E72] hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            title="上移"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onMoveDown}
            disabled={index >= totalCount - 1}
            className="w-7 h-7 rounded-md flex items-center justify-center text-[#636E72] hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            title="下移"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onDelete}
            className="w-7 h-7 rounded-md flex items-center justify-center text-[#FF7675] hover:bg-red-50 transition-colors"
            title="删除"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      {fields.map((field) => (
        <div key={field.key}>
          <label className="block text-[12px] font-semibold text-[#636E72] mb-1">
            {field.label}
          </label>
          {field.type === 'markdown' ? (
            <MarkdownEditor
              value={(entry[field.key] as string) ?? ''}
              onChange={(v) => onChange(field.key, v)}
              placeholder={field.placeholder}
              aiOptimize={resumeId ? { resumeId, section, index, field: field.key } : undefined}
            />
          ) : (
            <input
              type={field.type === 'month' ? 'text' : field.type}
              className="w-full px-3 py-2 rounded-lg text-[13px] border-[1.5px] border-[#E8E8F0] bg-white text-[#2D3436] outline-none transition-all duration-200 placeholder:text-[#B2BEC3] focus:border-[#6C5CE7] focus:ring-2 focus:ring-[rgba(108,92,231,0.1)]"
              value={(entry[field.key] as string) ?? ''}
              onChange={(e) => onChange(field.key, e.target.value)}
              placeholder={field.placeholder}
            />
          )}
        </div>
      ))}
    </div>
  );
}

/* ── 主组件 ── */
export function SectionEditorDrawer({
  target,
  data,
  resumeId,
  onSave,
  onAddItem,
  onMoveUp,
  onMoveDown,
  onDelete,
  onClose,
}: SectionEditorDrawerProps) {
  const [formData, setFormData] = useState<Record<string, unknown>>({});
  const [entriesData, setEntriesData] = useState<Record<string, unknown>[]>([]);
  const [dirty, setDirty] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isBasicInfo = target.section === 'basicInfo';
  const isArraySection = !isBasicInfo;
  // index !== null 表示只编辑单条（从预览区点击条目触发）
  const isSingleEntry = isArraySection && target.index !== null;

  useEffect(() => {
    if (isBasicInfo) {
      setFormData(data as Record<string, unknown>);
    } else if (Array.isArray(data)) {
      if (isSingleEntry && target.index !== null) {
        setFormData(data[target.index] as Record<string, unknown>);
      } else {
        // 编辑整个模块：加载所有条目
        setEntriesData(data.map((item) => ({ ...(item as Record<string, unknown>) })));
      }
    }
    setDirty(false);
  }, [target, data, isBasicInfo, isSingleEntry]);

  const handleChange = useCallback((field: string, value: unknown) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setDirty(true);
  }, []);

  const handleEntryChange = useCallback((index: number, field: string, value: unknown) => {
    setEntriesData((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
    setDirty(true);
  }, []);

  // 头像上传
  const handleAvatarUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file || !resumeId) return;
      setUploading(true);
      try {
        const result = await uploadAvatar(resumeId, file);
        setFormData((prev) => ({ ...prev, avatar: result.avatar }));
        setDirty(true);
      } catch {
        // ignore
      } finally {
        setUploading(false);
      }
    },
    [resumeId],
  );

  // 头像删除
  const handleAvatarDelete = useCallback(async () => {
    if (!resumeId) return;
    try {
      await deleteAvatar(resumeId);
      setFormData((prev) => {
        const next = { ...prev };
        delete next.avatar;
        return next;
      });
      setDirty(true);
    } catch {
      // ignore
    }
  }, [resumeId]);

  const handleSave = useCallback(() => {
    if (isBasicInfo) {
      onSave(target.section, null, formData);
    } else if (isSingleEntry) {
      onSave(target.section, target.index, formData);
    } else {
      // 保存整个模块的所有条目
      onSave(target.section, null, entriesData);
    }
    setDirty(false);
  }, [target, formData, entriesData, isBasicInfo, isSingleEntry, onSave]);

  const fields = getFieldsForSection(target.section);
  const title = SECTION_LABELS[target.section] || target.section;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 animate-[slideUp_0.25s_ease]">
      {/* 遮罩 */}
      <div className="absolute inset-0 bg-black/20 -z-10" onClick={onClose} />

      {/* 抽屉 */}
      <div className="bg-white rounded-t-2xl shadow-[0_-4px_24px_rgba(0,0,0,0.12)] max-h-[75vh] flex flex-col">
        {/* 头部 */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E8E8F0] shrink-0">
          <div className="flex items-center gap-2">
            <h3 className="text-[15px] font-semibold text-[#2D3436]">
              编辑{title}
              {isSingleEntry && target.index !== null && (
                <span className="text-[12px] text-[#B2BEC3] ml-1">#{target.index + 1}</span>
              )}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#B2BEC3] hover:bg-[#F8F9FE] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 内容区 */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* ── basicInfo 编辑 ── */}
          {isBasicInfo && (
            <>
              {/* 头像上传 */}
              <div className="flex items-center gap-4">
                <div className="relative group">
                  {(formData.avatar as string) ? (
                    <img
                      src={formData.avatar as string}
                      alt="头像"
                      className="w-16 h-16 rounded-full object-cover border-2 border-[#E8E8F0]"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-[#F8F9FE] border-2 border-dashed border-[#D1D8E0] flex items-center justify-center">
                      <Camera className="w-5 h-5 text-[#B2BEC3]" />
                    </div>
                  )}
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="absolute inset-0 rounded-full bg-black/0 group-hover:bg-black/30 flex items-center justify-center transition-colors"
                  >
                    {uploading ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                    ) : (
                      <Camera className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                    )}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleAvatarUpload}
                  />
                </div>
                <div className="flex-1">
                  <p className="text-[13px] font-medium text-[#2D3436]">头像</p>
                  <p className="text-[11px] text-[#B2BEC3]">点击上传，支持 JPG/PNG</p>
                  {(formData.avatar as string) && (
                    <button
                      onClick={handleAvatarDelete}
                      className="text-[11px] text-[#FF7675] hover:underline mt-1"
                    >
                      删除头像
                    </button>
                  )}
                </div>
              </div>
              {/* 表单字段 */}
              {fields.map((field) => (
                <div key={field.key}>
                  <label className="block text-[12px] font-semibold text-[#636E72] mb-1.5">
                    {field.label}
                  </label>
                  {field.type === 'markdown' ? (
                    <MarkdownEditor
                      value={(formData[field.key] as string) ?? ''}
                      onChange={(v) => handleChange(field.key, v)}
                      placeholder={field.placeholder}
                      aiOptimize={
                        resumeId
                          ? { resumeId, section: target.section, index: null, field: field.key }
                          : undefined
                      }
                    />
                  ) : (
                    <input
                      type={field.type === 'month' ? 'text' : field.type}
                      className="w-full px-3 py-2.5 rounded-lg text-[13px] border-[1.5px] border-[#E8E8F0] bg-white text-[#2D3436] outline-none transition-all duration-200 placeholder:text-[#B2BEC3] focus:border-[#6C5CE7] focus:ring-2 focus:ring-[rgba(108,92,231,0.1)]"
                      value={(formData[field.key] as string) ?? ''}
                      onChange={(e) => handleChange(field.key, e.target.value)}
                      placeholder={field.placeholder}
                    />
                  )}
                </div>
              ))}
            </>
          )}

          {/* ── 单条条目编辑（从预览区点击单条触发） ── */}
          {isSingleEntry && (
            <>
              {/* 上移/下移/删除 */}
              <div className="flex items-center gap-1.5 pb-2">
                <button
                  onClick={() => {
                    if (target.index !== null) onMoveUp?.(target.section, target.index);
                  }}
                  disabled={target.index === null || target.index <= 0}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#636E72] hover:bg-[#F8F9FE] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  title="上移"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    if (target.index !== null) onMoveDown?.(target.section, target.index);
                  }}
                  disabled={target.index === null}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#636E72] hover:bg-[#F8F9FE] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  title="下移"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
                <div className="w-px h-5 bg-[#E8E8F0] mx-1" />
                <button
                  onClick={() => {
                    if (target.index !== null) onDelete?.(target.section, target.index);
                  }}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#FF7675] hover:bg-red-50 transition-colors"
                  title="删除"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              {/* 表单字段 */}
              {fields.map((field) => (
                <div key={field.key}>
                  <label className="block text-[12px] font-semibold text-[#636E72] mb-1.5">
                    {field.label}
                  </label>
                  {field.type === 'markdown' ? (
                    <MarkdownEditor
                      value={(formData[field.key] as string) ?? ''}
                      onChange={(v) => handleChange(field.key, v)}
                      placeholder={field.placeholder}
                      aiOptimize={
                        resumeId
                          ? {
                              resumeId,
                              section: target.section,
                              index: target.index,
                              field: field.key,
                            }
                          : undefined
                      }
                    />
                  ) : (
                    <input
                      type={field.type === 'month' ? 'text' : field.type}
                      className="w-full px-3 py-2.5 rounded-lg text-[13px] border-[1.5px] border-[#E8E8F0] bg-white text-[#2D3436] outline-none transition-all duration-200 placeholder:text-[#B2BEC3] focus:border-[#6C5CE7] focus:ring-2 focus:ring-[rgba(108,92,231,0.1)]"
                      value={(formData[field.key] as string) ?? ''}
                      onChange={(e) => handleChange(field.key, e.target.value)}
                      placeholder={field.placeholder}
                    />
                  )}
                </div>
              ))}
            </>
          )}

          {/* ── 整个模块编辑（从左侧模块管理点击触发） ── */}
          {isArraySection && !isSingleEntry && (
            <>
              <div className="space-y-3">
                {entriesData.map((entry, idx) => (
                  <EntryEditor
                    key={idx}
                    entry={entry}
                    fields={fields}
                    section={target.section}
                    index={idx}
                    totalCount={entriesData.length}
                    resumeId={resumeId}
                    onChange={(field, value) => handleEntryChange(idx, field, value)}
                    onMoveUp={() => onMoveUp?.(target.section, idx)}
                    onMoveDown={() => onMoveDown?.(target.section, idx)}
                    onDelete={() => {
                      onDelete?.(target.section, idx);
                      setEntriesData((prev) => prev.filter((_, i) => i !== idx));
                    }}
                  />
                ))}
              </div>
              {/* 新增按钮 */}
              <button
                onClick={() => onAddItem?.(target.section)}
                className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-[13px] font-medium border border-dashed border-[#D1D8E0] text-[#6C5CE7] hover:border-[#6C5CE7] hover:bg-[#FAFAFF] transition-all"
              >
                <Plus className="w-4 h-4" />
                添加一条{title}
              </button>
            </>
          )}
        </div>

        {/* 底部操作栏 */}
        <div className="flex items-center justify-between px-5 py-3.5 border-t border-[#E8E8F0] shrink-0">
          <span className="text-[12px] text-[#B2BEC3]">
            {dirty ? '有未保存的更改' : '所有更改已保存'}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-[13px] font-medium border border-[#E8E8F0] text-[#636E72] hover:border-[#6C5CE7] hover:text-[#6C5CE7] transition-all"
            >
              取消
            </button>
            <button
              onClick={handleSave}
              disabled={!dirty}
              className="px-4 py-2 rounded-xl text-[13px] font-medium text-white bg-[#6C5CE7] hover:bg-[#5A4BD1] disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_2px_8px_rgba(108,92,231,0.25)] transition-all"
            >
              保存
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

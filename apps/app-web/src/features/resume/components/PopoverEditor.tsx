import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

export interface EditTarget {
  section: string;
  index: number | null;
}

interface PopoverEditorProps {
  target: EditTarget;
  data: unknown;
  position: { x: number; y: number };
  onSave: (section: string, index: number | null, value: unknown) => void;
  onClose: () => void;
}

export function PopoverEditor({ target, data, position, onSave, onClose }: PopoverEditorProps) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const [formData, setFormData] = useState<Record<string, unknown>>({});

  useEffect(() => {
    if (target.section === 'basicInfo') {
      setFormData(data as Record<string, unknown>);
    } else if (target.index !== null && Array.isArray(data)) {
      setFormData(data[target.index] as Record<string, unknown>);
    }
  }, [target, data]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  const handleChange = (field: string, value: unknown) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    onSave(target.section, target.index, formData);
    onClose();
  };

  const fields = getFieldsForSection(target.section);

  // 确保 popover 不超出视口
  const style = {
    left: Math.min(position.x, window.innerWidth - 360),
    top: Math.min(position.y, window.innerHeight - 400),
  };

  return (
    <div
      ref={popoverRef}
      className="fixed z-50 bg-white rounded-xl shadow-[0_8px_32px_rgba(0,0,0,0.15)] border border-[#E8E8F0] w-[340px] max-h-[80vh] overflow-y-auto"
      style={style}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#E8E8F0]">
        <h3 className="text-[14px] font-semibold text-[#2D3436]">
          编辑{getSectionTitle(target.section)}
        </h3>
        <button onClick={onClose} className="text-[#B2BEC3] hover:text-[#2D3436] transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="p-4 space-y-3">
        {fields.map((field) => (
          <div key={field.key}>
            <label className="block text-[12px] font-medium text-[#636E72] mb-1">
              {field.label}
            </label>
            {field.type === 'textarea' ? (
              <textarea
                className="w-full px-3 py-2 text-[13px] border border-[#E8E8F0] rounded-lg focus:border-[#6C5CE7] focus:ring-1 focus:ring-[#6C5CE7] outline-none resize-none"
                rows={3}
                value={(formData[field.key] as string) ?? ''}
                onChange={(e) => handleChange(field.key, e.target.value)}
              />
            ) : (
              <input
                type={field.type || 'text'}
                className="w-full px-3 py-2 text-[13px] border border-[#E8E8F0] rounded-lg focus:border-[#6C5CE7] focus:ring-1 focus:ring-[#6C5CE7] outline-none"
                value={(formData[field.key] as string) ?? ''}
                onChange={(e) => handleChange(field.key, e.target.value)}
              />
            )}
          </div>
        ))}
      </div>
      <div className="flex justify-end gap-2 px-4 py-3 border-t border-[#E8E8F0]">
        <button
          onClick={onClose}
          className="px-3 py-1.5 text-[13px] rounded-lg border border-[#E8E8F0] text-[#636E72] hover:border-[#6C5CE7] transition-colors"
        >
          取消
        </button>
        <button
          onClick={handleSave}
          className="px-3 py-1.5 text-[13px] rounded-lg bg-[#6C5CE7] text-white hover:bg-[#5A4BD1] transition-colors"
        >
          保存
        </button>
      </div>
    </div>
  );
}

function getSectionTitle(section: string): string {
  const map: Record<string, string> = {
    basicInfo: '基本信息',
    workExperiences: '工作经历',
    projects: '项目经历',
    educations: '教育背景',
    skills: '技能标签',
    certifications: '证书',
    customSections: '自定义区块',
  };
  return map[section] || section;
}

interface FieldDef {
  key: string;
  label: string;
  type?: string;
}

function getFieldsForSection(section: string): FieldDef[] {
  switch (section) {
    case 'basicInfo':
      return [
        { key: 'name', label: '姓名' },
        { key: 'title', label: '职位' },
        { key: 'phone', label: '电话' },
        { key: 'email', label: '邮箱', type: 'email' },
        { key: 'city', label: '城市' },
        { key: 'github', label: 'GitHub' },
        { key: 'blog', label: '博客' },
        { key: 'wechat', label: '微信' },
        { key: 'intention', label: '求职意向' },
        { key: 'summary', label: '个人简介', type: 'textarea' },
      ];
    case 'workExperiences':
      return [
        { key: 'company', label: '公司' },
        { key: 'position', label: '职位' },
        { key: 'startDate', label: '开始时间', type: 'month' },
        { key: 'endDate', label: '结束时间', type: 'month' },
        { key: 'description', label: '描述', type: 'textarea' },
      ];
    case 'projects':
      return [
        { key: 'name', label: '项目名' },
        { key: 'role', label: '角色' },
        { key: 'startDate', label: '开始时间', type: 'month' },
        { key: 'endDate', label: '结束时间', type: 'month' },
        { key: 'techStack', label: '技术栈' },
        { key: 'description', label: '描述', type: 'textarea' },
      ];
    case 'educations':
      return [
        { key: 'school', label: '学校' },
        { key: 'major', label: '专业' },
        { key: 'degree', label: '学历' },
        { key: 'startDate', label: '开始时间', type: 'month' },
        { key: 'endDate', label: '结束时间', type: 'month' },
        { key: 'gpa', label: 'GPA' },
      ];
    case 'skills':
      return [{ key: 'level', label: '等级' }];
    case 'certifications':
      return [
        { key: 'name', label: '证书名' },
        { key: 'issuer', label: '颁发机构' },
        { key: 'date', label: '日期' },
      ];
    default:
      return [];
  }
}

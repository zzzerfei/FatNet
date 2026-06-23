import { useState } from 'react';
import { X, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

/* ── 表单共享样式常量 ── */
export const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl text-[14px] border border-[#E8E8F0] bg-white text-[#2D3436] outline-none transition-all duration-200 placeholder:text-[#B2BEC3] focus:border-[#6C5CE7] focus:ring-2 focus:ring-[rgba(108,92,231,0.15)]';
export const selectCls = inputCls + ' appearance-none';
export const labelCls = 'text-[12px] font-medium text-[#636E72] mb-1.5 block';

/** 可折叠的表单卡片分组 */
export function FormCard({
  title,
  defaultOpen = true,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div
      className="rounded-2xl overflow-hidden mb-4"
      style={{ background: '#fff', boxShadow: '0 2px 8px rgba(108,92,231,0.08)' }}
    >
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-6 py-4 text-left transition-colors hover:bg-[#FAFAFF]"
      >
        <span className="text-[15px] font-semibold text-[#2D3436]">{title}</span>
        <ChevronDown
          className={cn(
            'w-4 h-4 text-[#B2BEC3] transition-transform duration-200',
            open ? '' : '-rotate-90',
          )}
        />
      </button>
      {open && <div className="px-6 pb-5">{children}</div>}
    </div>
  );
}

/** 通用 Modal */
export function Modal({
  title,
  onClose,
  children,
  wide,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className="fixed inset-0 flex items-center justify-center z-50"
      style={{ background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)' }}
    >
      <div
        className={`bg-[#F8F9FE] rounded-2xl w-full ${wide ? 'max-w-4xl' : 'max-w-2xl'} max-h-[85vh] overflow-y-auto`}
        style={{ boxShadow: '0 8px 32px rgba(108,92,231,0.16)' }}
      >
        <div
          className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b border-[#E8E8F0]"
          style={{ background: 'rgba(248,249,254,0.95)', backdropFilter: 'blur(12px)' }}
        >
          <h3 className="text-[17px] font-bold text-[#2D3436]">{title}</h3>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors hover:bg-[rgba(108,92,231,0.08)]"
          >
            <X className="w-4 h-4 text-[#636E72]" />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

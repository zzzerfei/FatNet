import { useCallback } from 'react';
import { ColorPicker } from './ColorPicker';

interface StyleConfigPanelProps {
  value: Record<string, string>;
  onChange: (config: Record<string, string>) => void;
}

const labelCls = 'block text-[12px] font-semibold text-[#636E72] mb-1.5';
const selectCls =
  'w-full px-3 py-2 rounded-lg text-[13px] border-[1.5px] border-[#E8E8F0] bg-white text-[#2D3436] outline-none transition-all duration-200 focus:border-[#6C5CE7] focus:ring-2 focus:ring-[rgba(108,92,231,0.1)]';

export function StyleConfigPanel({ value, onChange }: StyleConfigPanelProps) {
  const update = useCallback(
    (key: string, val: string | null) => {
      const updated: Record<string, string> = {};
      for (const [k, v] of Object.entries(value)) {
        if (k !== key) updated[k] = v;
      }
      if (val != null) updated[key] = val;
      onChange(updated);
    },
    [value, onChange],
  );

  return (
    <div className="space-y-4">
      {/* 主题色 */}
      <div>
        <label className={labelCls}>主题色</label>
        <ColorPicker
          value={value.themeColor ?? null}
          onChange={(color) => update('themeColor', color)}
        />
      </div>

      {/* 条目标题对齐 */}
      <div>
        <label className={labelCls}>条目标题对齐</label>
        <select
          value={value.entryTitleAlign ?? 'left'}
          onChange={(e) => update('entryTitleAlign', e.target.value)}
          className={selectCls}
        >
          <option value="left">左对齐</option>
          <option value="center">居中</option>
          <option value="right">右对齐</option>
        </select>
      </div>

      {/* 提示 */}
      <div className="p-3 rounded-xl bg-[#F8F9FE] border border-[#E8E8F0]">
        <p className="text-[11px] text-[#B2BEC3] leading-relaxed">
          页面边距、字号、自动一页等控制可在预览区上方工具栏中调整
        </p>
      </div>
    </div>
  );
}

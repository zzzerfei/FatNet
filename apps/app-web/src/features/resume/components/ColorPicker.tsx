import { Check } from 'lucide-react';

const PRESET_COLORS = [
  '#2D3436', // 深灰（默认）
  '#6C5CE7', // 紫色
  '#0984E3', // 蓝色
  '#00B894', // 绿色
  '#E17055', // 橙色
  '#D63031', // 红色
  '#FDCB6E', // 黄色
  '#E84393', // 粉色
  '#00CEC9', // 青色
  '#636E72', // 中灰
];

interface ColorPickerProps {
  value: string | null;
  onChange: (color: string | null) => void;
}

export function ColorPicker({ value, onChange }: ColorPickerProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {PRESET_COLORS.map((color) => (
        <button
          key={color}
          onClick={() => onChange(value === color ? null : color)}
          className="w-7 h-7 rounded-full border-2 flex items-center justify-center transition-transform hover:scale-110"
          style={{
            backgroundColor: color,
            borderColor: value === color ? '#2D3436' : 'transparent',
          }}
        >
          {value === color && <Check className="w-3.5 h-3.5 text-white" />}
        </button>
      ))}
      {/* 自定义颜色 */}
      <div className="relative">
        <input
          type="color"
          value={value || '#2D3436'}
          onChange={(e) => onChange(e.target.value)}
          className="w-7 h-7 rounded-full cursor-pointer border-2 border-transparent opacity-0 absolute inset-0"
        />
        <div
          className="w-7 h-7 rounded-full border-2 border-dashed border-[#B2BEC3] flex items-center justify-center text-[10px] text-[#B2BEC3]"
        >
          +
        </div>
      </div>
    </div>
  );
}

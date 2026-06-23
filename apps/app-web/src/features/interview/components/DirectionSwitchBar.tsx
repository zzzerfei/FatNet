import { cn } from '@/lib/utils';
import { ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface DirectionSwitchBarProps {
  directions: { code: string; name: string; icon: string | null; isPrimary: boolean }[];
  currentCode: string | null;
  onSwitch: (code: string) => void;
}

export function DirectionSwitchBar({ directions, currentCode, onSwitch }: DirectionSwitchBarProps) {
  const navigate = useNavigate();

  if (directions.length === 0) {
    return (
      <div className="flex items-center gap-2 mb-6">
        <button
          onClick={() => navigate('/interview/directions')}
          className="flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-medium border-[1.5px] border-dashed border-[#A29BFE] text-[#6C5CE7] hover:bg-[rgba(108,92,231,0.06)] transition-colors"
        >
          选择方向
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 mb-6 flex-wrap">
      {directions.map((d) => (
        <button
          key={d.code}
          onClick={() => onSwitch(d.code)}
          className={cn(
            'flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-medium border-[1.5px] transition-all duration-200',
            currentCode === d.code
              ? 'border-[#6C5CE7] bg-[rgba(108,92,231,0.08)] text-[#6C5CE7]'
              : 'border-[#E8E8F0] text-[#636E72] hover:border-[#A29BFE] hover:text-[#6C5CE7]',
          )}
        >
          {d.icon && <span className="text-[14px]">{d.icon}</span>}
          {d.name}
        </button>
      ))}
      <button
        onClick={() => navigate('/interview/directions')}
        className="flex items-center gap-1 px-3 py-2 rounded-full text-[12px] text-[#B2BEC3] hover:text-[#6C5CE7] transition-colors"
      >
        更多
        <ChevronRight className="w-3 h-3" />
      </button>
    </div>
  );
}

import { useMemo } from 'react';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
} from 'recharts';
import { cn } from '@/lib/utils';

interface DimensionRadarProps {
  dimensions: { name: string; avgScore: number; grade: string }[];
}

const gradeStyles: Record<string, string> = {
  S: 'bg-[#FDE68A] text-[#92400E]',
  A: 'bg-[#D1FAE5] text-[#065F46]',
  B: 'bg-[#DBEAFE] text-[#1E40AF]',
  C: 'bg-[#FEF3C7] color-[#92400E]',
  D: 'bg-[#FEE2E2] text-[#991B1B]',
};

export function DimensionRadar({ dimensions }: DimensionRadarProps) {
  const radarData = useMemo(
    () => dimensions.map((d) => ({ subject: d.name, A: d.avgScore })),
    [dimensions],
  );

  if (dimensions.length < 3) {
    return (
      <div className="bg-white rounded-2xl p-6" style={{ boxShadow: '0 2px 8px rgba(108, 92, 231, 0.08)' }}>
        <h4 className="text-[15px] font-semibold text-[#2D3436] mb-4 flex items-center gap-1.5">
          能力图谱
        </h4>
        <div className="py-12 flex items-center justify-center">
          <div className="text-center">
            <div className="text-[13px] text-[#B2BEC3]">完成面试后查看能力图谱</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-6" style={{ boxShadow: '0 2px 8px rgba(108, 92, 231, 0.08)' }}>
      <h4 className="text-[15px] font-semibold text-[#2D3436] mb-4 flex items-center gap-1.5">
        能力图谱
      </h4>

      <div className="w-[260px] h-[260px] mx-auto">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={radarData}>
            <PolarGrid stroke="#E8ECF4" />
            <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: '#636E72' }} />
            <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
            <Radar
              name="能力"
              dataKey="A"
              stroke="#6C5CE7"
              fill="#6C5CE7"
              fillOpacity={0.15}
              strokeWidth={2.5}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      {/* Dimension labels with scores and grades */}
      <div className="mt-4 grid grid-cols-3 gap-2">
        {dimensions.map((d) => (
          <div key={d.name} className="flex items-center gap-1.5 text-[12px]">
            <span className="w-2 h-2 rounded-full bg-[#6C5CE7] shrink-0" />
            <span className="text-[#636E72] truncate">{d.name}</span>
            <span className="font-semibold text-[#2D3436]">{d.avgScore}</span>
            <span className={cn('text-[11px] font-bold px-1.5 py-0.5 rounded', gradeStyles[d.grade] || 'bg-[#F0F0F8] text-[#636E72]')}>
              {d.grade}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

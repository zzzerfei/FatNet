interface SkillProgressBarProps {
  totalPoints: number;
  practicedPoints: number;
  masteredPoints: number;
  masteryRate: number;
}

export function SkillProgressBar({ totalPoints, masteredPoints, masteryRate }: SkillProgressBarProps) {
  return (
    <div className="bg-white rounded-2xl p-5" style={{ boxShadow: '0 2px 8px rgba(108, 92, 231, 0.08)' }}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-[13px] font-medium text-[#2D3436]">知识点通关</span>
        <span className="text-[12px] text-[#636E72]">
          已掌握 <strong className="text-[#6C5CE7]">{masteredPoints}</strong>/{totalPoints} 知识点
        </span>
      </div>
      <div className="h-2 bg-[#EDF0F7] rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${masteryRate}%`,
            background: 'linear-gradient(90deg, #A29BFE, #6C5CE7)',
          }}
        />
      </div>
      <div className="mt-1.5 text-[11px] text-[#B2BEC3] text-right">{masteryRate}%</div>
    </div>
  );
}

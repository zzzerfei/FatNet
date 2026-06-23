import { Play, BarChart3 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface AICoachCardProps {
  tip: string;
}

export function AICoachCard({ tip }: AICoachCardProps) {
  const navigate = useNavigate();

  return (
    <div
      className="rounded-2xl p-7 text-white mb-6 relative overflow-hidden"
      style={{
        background: 'linear-gradient(135deg, #6C5CE7 0%, #A29BFE 50%, #74B9FF 100%)',
        boxShadow: '0 8px 32px rgba(108,92,231,0.25)',
      }}
    >
      {/* Decorative circles */}
      <div
        className="absolute -top-24 -right-16 w-80 h-80 rounded-full opacity-[0.12]"
        style={{ background: 'radial-gradient(circle, white 0%, transparent 70%)' }}
      />
      <div
        className="absolute -bottom-20 -left-10 w-60 h-60 rounded-full opacity-[0.08]"
        style={{ background: 'radial-gradient(circle, white 0%, transparent 70%)' }}
      />

      <div className="relative z-10">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-11 h-11 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-xl">
            🤖
          </div>
          <div>
            <div className="text-[15px] font-semibold">AI教练 · 小面</div>
            <div className="text-[11px] opacity-75">根据你的训练数据实时分析</div>
          </div>
        </div>

        <p className="text-[14px] leading-relaxed opacity-95 mb-6 max-w-[640px]">
          {tip}
        </p>

        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/interview/setup')}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-[13px] font-semibold bg-white text-[#6C5CE7] shadow-sm hover:shadow-md transition-all"
          >
            <Play className="w-4 h-4" />
            开始练习
          </button>
          <button
            onClick={() => navigate('/interview/skill-tree')}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-[13px] font-semibold border border-white/30 hover:bg-white/15 transition-all"
          >
            <BarChart3 className="w-4 h-4" />
            查看详细分析
          </button>
        </div>
      </div>
    </div>
  );
}

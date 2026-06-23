import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export function EmptyStateGuide() {
  const navigate = useNavigate();

  const steps = [
    { num: 1, title: '选择方向', desc: '选择你的面试方向' },
    { num: 2, title: '上传简历', desc: '关联简历获得精准面试' },
    { num: 3, title: '开始面试', desc: 'AI 实时模拟面试' },
  ];

  return (
    <div className="flex flex-col items-center justify-center py-16">
      <div className="w-16 h-16 rounded-2xl bg-[rgba(108,92,231,0.08)] flex items-center justify-center mb-6 text-3xl">
        🎯
      </div>
      <h2 className="text-[20px] font-bold text-[#2D3436] mb-2">开始你的面试训练</h2>
      <p className="text-[14px] text-[#B2BEC3] mb-8">三步开启 AI 模拟面试之旅</p>

      <div className="flex items-center gap-4 mb-8">
        {steps.map((step, idx) => (
          <div key={step.num} className="flex items-center gap-4">
            <div className="flex flex-col items-center">
              <div className="w-10 h-10 rounded-full bg-[rgba(108,92,231,0.1)] flex items-center justify-center text-[14px] font-bold text-[#6C5CE7] mb-1.5">
                {step.num}
              </div>
              <span className="text-[13px] font-semibold text-[#2D3436]">{step.title}</span>
              <span className="text-[11px] text-[#B2BEC3]">{step.desc}</span>
            </div>
            {idx < steps.length - 1 && (
              <ArrowRight className="w-4 h-4 text-[#E8ECF4]" />
            )}
          </div>
        ))}
      </div>

      <button
        onClick={() => navigate('/interview/setup')}
        className="inline-flex items-center gap-2 px-8 py-3 rounded-xl text-[15px] font-semibold text-white transition-all hover:opacity-90"
        style={{
          background: 'linear-gradient(135deg, #6C5CE7, #A29BFE)',
          boxShadow: '0 2px 12px rgba(108,92,231,0.3)',
        }}
      >
        开始第一次模拟面试
      </button>
    </div>
  );
}

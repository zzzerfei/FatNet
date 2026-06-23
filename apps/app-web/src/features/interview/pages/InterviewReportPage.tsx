import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Share2,
  RotateCcw,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Target,
  GripVertical,
} from 'lucide-react';
import { useSession } from '../hooks/useInterview';
import { cn } from '@/lib/utils';

// ── SVG Score Ring ──
function ScoreRing({ score, level }: { score: number; level: string }) {
  const [animatedScore, setAnimatedScore] = useState(0);
  const [animatedOffset, setAnimatedOffset] = useState(408);
  const radius = 65;
  const circumference = 2 * Math.PI * radius;

  useEffect(() => {
    const timer1 = setTimeout(() => {
      const offset = circumference - (score / 100) * circumference;
      setAnimatedOffset(offset);
    }, 300);

    let current = 0;
    const step = score / 40;
    const timer2 = setInterval(() => {
      current += step;
      if (current >= score) {
        current = score;
        clearInterval(timer2);
      }
      setAnimatedScore(Math.round(current));
    }, 25);

    return () => {
      clearTimeout(timer1);
      clearInterval(timer2);
    };
  }, [score, circumference]);

  const levelLabels: Record<string, string> = {
    L1: '入门',
    L2: '初级',
    L3: '熟练',
    L4: '高级',
  };

  return (
    <div className="relative w-40 h-40 mx-auto my-5">
      <svg className="w-full h-full" viewBox="0 0 160 160" style={{ transform: 'rotate(-90deg)' }}>
        <defs>
          <linearGradient id="scoreGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6C5CE7" />
            <stop offset="100%" stopColor="#A29BFE" />
          </linearGradient>
        </defs>
        <circle cx="80" cy="80" r={radius} fill="none" stroke="#F0F0F8" strokeWidth="10" />
        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke="url(#scoreGrad)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={animatedOffset}
          style={{ transition: 'stroke-dashoffset 1.2s ease' }}
        />
      </svg>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
        <div className="text-[48px] font-extrabold leading-none interview-gradient-text">
          {animatedScore}
        </div>
        <div className="text-[13px] text-[#B2BEC3] mt-1">综合评分</div>
      </div>
      <div
        className="inline-block px-3 py-0.5 rounded-full text-[13px] font-semibold mt-1"
        style={{ background: 'rgba(0, 184, 148, 0.12)', color: '#00B894' }}
      >
        {level} {levelLabels[level] || ''}
      </div>
    </div>
  );
}

// ── Dimension Card ──
function DimensionCard({ name, score }: { name: string; score: number }) {
  const [animatedScore, setAnimatedScore] = useState(0);
  const [barWidth, setBarWidth] = useState(0);

  useEffect(() => {
    let current = 0;
    const step = score / 30;
    const timer = setInterval(() => {
      current += step;
      if (current >= score) {
        current = score;
        clearInterval(timer);
      }
      setAnimatedScore(Math.round(current));
    }, 30);
    return () => clearInterval(timer);
  }, [score]);

  useEffect(() => {
    const timer = setTimeout(() => setBarWidth(score), 400);
    return () => clearTimeout(timer);
  }, [score]);

  return (
    <div className="rounded-xl py-4 px-3 text-center" style={{ background: '#F8F8FE' }}>
      <div className="text-[13px] text-[#636E72] mb-2">{name}</div>
      <div className="text-2xl font-bold text-[#6C5CE7]">{animatedScore}</div>
      <div className="w-[60px] h-1 bg-[#E8E8F0] rounded-full mx-auto mt-2 overflow-hidden">
        <div
          className="h-full rounded-full interview-gradient transition-all duration-800 ease-out"
          style={{ width: `${barWidth}%` }}
        />
      </div>
    </div>
  );
}

// ── Priority Badge ──
function PriorityBadge({ priority }: { priority: 'high' | 'medium' | 'low' }) {
  const styles = {
    high: { bg: 'rgba(255, 118, 117, 0.12)', color: '#FF7675' },
    medium: { bg: 'rgba(253, 203, 110, 0.2)', color: '#E17055' },
    low: { bg: 'rgba(0, 184, 148, 0.12)', color: '#00B894' },
  };
  const labels = { high: '高', medium: '中', low: '低' };
  const s = styles[priority];
  return (
    <div
      className="w-6 h-6 rounded-lg flex items-center justify-center text-[12px] font-bold shrink-0"
      style={{ background: s.bg, color: s.color }}
    >
      {labels[priority]}
    </div>
  );
}

export function InterviewReportPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { data: session, isLoading } = useSession(sessionId || null);
  const [expandedRounds, setExpandedRounds] = useState<Set<number>>(new Set());

  const toggleRound = (idx: number) => {
    setExpandedRounds((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const toggleAll = () => {
    if (!session?.report) return;
    const allExpanded = expandedRounds.size === session.messages?.length;
    if (allExpanded) {
      setExpandedRounds(new Set());
    } else {
      setExpandedRounds(new Set(session.messages?.map((_, i) => i) || []));
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#6C5CE7]" />
      </div>
    );
  }

  const report = session?.report;

  if (!report) {
    return (
      <div className="interview-page-enter max-w-[880px] mx-auto px-6 py-8 text-center">
        <h2 className="text-xl font-semibold mb-4">报告生成中...</h2>
        <p className="text-[#636E72]">请稍后刷新页面查看</p>
        <button
          onClick={() => navigate('/interview')}
          className="mt-4 px-4 py-2 rounded-xl text-white interview-gradient-cta"
        >
          返回 Dashboard
        </button>
      </div>
    );
  }

  // Parse suggestions into structured improvement plans
  const improvementPlans = report.suggestions.map((s, idx) => {
    const priority = idx < 2 ? 'high' : idx < 4 ? 'medium' : 'low';
    return { topic: s, priority };
  });

  // Split dimensions into highlights and weaknesses
  const sortedDims = [...report.dimensions].sort((a, b) => b.score - a.score);
  const highlights = sortedDims.slice(0, Math.ceil(sortedDims.length / 2));
  const weaknesses = sortedDims.slice(Math.ceil(sortedDims.length / 2));

  // Group messages by round
  const messagesByRound: { round: number; messages: typeof session.messages }[] = [];
  if (session?.messages) {
    const roundMap = new Map<number, typeof session.messages>();
    session.messages.forEach((msg) => {
      if (!roundMap.has(msg.round)) roundMap.set(msg.round, []);
      roundMap.get(msg.round)!.push(msg);
    });
    roundMap.forEach((msgs, round) => {
      messagesByRound.push({ round, messages: msgs });
    });
  }

  return (
    <div className="interview-page-enter min-h-full">
      <div className="max-w-[880px] mx-auto px-6 py-7 pb-20">
        {/* ── 5.1 顶部操作栏 ── */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => navigate('/interview')}
            className="text-[14px] flex items-center gap-1.5 text-[#636E72] hover:text-[#6C5CE7] transition-colors duration-200"
          >
            <ArrowLeft className="w-4 h-4" />
            返回
          </button>
          <span className="text-[18px] font-bold">面试报告</span>
          <div className="flex gap-2.5">
            <button className="flex items-center gap-1 px-4 py-1.5 rounded-xl text-[13px] font-medium border-[1.5px] border-[#E8E8F0] bg-white text-[#636E72] hover:border-[#6C5CE7] hover:text-[#6C5CE7] transition-all duration-200">
              <Share2 className="w-3.5 h-3.5" />
              分享
            </button>
            <button
              onClick={() => navigate('/interview/setup')}
              className="flex items-center gap-1 px-4 py-1.5 rounded-xl text-[13px] font-medium text-white interview-gradient-cta"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              再练一次
            </button>
          </div>
        </div>

        {/* ── 5.2 评分概览 + 5.3 维度评分 ── */}
        <div
          className="rounded-3xl px-8 pt-9 pb-7 text-center mb-6 relative overflow-hidden"
          style={{ background: '#fff', boxShadow: '0 4px 16px rgba(108, 92, 231, 0.12)' }}
        >
          {/* Top gradient bar */}
          <div
            className="absolute top-0 left-0 right-0 h-1"
            style={{ background: 'linear-gradient(135deg, #6C5CE7, #A29BFE)' }}
          />
          <div className="text-[15px] text-[#636E72] mb-2">{session?.directionCode || '面试'}</div>

          {/* Score Ring */}
          <ScoreRing score={report.totalScore} level={report.level} />

          {/* Dimension Grid */}
          <div className="grid grid-cols-4 gap-3 mt-6">
            {report.dimensions.map((dim) => (
              <DimensionCard key={dim.name} name={dim.name} score={dim.score} />
            ))}
          </div>
        </div>

        {/* ── 5.4 亮点 & 待提升 ── */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          {/* Highlights */}
          <div
            className="rounded-2xl px-6 py-5"
            style={{ background: '#fff', boxShadow: '0 2px 8px rgba(108, 92, 231, 0.08)' }}
          >
            <div className="text-[15px] font-bold mb-3 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#00B894]" />
              亮点
            </div>
            {highlights.map((dim) => (
              <div
                key={dim.name}
                className="flex items-start gap-2 mb-2.5 last:mb-0 text-[14px] leading-relaxed"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#00B894] shrink-0 mt-0.5" />
                <span>
                  {dim.name}：{dim.comment}
                </span>
              </div>
            ))}
          </div>
          {/* Weaknesses */}
          <div
            className="rounded-2xl px-6 py-5"
            style={{ background: '#fff', boxShadow: '0 2px 8px rgba(108, 92, 231, 0.08)' }}
          >
            <div className="text-[15px] font-bold mb-3 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-[#FDCB6E]" />
              待提升
            </div>
            {weaknesses.map((dim) => (
              <div
                key={dim.name}
                className="flex items-start gap-2 mb-2.5 last:mb-0 text-[14px] leading-relaxed"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-[#FDCB6E] shrink-0 mt-0.5" />
                <span>
                  {dim.name}：{dim.comment}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* ── 5.5 逐题复盘 ── */}
        {messagesByRound.length > 0 && (
          <div
            className="rounded-2xl mb-6 overflow-hidden"
            style={{ background: '#fff', boxShadow: '0 2px 8px rgba(108, 92, 231, 0.08)' }}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8E8F0]">
              <span className="text-[15px] font-bold flex items-center gap-1.5">
                <Target className="w-4 h-4 text-[#6C5CE7]" />
                逐题复盘
              </span>
              <button
                onClick={toggleAll}
                className="text-[13px] text-[#6C5CE7] font-medium bg-transparent border-none cursor-pointer"
              >
                {expandedRounds.size === messagesByRound.length ? '全部收起' : '全部展开'} ▼
              </button>
            </div>

            {messagesByRound.map(({ round, messages }, idx) => {
              const isExpanded = expandedRounds.has(idx);
              const aiMsg = messages.find((m) => m.role === 'AI');
              const userMsg = messages.find((m) => m.role === 'USER');
              // Estimate round score from dimensions
              const roundScore = report.dimensions[0]
                ? Math.round(
                    report.dimensions.reduce((sum, d) => sum + d.score, 0) /
                      report.dimensions.length,
                  )
                : 0;

              return (
                <div key={round} className="border-b border-[#E8E8F0] last:border-b-0">
                  <div
                    onClick={() => toggleRound(idx)}
                    className="flex items-center px-6 py-3.5 cursor-pointer hover:bg-[#FAFAFF] transition-colors duration-150 gap-3"
                  >
                    <span className="text-[12px] text-[#B2BEC3] font-semibold w-14">
                      Round {round}
                    </span>
                    <span className="flex-1 text-[14px] font-medium truncate">
                      {aiMsg?.topic || aiMsg?.content?.slice(0, 30) + '...' || `第 ${round} 轮`}
                    </span>
                    <span className="text-[15px] font-bold text-[#6C5CE7] w-9 text-right">
                      {roundScore}
                    </span>
                    <div className="w-20 h-1.5 bg-[#F0F0F8] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full interview-gradient transition-all duration-600"
                        style={{ width: `${roundScore}%` }}
                      />
                    </div>
                    <ChevronRight
                      className={cn(
                        'w-3 h-3 text-[#B2BEC3] transition-transform duration-300',
                        isExpanded && 'rotate-90',
                      )}
                    />
                  </div>

                  {isExpanded && (
                    <div className="px-6 py-4 bg-[#FAFAFF]">
                      {aiMsg && (
                        <div className="mb-3">
                          <div className="text-[12px] text-[#B2BEC3] font-semibold mb-1">
                            面试官提问
                          </div>
                          <div className="text-[13px] leading-relaxed text-[#6C5CE7]">
                            {aiMsg.content}
                          </div>
                        </div>
                      )}
                      {userMsg && (
                        <div className="mb-3">
                          <div className="text-[12px] text-[#B2BEC3] font-semibold mb-1">
                            你的回答
                          </div>
                          <div className="text-[13px] leading-relaxed text-[#636E72]">
                            {userMsg.content}
                          </div>
                        </div>
                      )}
                      {report.dimensions[idx] && (
                        <div>
                          <div className="text-[12px] text-[#B2BEC3] font-semibold mb-1">评价</div>
                          <div className="text-[13px] leading-relaxed text-[#636E72]">
                            {report.dimensions[idx].comment}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ── 5.6 改进计划 ── */}
        {improvementPlans.length > 0 && (
          <div
            className="rounded-2xl px-6 py-6"
            style={{ background: '#fff', boxShadow: '0 2px 8px rgba(108, 92, 231, 0.08)' }}
          >
            <div className="text-[15px] font-bold mb-4 flex items-center gap-1.5">
              <Target className="w-4 h-4 text-[#6C5CE7]" />
              改进计划
            </div>
            {improvementPlans.map((plan, idx) => (
              <div
                key={idx}
                className="flex items-start gap-3 py-3 border-b border-[#E8E8F0] last:border-b-0"
              >
                <GripVertical className="w-3.5 h-3.5 text-[#B2BEC3] cursor-grab mt-1 shrink-0" />
                <PriorityBadge priority={plan.priority as 'high' | 'medium' | 'low'} />
                <div className="flex-1">
                  <div className="text-[14px] font-semibold mb-1">{plan.topic}</div>
                  <div className="text-[12px] text-[#6C5CE7] font-medium mt-1">→ 建议专项练习</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

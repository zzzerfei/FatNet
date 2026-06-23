import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Target,
  Flame,
  Play,
  FileText,
  ChevronRight,
  Monitor,
  Bot,
  Server,
  Database,
  Code2,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '@fatnet/auth';
import { useDashboardFull } from '../hooks/useInterview';
import { DirectionSwitchBar } from '../components/DirectionSwitchBar';
import { AICoachCard } from '../components/AICoachCard';
import { CalendarHeatmap } from '../components/CalendarHeatmap';
import { DimensionRadar } from '../components/DimensionRadar';
import { SkillProgressBar } from '../components/SkillProgressBar';
import { EmptyStateGuide } from '../components/EmptyStateGuide';
import { GoalProgressCard } from '../components/GoalProgressCard';
import { cn } from '@/lib/utils';

const directionIcons: Record<string, React.ReactNode> = {
  frontend: <Monitor className="w-5 h-5" />,
  'ai-agent': <Bot className="w-5 h-5" />,
  backend: <Server className="w-5 h-5" />,
  database: <Database className="w-5 h-5" />,
  default: <Code2 className="w-5 h-5" />,
};

function getDirectionIcon(code: string) {
  const lower = code.toLowerCase();
  if (lower.includes('front') || lower.includes('前端')) return directionIcons.frontend;
  if (lower.includes('ai') || lower.includes('agent')) return directionIcons['ai-agent'];
  if (lower.includes('back') || lower.includes('后端')) return directionIcons.backend;
  if (lower.includes('data') || lower.includes('数据库')) return directionIcons.database;
  return directionIcons.default;
}

function getGradeStyle(grade: string | null) {
  switch (grade) {
    case 'S':
      return 'bg-[#FDE68A] text-[#92400E]';
    case 'A':
      return 'bg-[#D1FAE5] text-[#065F46]';
    case 'B':
      return 'bg-[#DBEAFE] text-[#1E40AF]';
    case 'C':
      return 'bg-[#FEF3C7] text-[#92400E]';
    case 'D':
      return 'bg-[#FEE2E2] text-[#991B1B]';
    default:
      return 'bg-[#F0F0F8] text-[#636E72]';
  }
}

function getModeStyle(modeName: string) {
  if (modeName.includes('模拟')) return 'bg-[#EDE9FE] text-[#6C5CE7]';
  if (modeName.includes('快问')) return 'bg-[#DBEAFE] text-[#3B82F6]';
  if (modeName.includes('专项')) return 'bg-[#D1FAE5] text-[#059669]';
  return 'bg-[#F0F0F8] text-[#636E72]';
}

// ── Main Dashboard Page ──

export function InterviewDashboardPage() {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [currentDirection, setCurrentDirection] = useState<string | undefined>(undefined);
  const { data: full, isLoading } = useDashboardFull(currentDirection);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#6C5CE7]" />
      </div>
    );
  }

  const stats = full?.stats ?? { practiceCount: 0, avgScore: 0, maxScore: 0, streakDays: 0 };
  const recentSessions = full?.recentSessions ?? [];
  const radarData = full?.radarData ?? { dimensions: [] };
  const progress = full?.progress ?? {
    totalPoints: 0,
    practicedPoints: 0,
    masteredPoints: 0,
    masteryRate: 0,
  };
  const calendarData = full?.calendarData ?? [];
  const aiCoachTip = full?.aiCoachTip ?? '开始你的第一次面试练习吧！';
  const hasResume = full?.hasResume ?? false;
  const directions = full?.directions ?? [];
  const currentDirectionCode = full?.currentDirectionCode ?? null;

  // Empty state: no practice records
  if (stats.practiceCount === 0 && directions.length > 0) {
    return (
      <div className="max-w-[1120px] mx-auto px-6 pb-16 min-h-full pt-7">
        <DirectionSwitchBar
          directions={directions}
          currentCode={currentDirectionCode}
          onSwitch={setCurrentDirection}
        />
        <EmptyStateGuide />
      </div>
    );
  }

  // Completely empty: no directions
  // if (directions.length === 0) {
  //   return (
  //     <div className="max-w-[1120px] mx-auto px-6 pb-16 min-h-full pt-7">
  //       <EmptyStateGuide />
  //     </div>
  //   );
  // }

  return (
    <div className="max-w-[1120px] mx-auto px-6 pb-16 min-h-full pt-7">
      {/* ===== Direction Switch Bar ===== */}
      <DirectionSwitchBar
        directions={directions}
        currentCode={currentDirectionCode}
        onSwitch={setCurrentDirection}
      />

      {/* ===== Stats Bar (5 columns) ===== */}
      <div className="grid grid-cols-5 gap-4 mb-6">
        <div
          className="bg-white rounded-2xl p-5 text-center border border-[#E8ECF4] hover:-translate-y-0.5 transition-all"
          style={{ boxShadow: '0 2px 8px rgba(108,92,231,0.06)' }}
        >
          <div className="text-[28px] font-bold text-[#6C5CE7] leading-tight">
            {stats.practiceCount}
            <span className="text-[14px] font-medium text-[#636E72] ml-0.5">次</span>
          </div>
          <div className="text-[13px] text-[#636E72] mt-1">练习次数</div>
        </div>
        <div
          className="bg-white rounded-2xl p-5 text-center border border-[#E8ECF4] hover:-translate-y-0.5 transition-all"
          style={{ boxShadow: '0 2px 8px rgba(108,92,231,0.06)' }}
        >
          <div className="text-[28px] font-bold text-[#6C5CE7] leading-tight">
            {stats.avgScore}
            <span className="text-[14px] font-medium text-[#636E72] ml-0.5">分</span>
          </div>
          <div className="text-[13px] text-[#636E72] mt-1">平均分</div>
        </div>
        <div
          className="bg-white rounded-2xl p-5 text-center border border-[#E8ECF4] hover:-translate-y-0.5 transition-all"
          style={{ boxShadow: '0 2px 8px rgba(108,92,231,0.06)' }}
        >
          <div className="text-[28px] font-bold text-[#6C5CE7] leading-tight">
            {stats.maxScore}
            <span className="text-[14px] font-medium text-[#636E72] ml-0.5">分</span>
          </div>
          <div className="text-[13px] text-[#636E72] mt-1">最高分</div>
        </div>
        <div
          className="bg-white rounded-2xl p-5 text-center border border-[#E8ECF4] hover:-translate-y-0.5 transition-all"
          style={{ boxShadow: '0 2px 8px rgba(108,92,231,0.06)' }}
        >
          <div className="text-[28px] font-bold text-[#6C5CE7] leading-tight flex items-center justify-center gap-1.5">
            <Flame className="w-6 h-6" />
            {stats.streakDays}
            <span className="text-[14px] font-medium text-[#636E72] ml-0.5">天</span>
          </div>
          <div className="text-[13px] text-[#636E72] mt-1">连续打卡</div>
        </div>
        <div
          className="bg-white rounded-2xl p-5 text-center border border-[#E8ECF4] hover:-translate-y-0.5 transition-all"
          style={{ boxShadow: '0 2px 8px rgba(108,92,231,0.06)' }}
        >
          <div className="text-[28px] font-bold text-[#6C5CE7] leading-tight">
            {stats.maxScore >= 85
              ? '💎 钻石'
              : stats.maxScore >= 70
                ? '🛡️ 白银'
                : stats.maxScore >= 60
                  ? '🥉 青铜'
                  : '🌱 新手'}
          </div>
          <div className="text-[13px] text-[#636E72] mt-1">当前等级</div>
        </div>
      </div>

      {/* ===== AI Coach Card ===== */}
      <AICoachCard tip={aiCoachTip} />

      {/* ===== Dual Column: Calendar + Radar ===== */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <CalendarHeatmap data={calendarData} />
        <DimensionRadar dimensions={radarData.dimensions} />
      </div>

      {/* ===== Skill Progress ===== */}
      <div className="mb-6">
        <SkillProgressBar
          totalPoints={progress.totalPoints}
          practicedPoints={progress.practicedPoints}
          masteredPoints={progress.masteredPoints}
          masteryRate={progress.masteryRate}
        />
      </div>

      {/* ===== Resume Banner (if no resume) ===== */}
      {!hasResume && (
        <div className="bg-[rgba(108,92,231,0.06)] border border-[rgba(108,92,231,0.15)] rounded-2xl p-5 mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FileText className="w-5 h-5 text-[#6C5CE7]" />
            <div>
              <div className="text-[14px] font-semibold text-[#2D3436]">
                关联简历获得更精准的面试体验
              </div>
              <div className="text-[12px] text-[#636E72]">
                上传简历后 AI 将基于简历内容定制面试问题
              </div>
            </div>
          </div>
          <button
            onClick={() => navigate('/resume')}
            className="px-4 py-2 rounded-xl text-[13px] font-medium border border-[#6C5CE7] text-[#6C5CE7] hover:bg-white transition-colors"
          >
            上传简历
          </button>
        </div>
      )}

      {/* ===== Quick Start ===== */}
      <div
        className="rounded-2xl p-8 text-center mb-6 relative overflow-hidden border-[1.5px] border-dashed border-[#A29BFE]"
        style={{ background: 'linear-gradient(135deg, #F8F9FE 0%, #EDE9FE 50%, #F0F7FF 100%)' }}
      >
        <div className="relative z-10">
          <h2 className="text-[20px] font-bold text-[#2D3436] mb-2">准备好了吗？</h2>
          <p className="text-[14px] text-[#636E72] mb-5">每一次练习，都让你离Offer更近一步</p>
          <div className="flex items-center justify-center gap-3 mb-4">
            <button
              onClick={() => navigate('/interview/setup')}
              className="inline-flex items-center gap-2 px-8 py-3 rounded-xl text-[15px] font-semibold text-white transition-all hover:opacity-90"
              style={{
                background: 'linear-gradient(135deg, #6C5CE7, #A29BFE)',
                boxShadow: '0 2px 12px rgba(108,92,231,0.3)',
              }}
            >
              <Target className="w-5 h-5" />
              开始模拟面试
            </button>
            <button
              onClick={() => navigate('/interview/setup?mode=quick')}
              className="inline-flex items-center gap-2 px-8 py-3 rounded-xl text-[15px] font-semibold border-[1.5px] border-[#6C5CE7] text-[#6C5CE7] hover:bg-[rgba(108,92,231,0.06)] transition-colors"
            >
              <TrendingUp className="w-5 h-5" />
              快问快答
            </button>
          </div>
          {recentSessions.length > 0 && (
            <div className="text-[12px] text-[#B2BEC3]">
              上次练习：{recentSessions[0].modeName} ·{' '}
              {formatRelativeTime(recentSessions[0].createdAt)} · 得分 {recentSessions[0].score}
            </div>
          )}
        </div>
      </div>

      {/* ===== Recent Records ===== */}
      {recentSessions.length > 0 && (
        <div
          className="bg-white rounded-2xl p-6 mb-6 border border-[#E8ECF4]"
          style={{ boxShadow: '0 2px 8px rgba(108,92,231,0.06)' }}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[16px] font-bold text-[#2D3436] flex items-center gap-2">
              📋 最近面试记录
            </h3>
            <button
              onClick={() => navigate('/interview/history')}
              className="text-[13px] text-[#6C5CE7] font-medium hover:underline"
            >
              查看全部历史 →
            </button>
          </div>

          <div className="flex flex-col gap-2.5">
            {recentSessions.map((session) => (
              <div
                key={session.id}
                className="flex items-center p-3.5 rounded-xl bg-[#F8F9FE] hover:bg-[#EDE9FE] transition-all cursor-pointer group"
                onClick={() => navigate(`/interview/session/${session.id}`)}
              >
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl mr-3.5 shrink-0 bg-[#EDE9FE]">
                  {getDirectionIcon(session.directionCode)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-semibold text-[#2D3436]">
                      {session.modeName}
                    </span>
                    <span
                      className={cn(
                        'text-[11px] px-2 py-0.5 rounded-md font-medium',
                        getModeStyle(session.modeName),
                      )}
                    >
                      {session.modeName.includes('模拟')
                        ? '模拟'
                        : session.modeName.includes('快问')
                          ? '快问'
                          : '专项'}
                    </span>
                  </div>
                  <div className="text-[12px] text-[#B2BEC3] mt-0.5">
                    {formatRelativeTime(session.createdAt)}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[18px] font-bold text-[#2D3436]">{session.score}</span>
                    {session.grade && (
                      <span
                        className={cn(
                          'text-[11px] font-bold px-2 py-0.5 rounded-md',
                          getGradeStyle(session.grade),
                        )}
                      >
                        {session.grade}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/interview/session/${session.id}`);
                    }}
                    className="text-[12px] text-[#6C5CE7] font-medium hover:underline mt-0.5 block"
                  >
                    查看报告 →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ===== Resume Quick Entry ===== */}
      <div
        className="bg-white rounded-2xl p-6 border border-[#E8ECF4] grid grid-cols-1 md:grid-cols-[1fr_auto] gap-6 items-center"
        style={{ boxShadow: '0 2px 8px rgba(108,92,231,0.06)' }}
      >
        <div>
          <h3 className="text-[16px] font-bold text-[#2D3436] mb-3 flex items-center gap-2">
            📄 简历快入口
          </h3>
          {hasResume ? (
            <p className="text-[13px] text-[#636E72]">简历已关联，面试时将基于简历内容定制问题</p>
          ) : (
            <p className="text-[13px] text-[#636E72]">关联简历后可获得更精准的面试体验</p>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <button
            onClick={() => navigate('/resume')}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-[13px] font-semibold text-white transition-all hover:opacity-90"
            style={{ background: 'linear-gradient(135deg, #6C5CE7, #A29BFE)' }}
          >
            <FileText className="w-4 h-4" />
            进入简历工坊
          </button>
          <button
            onClick={() => navigate('/interview/setup')}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-[13px] font-semibold border-[1.5px] border-[#6C5CE7] text-[#6C5CE7] hover:bg-[rgba(108,92,231,0.06)] transition-colors"
          >
            <Target className="w-4 h-4" />
            用此简历面试
          </button>
        </div>
      </div>
    </div>
  );
}

function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHour = Math.floor(diffMs / 3600000);
  const diffDay = Math.floor(diffMs / 86400000);

  if (diffMin < 1) return '刚刚';
  if (diffMin < 60) return `${diffMin}分钟前`;
  if (diffHour < 24) return `${diffHour}小时前`;
  if (diffDay < 7) return `${diffDay}天前`;
  return date.toLocaleDateString('zh-CN');
}

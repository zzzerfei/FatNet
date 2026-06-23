import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Monitor,
  Bot,
  Server,
  Database,
  Code2,
  FileText,
  Upload,
  Play,
  Plus,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useCreateSession, useStartSession } from '../hooks/useInterview';
import { getDirectionList, listClientModes } from '../api/interviewApi';
import { useResumes } from '../../resume/hooks/useResumes';
import { CreateDirectionModal } from '../components/CreateDirectionModal';
import { cn } from '@/lib/utils';
import type { Direction } from '../api/types';

const directionIcons: Record<string, React.ReactNode> = {
  frontend: <Monitor className="w-8 h-8" />,
  'ai-agent': <Bot className="w-8 h-8" />,
  backend: <Server className="w-8 h-8" />,
  database: <Database className="w-8 h-8" />,
  default: <Code2 className="w-8 h-8" />,
};

function getDirIcon(code: string) {
  const lower = code.toLowerCase();
  if (lower.includes('front') || lower.includes('前端')) return directionIcons.frontend;
  if (lower.includes('ai') || lower.includes('agent')) return directionIcons['ai-agent'];
  if (lower.includes('back') || lower.includes('后端')) return directionIcons.backend;
  if (lower.includes('data') || lower.includes('数据库')) return directionIcons.database;
  return directionIcons.default;
}

type StepKey = 1 | 2 | 3;

export function InterviewSetupPage() {
  const navigate = useNavigate();
  const { data: directions, isLoading: directionsLoading } = useQuery({
    queryKey: ['interview', 'directions', 'list'],
    queryFn: () => getDirectionList({ status: 'active' }),
  });
  const { resumes } = useResumes(1, 50);
  const createSession = useCreateSession();
  const startSession = useStartSession();

  const [selectedDirection, setSelectedDirection] = useState<string | null>(null);
  const [selectedResume, setSelectedResume] = useState<string | null>(null);
  const [selectedMode, setSelectedMode] = useState<string | null>(null);
  const [jdText, setJdText] = useState('');
  const [starting, setStarting] = useState(false);
  const [currentStep, setCurrentStep] = useState<StepKey>(1);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const { data: modes } = useQuery({
    queryKey: ['interview', 'modes', 'client', selectedDirection],
    queryFn: () => listClientModes(selectedDirection ?? undefined),
    enabled: !!selectedDirection,
  });

  // 按 industry 分组
  const groupedDirections = useMemo(() => {
    if (!directions) return [];
    const groups: Record<string, Direction[]> = {};
    for (const dir of directions) {
      const key = dir.industry || '其他';
      (groups[key] ??= []).push(dir);
    }
    return Object.entries(groups).map(([industry, dirs]) => ({ industry, dirs }));
  }, [directions]);

  const handleStart = async () => {
    if (!selectedDirection) return;
    setStarting(true);
    try {
      const session = await createSession.mutateAsync({
        directionCode: selectedDirection,
        resumeId: selectedResume || undefined,
        jdText: jdText || undefined,
        modeId: selectedMode || undefined,
      });
      const started = await startSession.mutateAsync(session.id);
      navigate(`/interview/room/${started.id}`);
    } catch (err) {
      console.error('Failed to start interview:', err);
    } finally {
      setStarting(false);
    }
  };

  if (directionsLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#6C5CE7]" />
      </div>
    );
  }

  const steps: { num: StepKey; label: string }[] = [
    { num: 1, label: '选择方向' },
    { num: 2, label: '准备内容' },
    { num: 3, label: '进入面试' },
  ];

  return (
    <div className="interview-page-enter min-h-full">
      <div className="max-w-[800px] mx-auto px-6 py-8 pb-20">
        {/* Back link */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={() => navigate('/interview')}
            className="text-[14px] text-[#636E72] flex items-center gap-1.5 hover:text-[#6C5CE7] transition-colors duration-200"
          >
            <ArrowLeft className="w-4 h-4" />
            返回
          </button>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center mb-9">
          {steps.map((step, idx) => (
            <div key={step.num} className="flex items-center">
              <div
                className={cn(
                  'flex items-center gap-2',
                  currentStep >= step.num
                    ? currentStep > step.num
                      ? 'text-[#00B894]'
                      : 'text-[#6C5CE7]'
                    : 'text-[#B2BEC3]',
                )}
              >
                <div
                  className={cn(
                    'w-7 h-7 rounded-full flex items-center justify-center text-[13px] font-semibold border-2 transition-all duration-300',
                    currentStep > step.num
                      ? 'bg-[#00B894] border-[#00B894] text-white'
                      : currentStep === step.num
                        ? 'bg-[#6C5CE7] border-[#6C5CE7] text-white'
                        : 'border-[#E8E8F0] text-[#B2BEC3]',
                  )}
                >
                  {currentStep > step.num ? <Check className="w-3.5 h-3.5" /> : step.num}
                </div>
                <span
                  className={cn(
                    'text-[13px] font-medium',
                    currentStep === step.num
                      ? 'text-[#6C5CE7] font-semibold'
                      : currentStep > step.num
                        ? 'text-[#00B894]'
                        : 'text-[#B2BEC3]',
                  )}
                >
                  {step.label}
                </span>
              </div>
              {idx < steps.length - 1 && (
                <div
                  className={cn(
                    'w-12 h-0.5 mx-2',
                    currentStep > step.num ? 'bg-[#00B894]' : 'bg-[#E8E8F0]',
                  )}
                />
              )}
            </div>
          ))}
        </div>

        {/* Section 1: Direction Selection */}
        <div className="mb-9">
          <h2 className="text-[18px] font-bold mb-4 flex items-center gap-2">
            选择面试方向
            <span className="text-[13px] text-[#B2BEC3] font-normal">（必选）</span>
            <button
              onClick={() => setShowCreateModal(true)}
              className="ml-auto text-[13px] text-[#6C5CE7] font-medium flex items-center gap-1 hover:underline"
            >
              <Plus className="w-4 h-4" />
              自建方向
            </button>
          </h2>
          <div className="space-y-6">
            {groupedDirections.map(({ industry, dirs }) => (
              <div key={industry} className="category-group">
                <div className="text-[14px] font-semibold text-[#636E72] mb-3 pl-1 flex items-center gap-2">
                  {industry}
                  <div className="flex-1 h-px bg-[#E8E8F0]" />
                </div>
                <div className="grid grid-cols-3 gap-3.5">
                  {dirs.map((dir) => {
                    const isSelected = selectedDirection === dir.code;
                    return (
                      <button
                        key={dir.id}
                        onClick={() => {
                          setSelectedDirection(dir.code);
                          if (currentStep < 2) setCurrentStep(2);
                        }}
                        className={cn(
                          'bg-white border-2 rounded-2xl py-5 px-4 text-center cursor-pointer transition-all duration-250 relative',
                          isSelected
                            ? 'border-transparent shadow-[0_6px_20px_rgba(108,92,231,0.2)] -translate-y-0.5'
                            : 'border-[#E8E8F0] hover:border-[#A29BFE] hover:shadow-[0_4px_16px_rgba(108,92,231,0.12)]',
                        )}
                        style={
                          isSelected
                            ? {
                                borderImage: 'linear-gradient(135deg, #6C5CE7, #A29BFE) 1',
                                borderImageSlice: 1,
                              }
                            : undefined
                        }
                      >
                        {isSelected && (
                          <div className="absolute top-2 right-2.5 w-5.5 h-5.5 rounded-full bg-[#6C5CE7] text-white text-[12px] flex items-center justify-center">
                            <Check className="w-3 h-3" />
                          </div>
                        )}
                        <div className="text-[#6C5CE7] mb-2 flex justify-center">
                          {dir.icon ? (
                            <span className="text-[32px]">{dir.icon}</span>
                          ) : (
                            getDirIcon(dir.code)
                          )}
                        </div>
                        <div className="text-[15px] font-semibold text-[#2D3436] mb-1">
                          {dir.name}
                        </div>
                        {dir.description && (
                          <div className="text-[12px] text-[#B2BEC3] line-clamp-2">
                            {dir.description}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 1.5: Mode Selection */}
        {modes && modes.length > 0 && (
          <div className="mb-9">
            <h2 className="text-[18px] font-bold mb-4 flex items-center gap-2">
              选择面试模式
              <span className="text-[13px] text-[#B2BEC3] font-normal">（可选）</span>
            </h2>
            <div className="grid grid-cols-3 gap-3.5">
              {modes.map((mode) => {
                const isSelected = selectedMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    onClick={() => {
                      setSelectedMode(isSelected ? null : mode.id);
                    }}
                    className={cn(
                      'bg-white border-2 rounded-2xl py-4 px-4 text-center cursor-pointer transition-all duration-250 relative',
                      isSelected
                        ? 'border-transparent shadow-[0_6px_20px_rgba(108,92,231,0.2)] -translate-y-0.5'
                        : 'border-[#E8E8F0] hover:border-[#A29BFE] hover:shadow-[0_4px_16px_rgba(108,92,231,0.12)]',
                    )}
                    style={
                      isSelected
                        ? {
                            borderImage: 'linear-gradient(135deg, #6C5CE7, #A29BFE) 1',
                            borderImageSlice: 1,
                          }
                        : undefined
                    }
                  >
                    {isSelected && (
                      <div className="absolute top-2 right-2.5 w-5.5 h-5.5 rounded-full bg-[#6C5CE7] text-white text-[12px] flex items-center justify-center">
                        <Check className="w-3 h-3" />
                      </div>
                    )}
                    <div className="text-[15px] font-semibold text-[#2D3436] mb-1">{mode.name}</div>
                    {mode.description && (
                      <div className="text-[12px] text-[#B2BEC3] line-clamp-2">
                        {mode.description}
                      </div>
                    )}
                    <div className="text-[11px] text-[#6C5CE7] mt-1.5">
                      {mode.durationMin}-{mode.durationMax} 分钟
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Section 2: Resume Selection */}
        <div className="mt-9">
          <h2 className="text-[18px] font-bold mb-4 flex items-center gap-2">
            关联简历
            <span className="text-[13px] text-[#B2BEC3] font-normal">（可选）</span>
          </h2>
          <div
            className="bg-white rounded-2xl p-2"
            style={{ boxShadow: '0 2px 8px rgba(108, 92, 231, 0.08)' }}
          >
            {/* No resume */}
            <div
              onClick={() => setSelectedResume(null)}
              className={cn(
                'flex items-center gap-3 px-4 py-3.5 rounded-xl cursor-pointer transition-all duration-200',
                selectedResume === null ? 'bg-[rgba(108,92,231,0.06)]' : 'hover:bg-[#F8F8FE]',
              )}
            >
              <div
                className={cn(
                  'w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all duration-200',
                  selectedResume === null ? 'border-[#6C5CE7] bg-[#6C5CE7]' : 'border-[#E8E8F0]',
                )}
              >
                {selectedResume === null && <div className="w-2 h-2 rounded-full bg-white" />}
              </div>
              <FileText className="w-4 h-4 text-[#636E72]" />
              <span className="text-[14px] font-medium flex-1">不使用简历</span>
            </div>

            {/* Existing resumes */}
            {resumes.map((r) => (
              <div
                key={r.id}
                onClick={() => setSelectedResume(r.id)}
                className={cn(
                  'flex items-center gap-3 px-4 py-3.5 rounded-xl cursor-pointer transition-all duration-200',
                  selectedResume === r.id ? 'bg-[rgba(108,92,231,0.06)]' : 'hover:bg-[#F8F8FE]',
                )}
              >
                <div
                  className={cn(
                    'w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all duration-200',
                    selectedResume === r.id ? 'border-[#6C5CE7] bg-[#6C5CE7]' : 'border-[#E8E8F0]',
                  )}
                >
                  {selectedResume === r.id && <div className="w-2 h-2 rounded-full bg-white" />}
                </div>
                <FileText className="w-4 h-4 text-[#6C5CE7]" />
                <div className="flex-1">
                  <span className="text-[14px] font-medium">{r.name}</span>
                  <span className="text-[12px] text-[#B2BEC3] ml-2">
                    {new Date(r.createdAt).toLocaleDateString('zh-CN')}
                  </span>
                </div>
              </div>
            ))}

            {/* Upload new */}
            <div
              onClick={() => navigate('/interview/resume')}
              className="flex items-center gap-3 px-4 py-3.5 rounded-xl cursor-pointer hover:bg-[#F8F8FE] transition-all duration-200"
            >
              <div className="w-5 h-5 rounded-full border-2 border-[#E8E8F0] shrink-0" />
              <Upload className="w-4 h-4 text-[#6C5CE7]" />
              <span className="text-[14px] font-medium flex-1">上传新简历</span>
              <span className="text-[12px] text-[#6C5CE7] font-medium">去上传</span>
            </div>
          </div>
        </div>

        {/* Section 3: JD Input */}
        <div className="mt-7">
          <h2 className="text-[18px] font-bold mb-4 flex items-center gap-2">
            岗位描述
            <span className="text-[13px] text-[#B2BEC3] font-normal">（可选）</span>
          </h2>
          <textarea
            value={jdText}
            onChange={(e) => setJdText(e.target.value)}
            placeholder="粘贴岗位 JD，AI 会针对性出题..."
            rows={5}
            className="w-full min-h-[120px] px-4 py-3.5 border-2 border-[#E8E8F0] rounded-xl text-[14px] leading-relaxed resize-vertical text-[#2D3436] bg-white placeholder:text-[#B2BEC3] focus:outline-none focus:border-[#6C5CE7] transition-colors duration-200"
          />
        </div>

        {/* Submit Button */}
        <div className="mt-9 text-center">
          <button
            onClick={handleStart}
            disabled={!selectedDirection || starting}
            className="interview-gradient-cta inline-flex items-center gap-2 px-12 py-3.5 rounded-xl text-[17px] font-semibold transition-all duration-250 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none"
          >
            <Play className="w-5 h-5" />
            {starting ? '正在准备面试...' : '进入面试房间'}
          </button>
        </div>
      </div>

      <CreateDirectionModal open={showCreateModal} onClose={() => setShowCreateModal(false)} />
    </div>
  );
}

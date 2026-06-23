import { useState, useRef, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Pause,
  Play as PlayIcon,
  Square,
  Mic,
  Keyboard,
  SkipForward,
  Send,
  Bot,
  User,
} from 'lucide-react';
import {
  useSession,
  usePauseSession,
  useResumeSession,
  useEndSession,
} from '../hooks/useInterview';
import { useInterviewChat } from '../hooks/useInterviewChat';
import type { InterviewMessage } from '../api/types';
import { cn } from '@/lib/utils';

// ── Phase helpers ──
function getPhase(round: number, maxRounds: number): string {
  if (round <= 1) return '开场';
  if (round <= Math.floor(maxRounds * 0.3)) return '热身';
  if (round <= Math.floor(maxRounds * 0.7)) return '核心';
  if (round <= Math.floor(maxRounds * 0.9)) return '拓展';
  return '收尾';
}

function getPhaseIndex(round: number, maxRounds: number): number {
  if (round <= 1) return 0;
  if (round <= Math.floor(maxRounds * 0.3)) return 1;
  if (round <= Math.floor(maxRounds * 0.7)) return 2;
  if (round <= Math.floor(maxRounds * 0.9)) return 3;
  return 4;
}

const PHASE_LABELS = ['开场', '热身', '核心', '拓展', '收尾'];

export function InterviewRoomPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { data: session, isLoading, refetch } = useSession(sessionId || null);
  const pauseMutation = usePauseSession();
  const resumeMutation = useResumeSession();
  const endMutation = useEndSession();

  const [input, setInput] = useState('');
  const [localMessages, setLocalMessages] = useState<InterviewMessage[]>([]);
  const [streamContent, setStreamContent] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [inputMode, setInputMode] = useState<'voice' | 'text'>('text');
  const [elapsed, setElapsed] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // M04: 暂存评分数据（面试中不可见）
  const scoringDataRef = useRef<unknown[]>([]);

  // SSE chat hook — M04: 适配新的 SSE 事件格式
  const {
    streaming,
    sendMessage: sendChatMessage,
    endChat,
  } = useInterviewChat({
    sessionId: sessionId || '',
    onStreamContent: useCallback((content: string) => setStreamContent(content), []),
    onError: useCallback((error: string) => console.error('Chat error:', error), []),
    onComplete: useCallback(() => {
      setStreamContent('');
      refetch();
    }, [refetch]),
    onScoring: useCallback((data: unknown) => {
      // M04: 暂存评分数据，面试中不展示
      scoringDataRef.current.push(data);
    }, []),
    onWrapup: useCallback(() => {
      // M04: 收到 wrapup 事件后 refetch session 获取最新状态
      refetch();
    }, [refetch]),
  });

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [localMessages, streamContent, scrollToBottom]);

  useEffect(() => {
    if (session?.messages) {
      setLocalMessages(session.messages);
    }
  }, [session?.messages]);

  // Timer
  useEffect(() => {
    if (session?.status === 'IN_PROGRESS') {
      timerRef.current = setInterval(() => setElapsed((v) => v + 1), 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [session?.status]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const sendMessage = async () => {
    if (!input.trim() || !sessionId || streaming) return;

    const content = input.trim();
    setInput('');
    setStreamContent('');

    const userMsg: InterviewMessage = {
      id: `temp-${Date.now()}`,
      round: session?.currentRound || 1,
      role: 'USER',
      content,
      createdAt: new Date().toISOString(),
    };
    setLocalMessages((prev) => [...prev, userMsg]);

    // M04: 流结束后通过 refetch session 获取完整消息列表，不再手动拼接
    await sendChatMessage(content);
  };

  const handleEnd = async () => {
    if (!sessionId) return;
    try {
      // M04: 先通过 SSE 发送 end_signal 触发 AI wrapup
      await endChat();
      // 再调用 endSession 标记状态为 ENDED
      await endMutation.mutateAsync(sessionId);
      navigate(`/interview/report/${sessionId}`);
    } catch (err) {
      console.error('End session error:', err);
    }
  };

  const handlePause = async () => {
    if (!sessionId) return;
    await pauseMutation.mutateAsync(sessionId);
    refetch();
  };

  const handleResume = async () => {
    if (!sessionId) return;
    await resumeMutation.mutateAsync(sessionId);
    refetch();
  };

  const toggleRecording = () => {
    setIsRecording((prev) => !prev);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full" style={{ background: '#1A1A2E' }}>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#A29BFE]" />
      </div>
    );
  }

  const status = session?.status;
  const isPaused = status === 'PAUSED';
  const isInProgress = status === 'IN_PROGRESS';
  const currentRound = session?.currentRound || 0;
  const maxRounds = session?.maxRounds || 0;
  const currentPhase = getPhase(currentRound, maxRounds);
  const currentPhaseIdx = getPhaseIndex(currentRound, maxRounds);

  return (
    <div className="flex flex-col h-full" style={{ background: '#1A1A2E', color: '#EAEAEA' }}>
      {/* ── 4.2 顶部信息栏 ── */}
      <div
        className="flex items-center justify-between px-6 h-14 shrink-0"
        style={{
          background: 'rgba(22, 33, 62, 0.9)',
          backdropFilter: 'blur(16px)',
          borderBottom: '1px solid #2A2A4A',
        }}
      >
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/interview')}
            className="text-[14px] flex items-center gap-1 transition-colors duration-200"
            style={{ color: '#7F8FA6' }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#FF7675')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#7F8FA6')}
          >
            <ArrowLeft className="w-4 h-4" />
            退出
          </button>
          <div className="flex items-center gap-3 text-[14px]">
            <span className="font-semibold" style={{ color: '#EAEAEA' }}>
              {session?.directionCode || '模拟面试'}
            </span>
            <span style={{ color: '#A29BFE', fontWeight: 500 }}>
              第 {currentRound}/{maxRounds} 轮
            </span>
            <span
              className="px-2.5 py-0.5 rounded-full text-[12px] font-medium"
              style={{ background: 'rgba(108, 92, 231, 0.2)', color: '#A29BFE' }}
            >
              {currentPhase}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[14px] tabular-nums" style={{ color: '#7F8FA6' }}>
            {formatTime(elapsed)}
          </span>
          {isInProgress && (
            <button
              onClick={handlePause}
              className="flex items-center gap-1 px-4 py-1.5 rounded-xl text-[13px] transition-all duration-200"
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid #2A2A4A',
                color: '#EAEAEA',
              }}
            >
              <Pause className="w-3.5 h-3.5" />
              暂停
            </button>
          )}
          {isPaused && (
            <button
              onClick={handleResume}
              className="flex items-center gap-1 px-4 py-1.5 rounded-xl text-[13px] transition-all duration-200"
              style={{
                background: 'rgba(0, 184, 148, 0.15)',
                border: '1px solid rgba(0, 184, 148, 0.3)',
                color: '#55EFC4',
              }}
            >
              <PlayIcon className="w-3.5 h-3.5" />
              继续
            </button>
          )}
          {(isInProgress || isPaused) && (
            <button
              onClick={handleEnd}
              className="flex items-center gap-1 px-4 py-1.5 rounded-xl text-[13px] transition-all duration-200"
              style={{
                background: 'rgba(255, 118, 117, 0.12)',
                border: '1px solid rgba(255, 118, 117, 0.25)',
                color: '#FF7675',
              }}
            >
              <Square className="w-3 h-3" />
              结束
            </button>
          )}
        </div>
      </div>

      {/* ── 4.3 对话区域 ── */}
      <div
        className="flex-1 overflow-y-auto px-6 py-6 space-y-4"
        style={{ scrollbarWidth: 'thin', scrollbarColor: '#2A2A4A transparent' }}
      >
        {localMessages.map((msg) => (
          <div
            key={msg.id}
            className={cn(
              'flex gap-3 max-w-[80%]',
              msg.role === 'USER' ? 'self-end flex-row-reverse ml-auto' : 'self-start mr-auto',
            )}
          >
            {/* Avatar */}
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{
                background:
                  msg.role === 'AI'
                    ? 'linear-gradient(135deg, #6C5CE7, #A29BFE)'
                    : 'rgba(0, 184, 148, 0.2)',
              }}
            >
              {msg.role === 'AI' ? (
                <Bot className="w-5 h-5 text-white" />
              ) : (
                <User className="w-5 h-5" style={{ color: '#55EFC4' }} />
              )}
            </div>
            {/* Content */}
            <div>
              <div
                className="px-4 py-3.5 rounded-2xl text-[14.5px] leading-relaxed"
                style={{
                  background: msg.role === 'AI' ? '#16213E' : 'rgba(108, 92, 231, 0.15)',
                  border: `1px solid ${msg.role === 'AI' ? '#2A2A4A' : 'rgba(108, 92, 231, 0.25)'}`,
                  color: '#EAEAEA',
                }}
              >
                <p className="whitespace-pre-wrap">{msg.content}</p>
              </div>
              <div
                className="flex items-center gap-2 mt-1.5 text-[11px]"
                style={{ color: '#7F8FA6' }}
              >
                <span>Round {msg.round}</span>
              </div>
            </div>
          </div>
        ))}

        {/* Streaming content */}
        {streamContent && (
          <div className="flex gap-3 max-w-[80%] self-start mr-auto">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: 'linear-gradient(135deg, #6C5CE7, #A29BFE)' }}
            >
              <Bot className="w-5 h-5 text-white" />
            </div>
            <div>
              <div
                className="px-4 py-3.5 rounded-2xl text-[14.5px] leading-relaxed"
                style={{ background: '#16213E', border: '1px solid #2A2A4A', color: '#EAEAEA' }}
              >
                <p className="whitespace-pre-wrap">{streamContent}</p>
                <span
                  className="inline-block w-0.5 h-4 ml-0.5 align-text-bottom"
                  style={{
                    background: '#A29BFE',
                    animation: 'blink 1s step-end infinite',
                  }}
                />
              </div>
              <div className="flex items-center gap-2 mt-1.5">
                <span className="text-[11px]" style={{ color: '#7F8FA6' }}>
                  正在生成
                </span>
                <div className="flex items-center gap-1" style={{ color: '#A29BFE' }}>
                  <span
                    className="w-1 h-1 rounded-full"
                    style={{
                      background: '#A29BFE',
                      animation: 'speakPulse 0.6s ease-in-out infinite alternate',
                    }}
                  />
                  <span
                    className="w-1 h-1 rounded-full"
                    style={{
                      background: '#A29BFE',
                      animation: 'speakPulse 0.6s ease-in-out 0.15s infinite alternate',
                    }}
                  />
                  <span
                    className="w-1 h-1 rounded-full"
                    style={{
                      background: '#A29BFE',
                      animation: 'speakPulse 0.6s ease-in-out 0.3s infinite alternate',
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* ── 4.4 录音交互区 / 4.5 文字输入模式 ── */}
      {isInProgress && (
        <>
          {inputMode === 'voice' ? (
            <div
              className="shrink-0 px-6 py-5"
              style={{
                background: 'rgba(22, 33, 62, 0.95)',
                backdropFilter: 'blur(16px)',
                borderTop: '1px solid #2A2A4A',
              }}
            >
              <div className="flex items-center gap-5 justify-center">
                {/* Waveform */}
                <div className="flex items-center gap-[3px] h-8">
                  {[8, 16, 24, 16, 28, 20, 12, 18].map((h, i) => (
                    <div
                      key={i}
                      className="w-[3px] rounded-sm"
                      style={{
                        background: '#A29BFE',
                        height: isRecording ? undefined : 4,
                        animation: isRecording
                          ? `waveAnim 0.8s ease-in-out ${i * 0.1}s infinite alternate`
                          : 'none',
                        ...(isRecording ? {} : { height: 4 }),
                      }}
                    />
                  ))}
                </div>

                {/* Record button */}
                <div className="relative">
                  <button
                    onClick={toggleRecording}
                    className={cn(
                      'w-16 h-16 rounded-full flex items-center justify-center transition-all duration-200 relative z-[2]',
                      isRecording ? 'interview-recording-pulse' : 'hover:scale-105',
                    )}
                    style={{
                      background: isRecording
                        ? 'linear-gradient(135deg, #FF7675, #E17055)'
                        : 'linear-gradient(135deg, #6C5CE7, #A29BFE)',
                    }}
                  >
                    {isRecording ? (
                      <Square className="w-6 h-6 text-white" />
                    ) : (
                      <Mic className="w-6 h-6 text-white" />
                    )}
                  </button>
                  {isRecording && (
                    <div
                      className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full pointer-events-none"
                      style={{
                        border: '2px solid rgba(255, 118, 117, 0.3)',
                        animation: 'pulseRing 1.5s ease-out infinite',
                      }}
                    />
                  )}
                </div>

                {/* Hint */}
                <div
                  className={cn('text-[14px] text-center', isRecording ? 'font-medium' : '')}
                  style={{ color: isRecording ? '#FF7675' : '#7F8FA6' }}
                >
                  {isRecording ? '正在录音...点击停止' : '按住说话 / 点击开始录音'}
                </div>
              </div>

              <div className="flex justify-center gap-6 mt-3">
                <button
                  onClick={() => setInputMode('text')}
                  className="flex items-center gap-1 text-[13px] transition-colors duration-200 bg-transparent border-none cursor-pointer"
                  style={{ color: '#7F8FA6' }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = '#A29BFE')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = '#7F8FA6')}
                >
                  <Keyboard className="w-4 h-4" />
                  切换文字输入
                </button>
                <button
                  className="flex items-center gap-1 text-[13px] transition-colors duration-200 bg-transparent border-none cursor-pointer"
                  style={{ color: '#7F8FA6' }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = '#A29BFE')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = '#7F8FA6')}
                >
                  <SkipForward className="w-4 h-4" />
                  跳过此题
                </button>
              </div>
            </div>
          ) : (
            /* Text input mode */
            <div
              className="shrink-0 flex items-center gap-3 px-6 py-4"
              style={{
                background: 'rgba(22, 33, 62, 0.95)',
                backdropFilter: 'blur(16px)',
                borderTop: '1px solid #2A2A4A',
              }}
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                placeholder="输入你的回答..."
                disabled={streaming}
                className="flex-1 px-4 py-3 rounded-xl text-[14px] focus:outline-none transition-colors duration-200"
                style={{
                  background: '#16213E',
                  border: '1px solid #2A2A4A',
                  color: '#EAEAEA',
                }}
                onFocus={(e) => (e.currentTarget.style.borderColor = '#6C5CE7')}
                onBlur={(e) => (e.currentTarget.style.borderColor = '#2A2A4A')}
              />
              <button
                onClick={sendMessage}
                disabled={streaming || !input.trim()}
                className="px-5 py-3 rounded-xl text-[14px] font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  background: 'linear-gradient(135deg, #6C5CE7, #A29BFE)',
                  color: '#fff',
                }}
              >
                <Send className="w-4 h-4" />
              </button>
              <button
                onClick={() => setInputMode('voice')}
                className="flex items-center gap-1 text-[13px] transition-colors duration-200 bg-transparent border-none cursor-pointer"
                style={{ color: '#A29BFE' }}
              >
                <Mic className="w-4 h-4" />
                语音模式
              </button>
            </div>
          )}
        </>
      )}

      {isPaused && (
        <div
          className="shrink-0 px-6 py-6 text-center"
          style={{
            background: 'rgba(253, 203, 110, 0.08)',
            borderTop: '1px solid rgba(253, 203, 110, 0.2)',
          }}
        >
          <p style={{ color: '#FDCB6E' }}>面试已暂停，点击"继续"恢复</p>
        </div>
      )}

      {/* ── 4.6 底部进度条 ── */}
      <div
        className="shrink-0 px-8 py-3"
        style={{
          background: 'rgba(22, 33, 62, 0.95)',
          borderTop: '1px solid #2A2A4A',
        }}
      >
        <div className="flex items-center justify-center gap-1">
          {Array.from({ length: maxRounds }, (_, i) => {
            const roundNum = i + 1;
            const isDone = roundNum < currentRound;
            const isCurrent = roundNum === currentRound;
            return (
              <div key={i} className="flex items-center">
                <div
                  className={cn(
                    'rounded-full transition-all duration-300',
                    isCurrent ? 'w-3 h-3' : 'w-2.5 h-2.5',
                  )}
                  style={{
                    background: isDone ? '#6C5CE7' : isCurrent ? '#A29BFE' : '#2A2A4A',
                    boxShadow: isCurrent ? '0 0 8px rgba(108, 92, 231, 0.5)' : 'none',
                  }}
                />
                {i < maxRounds - 1 && (
                  <div
                    className="w-6 h-0.5"
                    style={{ background: isDone ? '#6C5CE7' : '#2A2A4A' }}
                  />
                )}
              </div>
            );
          })}
        </div>
        <div className="flex justify-center gap-12 mt-2 text-[11px]" style={{ color: '#7F8FA6' }}>
          {PHASE_LABELS.map((label, idx) => (
            <span
              key={label}
              className={idx === currentPhaseIdx ? 'font-medium' : ''}
              style={{ color: idx === currentPhaseIdx ? '#A29BFE' : '#7F8FA6' }}
            >
              {label}
            </span>
          ))}
        </div>
      </div>

      {/* ── Keyframe styles ── */}
      <style>{`
        @keyframes blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
        @keyframes speakPulse {
          from { transform: scale(0.8); opacity: 0.4; }
          to { transform: scale(1.4); opacity: 1; }
        }
        @keyframes waveAnim {
          from { transform: scaleY(0.4); }
          to { transform: scaleY(1); }
        }
        @keyframes pulseRing {
          0% { width: 64px; height: 64px; opacity: 1; }
          100% { width: 100px; height: 100px; opacity: 0; }
        }
      `}</style>
    </div>
  );
}

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Monitor,
  Bot,
  Server,
  Database,
  Code2,
  Trash2,
  FileText,
  Filter,
} from 'lucide-react';
import { useHistory, useDeleteSession, useDirections } from '../hooks/useInterview';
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

export function InterviewHistoryPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [selectedDirection, setSelectedDirection] = useState<string | undefined>(undefined);
  const pageSize = 10;

  const { data: history, isLoading } = useHistory(page, pageSize, selectedDirection);
  const { data: directionCategories } = useDirections();
  const deleteSessionMutation = useDeleteSession();

  // Flatten directions from categories
  const allDirections = (directionCategories ?? []).flatMap((cat) => cat.directions);
  const dirNameMap = new Map(allDirections.map((d) => [d.code, d.name]));

  const handleDelete = (id: string) => {
    if (window.confirm('确定要删除这条面试记录吗？')) {
      deleteSessionMutation.mutate(id);
    }
  };

  const totalPages = history ? Math.ceil(history.total / history.pageSize) : 1;

  return (
    <div className="interview-page-enter max-w-[960px] mx-auto px-6 pb-16 min-h-full">
      <div className="pt-7 pb-0">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => navigate('/interview')}
            className="p-2 rounded-xl hover:bg-[#F0F0F8] transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-[#636E72]" />
          </button>
          <h1 className="text-[20px] font-bold text-[#2D3436]">历史记录</h1>
        </div>

        {/* Filter */}
        <div className="flex items-center gap-3 mb-5">
          <Filter className="w-4 h-4 text-[#B2BEC3]" />
          <select
            value={selectedDirection ?? ''}
            onChange={(e) => {
              setSelectedDirection(e.target.value || undefined);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border-[1.5px] border-[#E8E8F0] text-[13px] text-[#2D3436] bg-white focus:border-[#6C5CE7] focus:outline-none transition-colors"
          >
            <option value="">全部方向</option>
            {allDirections.map((d) => (
              <option key={d.code} value={d.code}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        {/* List */}
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#6C5CE7]" />
          </div>
        ) : !history?.list.length ? (
          <div
            className="bg-white rounded-2xl p-12 text-center"
            style={{ boxShadow: '0 2px 8px rgba(108, 92, 231, 0.08)' }}
          >
            <FileText className="w-12 h-12 text-[#E8E8F0] mx-auto mb-3" />
            <p className="text-[15px] text-[#B2BEC3]">暂无面试记录</p>
            <button
              onClick={() => navigate('/interview/setup')}
              className="mt-4 px-6 py-2.5 rounded-xl text-[14px] interview-gradient text-white font-medium hover:opacity-90 transition-opacity"
            >
              开始面试
            </button>
          </div>
        ) : (
          <div
            className="bg-white rounded-2xl px-6 py-4"
            style={{ boxShadow: '0 2px 8px rgba(108, 92, 231, 0.08)' }}
          >
            {history.list.map((item, idx) => (
              <div
                key={item.id}
                className={cn(
                  'flex items-center justify-between py-4',
                  idx < history.list.length - 1 && 'border-b border-[#E8E8F0]',
                )}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[rgba(108,92,231,0.08)] flex items-center justify-center text-[#6C5CE7]">
                    {getDirectionIcon(item.directionCode)}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[15px] font-semibold text-[#2D3436]">
                        {dirNameMap.get(item.directionCode) || item.directionCode}
                      </span>
                      {item.level && (
                        <span className="px-2 py-0.5 rounded-lg text-[12px] font-semibold bg-[rgba(0,184,148,0.1)] text-[#00B894]">
                          {item.level}
                        </span>
                      )}
                      {item.totalScore != null && (
                        <span className="text-[15px] font-bold text-[#6C5CE7]">
                          {item.totalScore}分
                        </span>
                      )}
                    </div>
                    <div className="text-[13px] text-[#B2BEC3]">
                      {new Date(item.createdAt).toLocaleDateString('zh-CN')} · 第{item.currentRound}/{item.maxRounds}轮
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => navigate(`/interview/report/${item.id}`)}
                    className="px-3.5 py-1.5 rounded-lg text-[13px] border-[1.5px] border-[#E8E8F0] text-[#636E72] hover:border-[#6C5CE7] hover:text-[#6C5CE7] transition-all duration-200"
                  >
                    查看报告
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 rounded-lg text-[#B2BEC3] hover:text-[#E17055] hover:bg-[rgba(225,112,85,0.08)] transition-all duration-200"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-4 pb-1">
                <button
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                  className="px-3 py-1.5 rounded-lg text-[13px] border-[1.5px] border-[#E8E8F0] text-[#636E72] hover:border-[#6C5CE7] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  上一页
                </button>
                <span className="text-[13px] text-[#636E72]">
                  {page} / {totalPages}
                </span>
                <button
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1.5 rounded-lg text-[13px] border-[1.5px] border-[#E8E8F0] text-[#636E72] hover:border-[#6C5CE7] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  下一页
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import {
  Target,
  FolderOpen,
  MessageSquare,
  RefreshCw,
  Drama,
  BarChart3,
  Brain,
  TrendingUp,
  Settings,
  ChevronRight,
  Palette,
  Gamepad2,
  FileText,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface SidebarItem {
  key: string;
  label: string;
  icon: React.ReactNode;
  path: string;
}

interface SidebarGroup {
  title: string;
  items: SidebarItem[];
}

const SIDEBAR_GROUPS: SidebarGroup[] = [
  {
    title: '面试配置',
    items: [
      {
        key: 'directions',
        label: '方向管理',
        icon: <Target className="w-4 h-4" />,
        path: '/interview/admin/directions',
      },
      {
        key: 'categories',
        label: '分类管理',
        icon: <FolderOpen className="w-4 h-4" />,
        path: '/interview/admin/categories',
      },
      {
        key: 'prompts',
        label: '提示词模板',
        icon: <MessageSquare className="w-4 h-4" />,
        path: '/interview/admin/prompts',
      },
      {
        key: 'modes',
        label: '面试模式',
        icon: <Gamepad2 className="w-4 h-4" />,
        path: '/interview/admin/modes',
      },
      {
        key: 'system-prompts',
        label: '系统提示词',
        icon: <FileText className="w-4 h-4" />,
        path: '/interview/admin/system-prompts',
      },
    ],
  },
  {
    title: '规则引擎',
    items: [
      {
        key: 'followup',
        label: '追问策略',
        icon: <RefreshCw className="w-4 h-4" />,
        path: '/interview/admin/followup',
      },
      {
        key: 'tone',
        label: '语气规则',
        icon: <Drama className="w-4 h-4" />,
        path: '/interview/admin/tone',
      },
      {
        key: 'phase',
        label: '面试阶段',
        icon: <BarChart3 className="w-4 h-4" />,
        path: '/interview/admin/phase',
      },
    ],
  },
  {
    title: '系统',
    items: [
      {
        key: 'model',
        label: '模型配置',
        icon: <Brain className="w-4 h-4" />,
        path: '/interview/admin/model',
      },
      {
        key: 'analytics',
        label: '数据分析',
        icon: <TrendingUp className="w-4 h-4" />,
        path: '/interview/admin/analytics',
      },
      {
        key: 'system',
        label: '系统配置',
        icon: <Settings className="w-4 h-4" />,
        path: '/interview/admin/system',
      },
    ],
  },
  {
    title: '简历管理',
    items: [
      {
        key: 'resume-templates',
        label: '模板管理',
        icon: <Palette className="w-4 h-4" />,
        path: '/interview/admin/templates',
      },
    ],
  },
];

export function InterviewAdminPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const activeKey =
    SIDEBAR_GROUPS.flatMap((g) => g.items).find((item) => location.pathname.startsWith(item.path))
      ?.key ?? 'directions';

  const activeLabel =
    SIDEBAR_GROUPS.flatMap((g) => g.items).find((item) => item.key === activeKey)?.label ??
    '管理后台';

  return (
    <div className="interview-page-enter flex" style={{ minHeight: '100%' }}>
      {/* 侧边栏导航 */}
      <aside
        className="w-[220px] shrink-0 py-5"
        style={{ background: '#fff', borderRight: '1px solid #E8E8F0' }}
      >
        {SIDEBAR_GROUPS.map((group) => (
          <div key={group.title} className="mb-5">
            <div className="text-[11px] font-semibold text-[#B2BEC3] uppercase tracking-wide px-5 mb-1.5">
              {group.title}
            </div>
            {group.items.map((item) => (
              <button
                key={item.key}
                onClick={() => navigate(item.path)}
                className={cn(
                  'w-full flex items-center gap-2.5 px-5 py-2.5 text-[14px] transition-all duration-150 border-l-[3px] text-left',
                  activeKey === item.key
                    ? 'bg-[rgba(108,92,231,0.08)] text-[#6C5CE7] font-semibold border-l-[#6C5CE7]'
                    : 'text-[#636E72] border-l-transparent hover:bg-[rgba(108,92,231,0.04)] hover:text-[#2D3436]',
                )}
              >
                <span className={cn(activeKey === item.key ? 'text-[#6C5CE7]' : 'text-[#636E72]')}>
                  {item.icon}
                </span>
                {item.label}
              </button>
            ))}
          </div>
        ))}
      </aside>

      {/* 主内容区 */}
      <main className="flex-1 px-8 py-7 overflow-y-auto">
        <div className="flex items-center gap-1 text-[13px] text-[#B2BEC3] mb-5">
          <button
            onClick={() => navigate('/interview')}
            className="hover:text-[#6C5CE7] hover:underline transition-colors"
          >
            训练中心
          </button>
          <ChevronRight className="w-3 h-3" />
          <span>管理后台</span>
          <ChevronRight className="w-3 h-3" />
          <span className="text-[#6C5CE7]">{activeLabel}</span>
        </div>
        <Outlet />
      </main>
    </div>
  );
}

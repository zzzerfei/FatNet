import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ModelsPage } from './ModelsPage';
import { SiteConfigForm } from '../features/settings/components/SiteConfigForm';

const TABS = [
  { key: 'info', label: '系统信息' },
  { key: 'models', label: '模型管理' },
  { key: 'siteConfig', label: '站点配置' },
] as const;

type TabKey = (typeof TABS)[number]['key'];

export function SystemPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab') as TabKey | null;
  const initialTab: TabKey = TABS.some((t) => t.key === tabParam) ? (tabParam as TabKey) : 'info';
  const [activeTab, setActiveTab] = useState<TabKey>(initialTab);

  const handleTabChange = (tab: TabKey) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  return (
    <>
      <h1 className="text-xl font-semibold text-foreground">系统管理</h1>
      <p className="mt-1 text-sm text-muted-foreground">系统信息和模型配置</p>

      <div className="mt-6">
        <div className="mb-6 flex gap-2 rounded-lg bg-accent/30 p-1 w-fit">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => handleTabChange(tab.key)}
              className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === tab.key
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'info' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {[
                { label: '系统版本', value: 'v0.1.0' },
                { label: '运行环境', value: 'Development' },
                { label: '数据库', value: 'PostgreSQL' },
                { label: 'API 服务', value: 'NestJS 11' },
                { label: 'AI 服务', value: 'FastAPI' },
                { label: '前端框架', value: 'React 19 + Vite' },
                { label: '认证方式', value: 'GitHub OAuth' },
                { label: '文件存储', value: '本地' },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-border bg-accent/20 p-4">
                  <div className="text-xs text-muted-foreground">{item.label}</div>
                  <div className="mt-1 text-sm font-medium text-foreground">{item.value}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'models' && <ModelsPage />}

        {activeTab === 'siteConfig' && <SiteConfigForm />}
      </div>
    </>
  );
}

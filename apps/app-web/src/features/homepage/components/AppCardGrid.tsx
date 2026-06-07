import type { AppSummary } from '../types';
import { AppCard } from './AppCard';
import { Sparkles } from 'lucide-react';

interface AppCardGridProps {
  apps: AppSummary[];
}

export function AppCardGrid({ apps }: AppCardGridProps) {
  return (
    <section
      id="apps"
      className="relative max-w-7xl mx-auto px-6 py-32"
      style={{ background: 'var(--color-surface-base)' }}
    >
      {/* Section Header */}
      <div className="text-center mb-20">
        <div
          className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-semibold mb-6"
          style={{
            background: 'var(--color-glow-blue)',
            color: 'var(--color-accent-blue)',
            border: '1px solid var(--color-border-subtle)',
          }}
        >
          <Sparkles className="h-4 w-4" />
          应用广场
        </div>
        <h2
          className="text-4xl sm:text-5xl lg:text-6xl font-extrabold font-heading tracking-tight"
          style={{ color: 'var(--color-text-primary)' }}
        >
          探索无限可能
        </h2>
        <p
          className="mt-5 text-lg max-w-lg mx-auto"
          style={{ color: 'var(--color-text-secondary)' }}
        >
          选择你需要的能力，开启智能之旅
        </p>
      </div>

      {apps.length === 0 ? (
        <div className="text-center py-24">
          <div
            className="w-20 h-20 mx-auto rounded-3xl flex items-center justify-center mb-5"
            style={{ background: 'var(--color-border-subtle)' }}
          >
            <Sparkles
              className="h-9 w-9"
              style={{ color: 'var(--color-text-tertiary)' }}
            />
          </div>
          <p
            className="text-lg font-semibold"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            暂无可用应用
          </p>
          <p
            className="text-sm mt-2"
            style={{ color: 'var(--color-text-tertiary)' }}
          >
            管理员正在配置应用，请稍后再来
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {apps.map((app, index) => (
            <div
              key={app.id}
              className="animate-fade-in-up"
              style={{ opacity: 0, animationDelay: `${0.1 + index * 0.08}s` }}
            >
              <AppCard app={app} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

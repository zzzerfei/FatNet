import { ArrowUpRight } from 'lucide-react';
import type { AppSummary } from '../types';

interface AppCardProps {
  app: AppSummary;
}

export function AppCard({ app }: AppCardProps) {
  return (
    <a
      href={app.route}
      className="group block rounded-3xl p-7 transition-all duration-500 cursor-pointer relative overflow-hidden glass"
      style={{ boxShadow: 'var(--shadow-card)' }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-6px)';
        e.currentTarget.style.boxShadow =
          'var(--shadow-card-hover), 0 0 0 1px var(--color-accent-blue), 0 0 40px var(--color-glow-blue)';
        e.currentTarget.style.borderColor = 'var(--color-accent-blue)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = 'var(--shadow-card)';
        e.currentTarget.style.borderColor = 'var(--color-border-subtle)';
      }}
    >
      {/* Hover gradient glow */}
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none rounded-3xl"
        style={{
          background:
            'radial-gradient(circle at 80% 20%, var(--color-glow-blue) 0%, transparent 60%)',
        }}
      />

      <div className="relative flex items-start gap-5">
        {/* App Icon */}
        <div
          className="flex-shrink-0 w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-500 group-hover:scale-110 group-hover:rotate-3"
          style={{
            background:
              'linear-gradient(135deg, var(--color-glow-blue), var(--color-glow-purple))',
            border: '1px solid var(--color-border-default)',
          }}
        >
          {app.iconUrl ? (
            <img src={app.iconUrl} alt={app.name} className="w-8 h-8 rounded-lg" />
          ) : (
            <span
              className="text-xl font-bold"
              style={{ color: 'var(--color-accent-blue)' }}
            >
              {app.name.charAt(0)}
            </span>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3
              className="text-lg font-bold"
              style={{ color: 'var(--color-text-primary)' }}
            >
              {app.name}
            </h3>
            <ArrowUpRight
              className="h-4 w-4 transition-all duration-300 opacity-0 -translate-y-0.5 translate-x-0.5 group-hover:opacity-100 group-hover:translate-y-0 group-hover:translate-x-0"
              style={{ color: 'var(--color-accent-blue)' }}
            />
          </div>
          {app.description && (
            <p
              className="mt-1.5 text-sm leading-relaxed"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              {app.description}
            </p>
          )}
        </div>
      </div>
    </a>
  );
}

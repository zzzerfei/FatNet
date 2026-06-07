import { ArrowRight } from 'lucide-react';
import type { AppSummary } from '../types';

interface FeatureShowcaseProps {
  apps: AppSummary[];
}

export function FeatureShowcase({ apps }: FeatureShowcaseProps) {
  if (apps.length === 0) return null;

  return (
    <section
      className="relative max-w-7xl mx-auto px-6 py-32"
      style={{ background: 'var(--color-surface-base)' }}
    >
      <div className="space-y-48">
        {apps.map((app, index) => {
          const isReversed = index % 2 === 1;

          return (
            <div
              key={app.id}
              className={`flex flex-col lg:flex-row items-center gap-16 lg:gap-24 ${
                isReversed ? 'lg:flex-row-reverse' : ''
              }`}
            >
              {/* Text Content */}
              <div className="flex-1 space-y-7 animate-fade-in-up">
                <div
                  className="w-16 h-16 rounded-3xl flex items-center justify-center"
                  style={{
                    background:
                      'linear-gradient(135deg, var(--color-glow-blue), var(--color-glow-purple))',
                    border: '1px solid var(--color-border-default)',
                  }}
                >
                  {app.iconUrl ? (
                    <img src={app.iconUrl} alt={app.name} className="w-9 h-9 rounded-xl" />
                  ) : (
                    <span
                      className="text-2xl font-bold"
                      style={{ color: 'var(--color-accent-blue)' }}
                    >
                      {app.name.charAt(0)}
                    </span>
                  )}
                </div>
                <h3
                  className="text-4xl sm:text-5xl font-extrabold font-heading tracking-tight leading-tight"
                  style={{ color: 'var(--color-text-primary)' }}
                >
                  {app.name}
                </h3>
                <p
                  className="text-lg leading-relaxed max-w-lg"
                  style={{ color: 'var(--color-text-secondary)' }}
                >
                  {app.description ||
                    '探索更多可能，释放 AI 的无限潜力，让创作与思考更加高效。'}
                </p>
                <a
                  href={app.route}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl text-sm font-bold text-white transition-all duration-300 hover:gap-4 gradient-cta"
                  style={{ boxShadow: '0 8px 32px var(--color-glow-blue)' }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.boxShadow =
                      '0 12px 40px var(--color-glow-purple)';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.boxShadow =
                      '0 8px 32px var(--color-glow-blue)';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  立即体验
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>

              {/* Visual Preview */}
              <div className="flex-1 w-full">
                <div
                  className="relative aspect-[4/3] rounded-[2rem] overflow-hidden group transition-all duration-700"
                  style={{
                    background:
                      'linear-gradient(135deg, var(--color-glow-blue) 0%, var(--color-glow-purple) 100%)',
                    border: '1px solid var(--color-border-subtle)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-6px)';
                    e.currentTarget.style.boxShadow = 'var(--shadow-card-hover)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = 'var(--shadow-card)';
                  }}
                >
                  {/* Browser chrome dots */}
                  <div className="absolute top-5 left-6 flex gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ background: 'var(--color-border-strong)' }}
                    />
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ background: 'var(--color-border-strong)' }}
                    />
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ background: 'var(--color-border-strong)' }}
                    />
                  </div>

                  {/* Center content */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div
                      className="w-36 h-36 rounded-[2rem] flex items-center justify-center transition-transform duration-700 group-hover:scale-110"
                      style={{
                        background: 'var(--color-surface-glass-strong)',
                        border: '1px solid var(--color-border-default)',
                        boxShadow: '0 12px 48px var(--color-glow-blue)',
                      }}
                    >
                      {app.iconUrl ? (
                        <img
                          src={app.iconUrl}
                          alt={app.name}
                          className="w-20 h-20 rounded-2xl"
                        />
                      ) : (
                        <span
                          className="text-6xl font-extrabold"
                          style={{ color: 'var(--color-accent-blue)' }}
                        >
                          {app.name.charAt(0)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Bottom badge */}
                  <div
                    className="absolute bottom-6 left-1/2 -translate-x-1/2 px-5 py-2.5 rounded-full text-xs font-bold glass-strong"
                    style={{ color: 'var(--color-text-secondary)' }}
                  >
                    {app.name}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

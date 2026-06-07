import { MessageSquare, Image, Music, Brain, PenTool, Code } from 'lucide-react';
import type { HomepageData } from '../types';

interface HeroSectionProps {
  branding: HomepageData['branding'];
}

interface FloatingCardDef {
  icon: typeof MessageSquare;
  label: string;
  accentVar: string;
  glowVar: string;
  position: Record<string, string>;
  size: { w: number; h: number };
  rotate: number;
  floatDuration: number;
  floatDelay: number;
}

const floatingCards: FloatingCardDef[] = [
  {
    icon: MessageSquare,
    label: '智能对话',
    accentVar: 'var(--color-accent-blue)',
    glowVar: 'var(--color-glow-blue)',
    position: { top: '10%', left: '8%' },
    size: { w: 180, h: 130 },
    rotate: -8,
    floatDuration: 6,
    floatDelay: 0,
  },
  {
    icon: Image,
    label: '图像生成',
    accentVar: 'var(--color-accent-orange)',
    glowVar: 'var(--color-glow-orange)',
    position: { top: '8%', right: '12%' },
    size: { w: 190, h: 140 },
    rotate: 6,
    floatDuration: 7,
    floatDelay: -1.5,
  },
  {
    icon: Music,
    label: '音乐创作',
    accentVar: 'var(--color-accent-green)',
    glowVar: 'var(--color-glow-orange)',
    position: { bottom: '18%', left: '6%' },
    size: { w: 170, h: 125 },
    rotate: 10,
    floatDuration: 5.5,
    floatDelay: -3,
  },
  {
    icon: Brain,
    label: '知识问答',
    accentVar: 'var(--color-accent-purple)',
    glowVar: 'var(--color-glow-purple)',
    position: { bottom: '14%', right: '8%' },
    size: { w: 185, h: 135 },
    rotate: -5,
    floatDuration: 6.5,
    floatDelay: -2,
  },
  {
    icon: Code,
    label: '代码助手',
    accentVar: 'var(--color-accent-cyan)',
    glowVar: 'var(--color-glow-cyan)',
    position: { top: '42%', right: '4%' },
    size: { w: 165, h: 120 },
    rotate: 12,
    floatDuration: 7.5,
    floatDelay: -1,
  },
  {
    icon: PenTool,
    label: '创意写作',
    accentVar: 'var(--color-accent-pink)',
    glowVar: 'var(--color-glow-purple)',
    position: { top: '46%', left: '5%' },
    size: { w: 175, h: 128 },
    rotate: -10,
    floatDuration: 5,
    floatDelay: -2.5,
  },
];

export function HeroSection({ branding }: HeroSectionProps) {
  return (
    <section className="relative min-h-[100dvh] flex items-center justify-center overflow-hidden pt-14">
      {/* ================================================================
          Background — Multi-layered diffused aurora blobs
          ================================================================ */}
      <div className="absolute inset-0 z-0">
        {/* Solid background base */}
        <div
          className="absolute inset-0"
          style={{ background: 'var(--color-surface-root)' }}
        />

        {/* Blue blob — top left */}
        <div
          className="absolute z-0 animate-aurora-blue"
          style={{
            top: '-15%',
            left: '-8%',
            width: '75vw',
            height: '75vw',
            maxWidth: 1000,
            maxHeight: 1000,
            borderRadius: '50%',
            background:
              'radial-gradient(circle, rgba(91,138,247,0.4) 0%, rgba(91,138,247,0.12) 40%, transparent 70%)',
            filter: 'blur(100px)',
          }}
        />

        {/* Purple blob — top right */}
        <div
          className="absolute z-0 animate-aurora-purple"
          style={{
            top: '-10%',
            right: '-10%',
            width: '65vw',
            height: '65vw',
            maxWidth: 850,
            maxHeight: 850,
            borderRadius: '50%',
            background:
              'radial-gradient(circle, rgba(167,139,250,0.35) 0%, rgba(167,139,250,0.1) 40%, transparent 70%)',
            filter: 'blur(100px)',
          }}
        />

        {/* Orange blob — bottom right */}
        <div
          className="absolute z-0 animate-aurora-orange"
          style={{
            bottom: '-15%',
            right: '-5%',
            width: '60vw',
            height: '60vw',
            maxWidth: 750,
            maxHeight: 750,
            borderRadius: '50%',
            background:
              'radial-gradient(circle, rgba(251,191,36,0.3) 0%, rgba(251,191,36,0.08) 40%, transparent 70%)',
            filter: 'blur(90px)',
          }}
        />

        {/* Cyan accent — center */}
        <div
          className="absolute z-0 animate-aurora-cyan"
          style={{
            top: '10%',
            left: '50%',
            transform: 'translateX(-50%)',
            width: '50vw',
            height: '35vw',
            maxWidth: 600,
            maxHeight: 450,
            borderRadius: '50%',
            background:
              'radial-gradient(circle, rgba(56,189,248,0.25) 0%, transparent 60%)',
            filter: 'blur(70px)',
          }}
        />

        {/* Pink accent — center bottom */}
        <div
          className="absolute z-0 animate-aurora-breathe"
          style={{
            bottom: '5%',
            left: '35%',
            width: '35vw',
            height: '30vw',
            maxWidth: 450,
            maxHeight: 400,
            borderRadius: '50%',
            background:
              'radial-gradient(circle, rgba(244,114,182,0.2) 0%, transparent 55%)',
            filter: 'blur(60px)',
          }}
        />
      </div>

      {/* ================================================================
          Floating Cards (desktop only)
          ================================================================ */}
      <div className="absolute inset-0 z-[1] pointer-events-none hidden lg:block">
        {floatingCards.map((card, i) => (
          <div
            key={i}
            className="absolute animate-float-card"
            style={{
              top: card.position.top,
              left: card.position.left,
              right: card.position.right,
              bottom: card.position.bottom,
              animationDuration: `${card.floatDuration}s`,
              animationDelay: `${card.floatDelay}s`,
            }}
          >
            <div
              className="rounded-3xl flex flex-col items-center justify-center gap-3 animate-fade-in-up"
              style={{
                width: card.size.w,
                height: card.size.h,
                background: 'var(--color-surface-glass-strong)',
                backdropFilter: 'blur(24px)',
                WebkitBackdropFilter: 'blur(24px)',
                border: '1px solid var(--color-border-default)',
                transform: `rotate(${card.rotate}deg)`,
                boxShadow: `0 8px 40px rgba(0,0,0,0.15), 0 0 80px ${card.glowVar}, inset 0 1px 0 var(--color-border-subtle)`,
                animationDelay: `${0.6 + i * 0.12}s`,
              }}
            >
              <card.icon className="h-9 w-9" style={{ color: card.accentVar }} />
              <span
                className="text-sm font-bold tracking-wide"
                style={{ color: 'var(--color-text-primary)' }}
              >
                {card.label}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* ================================================================
          Center Content
          ================================================================ */}
      <div className="relative z-10 max-w-5xl mx-auto px-6 text-center">
        {/* Brand Tag */}
        <div
          className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full text-sm font-medium mb-10 animate-fade-in-up glass"
          style={{ animationDelay: '0.2s' }}
        >
          <span
            className="w-2 h-2 rounded-full"
            style={{
              background: 'linear-gradient(135deg, var(--color-accent-blue), var(--color-accent-purple))',
            }}
          />
          <span style={{ color: 'var(--color-text-secondary)' }}>
            AI 驱动的智能应用平台
          </span>
        </div>

        {/* Main Title */}
        <h1
          className="text-6xl sm:text-7xl md:text-8xl lg:text-9xl font-extrabold font-heading leading-[0.95] tracking-tight mb-8 animate-fade-in-up gradient-text-warm"
          style={{ animationDelay: '0.4s' }}
        >
          {branding.siteName}
        </h1>

        {/* Subtitle */}
        <p
          className="text-xl sm:text-2xl max-w-2xl mx-auto animate-fade-in-up leading-relaxed font-medium"
          style={{
            color: 'var(--color-text-secondary)',
            animationDelay: '0.7s',
          }}
        >
          {branding.siteDescription || '下一代 AI 应用平台，让智能触手可及'}
        </p>

        {/* Decorative line */}
        <div
          className="mt-12 mx-auto w-16 h-1 rounded-full animate-fade-in-up"
          style={{
            background:
              'linear-gradient(90deg, var(--color-accent-blue), var(--color-accent-purple), var(--color-accent-cyan))',
            animationDelay: '1s',
          }}
        />
      </div>

      {/* ================================================================
          Scroll Indicator
          ================================================================ */}
      <div
        className="absolute bottom-12 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-3 animate-fade-in-up"
        style={{ animationDelay: '1.2s' }}
      >
        <span
          className="text-xs font-medium tracking-widest uppercase"
          style={{ color: 'var(--color-text-tertiary)' }}
        >
          Scroll
        </span>
        <div
          className="w-6 h-10 rounded-full flex justify-center p-1.5"
          style={{ border: '2px solid var(--color-border-default)' }}
        >
          <div
            className="w-1.5 h-2.5 rounded-full animate-bounce"
            style={{ background: 'var(--color-text-tertiary)' }}
          />
        </div>
      </div>
    </section>
  );
}

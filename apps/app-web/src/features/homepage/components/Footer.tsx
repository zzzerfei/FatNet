import type { HomepageData } from '../types';

interface FooterProps {
  branding: HomepageData['branding'];
  social?: HomepageData['social'];
}

export function Footer({ branding, social }: FooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer
      className="relative py-16"
      style={{
        background: 'var(--color-surface-base)',
        borderTop: '1px solid var(--color-border-subtle)',
      }}
    >
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          {/* Branding */}
          <div className="flex items-center gap-2">
            <span
              className="text-xl font-extrabold font-heading gradient-text"
            >
              {branding.siteName}
            </span>
          </div>

          {/* Copyright */}
          <p
            className="text-sm"
            style={{ color: 'var(--color-text-tertiary)' }}
          >
            &copy; {currentYear} {branding.siteName}. All rights reserved.
          </p>

          {/* Social Links */}
          {social && Object.keys(social).length > 0 && (
            <div className="flex items-center gap-5">
              {Object.entries(social).map(([key, url]) => (
                <a
                  key={key}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium transition-colors duration-200"
                  style={{ color: 'var(--color-text-tertiary)' }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = 'var(--color-accent-blue)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = 'var(--color-text-tertiary)';
                  }}
                >
                  {key.charAt(0).toUpperCase() + key.slice(1)}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}

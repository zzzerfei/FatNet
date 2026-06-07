import { useHomepage } from '../features/homepage/hooks/useHomepage';
import { LoadingSkeleton, ErrorState } from '@fatnet/ui';
import { HeroSection } from '../features/homepage/components/HeroSection';
import { FeatureShowcase } from '../features/homepage/components/FeatureShowcase';
import { Footer } from '../features/homepage/components/Footer';

export function HomePage() {
  const { data, isLoading, isError, refetch } = useHomepage();

  if (isLoading) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-surface-base">
        <LoadingSkeleton lines={4} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-surface-root">
        <ErrorState
          title="加载失败"
          description="无法加载首页内容，请刷新重试"
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  if (!data) return null;
  const homepage = data;

  return (
    <div className="flex flex-col bg-surface-base">
      <HeroSection branding={homepage.branding} />
      <FeatureShowcase apps={homepage.apps} />
      <Footer branding={homepage.branding} social={homepage.social} />
    </div>
  );
}

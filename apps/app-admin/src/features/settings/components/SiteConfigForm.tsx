import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { LoadingSkeleton, ErrorState } from '@fatnet/ui';

const siteConfigFormSchema = z.object({
  branding: z.object({
    siteName: z.string().min(1, '站点名称不能为空').max(100),
    siteDescription: z.string().max(500).default(''),
    logoUrl: z.string().max(500).default(''),
    faviconUrl: z.string().max(500).default(''),
  }),
  seo: z.object({
    metaTitle: z.string().max(120).default(''),
    metaDescription: z.string().max(500).default(''),
    metaKeywords: z.string().max(500).default(''),
    ogImageUrl: z.string().max(500).default(''),
  }),
  social: z.object({
    githubUrl: z.string().max(500).default(''),
    twitterUrl: z.string().max(500).default(''),
    discordUrl: z.string().max(500).default(''),
  }),
});

type SiteConfigFormValues = z.infer<typeof siteConfigFormSchema>;

import type { SiteConfig } from '../api/types';
import { useSiteConfig, useUpdateSiteConfig } from '../hooks/useSettings';

export function SiteConfigForm() {
  const { data: config, isLoading, isError } = useSiteConfig();
  const { mutate: updateConfig, isPending } = useUpdateSiteConfig();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SiteConfigFormValues>({
    resolver: zodResolver(siteConfigFormSchema),
  });

  useEffect(() => {
    if (config) {
      reset(getDefaultValues(config));
    }
  }, [config, reset]);

  if (isLoading) {
    return <LoadingSkeleton lines={6} />;
  }

  if (isError || !config) {
    return <ErrorState title="加载失败" description="加载站点配置失败，请稍后重试" />;
  }

  function onSubmit(values: SiteConfigFormValues) {
    updateConfig(values);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-2xl">
      <section>
        <h3 className="text-sm font-semibold mb-3">品牌信息</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">站点名称</label>
            <input
              {...register('branding.siteName')}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
            {errors.branding?.siteName && (
              <p className="text-destructive text-xs mt-1">{errors.branding.siteName.message}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Logo URL</label>
            <input
              {...register('branding.logoUrl')}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Favicon URL</label>
            <input
              {...register('branding.faviconUrl')}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div className="col-span-2">
            <label className="block text-sm font-medium mb-1">站点描述</label>
            <textarea
              {...register('branding.siteDescription')}
              rows={2}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>
      </section>

      <section>
        <h3 className="text-sm font-semibold mb-3">SEO 信息</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Meta Title</label>
            <input
              {...register('seo.metaTitle')}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">OG Image URL</label>
            <input
              {...register('seo.ogImageUrl')}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div className="col-span-2">
            <label className="block text-sm font-medium mb-1">Meta Description</label>
            <textarea
              {...register('seo.metaDescription')}
              rows={2}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div className="col-span-2">
            <label className="block text-sm font-medium mb-1">Meta Keywords</label>
            <input
              {...register('seo.metaKeywords')}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>
      </section>

      <section>
        <h3 className="text-sm font-semibold mb-3">社交链接</h3>
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium mb-1">GitHub URL</label>
            <input
              {...register('social.githubUrl')}
              placeholder="https://github.com/your-org/repo"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Twitter URL</label>
            <input
              {...register('social.twitterUrl')}
              placeholder="https://twitter.com/your-handle"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Discord URL</label>
            <input
              {...register('social.discordUrl')}
              placeholder="https://discord.gg/invite-code"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>
      </section>

      <button
        type="submit"
        disabled={isPending}
        className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
      >
        {isPending ? '保存中...' : '保存配置'}
      </button>
    </form>
  );
}

function getDefaultValues(config: SiteConfig): SiteConfigFormValues {
  return {
    branding: {
      siteName: config.branding.siteName || '',
      siteDescription: config.branding.siteDescription || '',
      logoUrl: config.branding.logoUrl || '',
      faviconUrl: config.branding.faviconUrl || '',
    },
    seo: {
      metaTitle: config.seo.metaTitle || '',
      metaDescription: config.seo.metaDescription || '',
      metaKeywords: config.seo.metaKeywords || '',
      ogImageUrl: config.seo.ogImageUrl || '',
    },
    social: {
      githubUrl: config.social.githubUrl || '',
      twitterUrl: config.social.twitterUrl || '',
      discordUrl: config.social.discordUrl || '',
    },
  };
}

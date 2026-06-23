import { useState, useEffect, useCallback } from 'react';
import { getPreviewHtml } from '../api/resumeApi';

export function useResumePreview(resumeId: string, templateCode: string) {
  const [html, setHtml] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPreview = useCallback(async () => {
    if (!resumeId || !templateCode) return;
    setLoading(true);
    setError(null);
    try {
      const result = await getPreviewHtml(resumeId, templateCode);
      setHtml(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : '预览加载失败');
    } finally {
      setLoading(false);
    }
  }, [resumeId, templateCode]);

  useEffect(() => {
    fetchPreview();
  }, [fetchPreview]);

  return { html, loading, error, refresh: fetchPreview };
}

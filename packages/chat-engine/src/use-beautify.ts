import { useState, useCallback } from 'react';
import { apiClient } from '@fatnet/http-client';
import { CHAT } from './api/endpoints';

interface BeautifyParams {
  text: string;
  conversationId?: string;
}

interface BeautifyResult {
  beautified: string;
}

/**
 * 提示词美化 hook
 * 返回 beautify 函数和 loading/error 状态
 */
export function useBeautify() {
  const [isLoading, setIsLoading] = useState(false);

  const beautify = useCallback(async ({ text, conversationId }: BeautifyParams): Promise<string> => {
    setIsLoading(true);
    try {
      const { data } = await apiClient.post<{ success: boolean; data: BeautifyResult }>(
        CHAT.beautify,
        { text, conversationId },
      );
      return data.data.beautified;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { beautify, isLoading };
}

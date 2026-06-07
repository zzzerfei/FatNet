import { useState, useRef, useCallback, useEffect } from 'react';
import { apiClient } from '@fatnet/http-client';
import { toast } from 'sonner';

export type TtsAudioState = 'idle' | 'loading' | 'ready' | 'playing' | 'paused';

export interface UseTtsReturn {
  activeMessageId: string | null;
  audioState: TtsAudioState;
  progress: number;
  duration: number;
  play: (messageId: string, text: string) => Promise<void>;
  pause: () => void;
  resume: () => void;
  stop: () => void;
}

export function useTts(): UseTtsReturn {
  const [activeMessageId, setActiveMessageId] = useState<string | null>(null);
  const [audioState, setAudioState] = useState<TtsAudioState>('idle');
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  // 递增的请求 ID，用于取消过时的 play 请求
  const playIdRef = useRef(0);

  const releaseAudio = useCallback(() => {
    audioRef.current?.pause();
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    audioRef.current = null;
  }, []);

  const stop = useCallback(() => {
    releaseAudio();
    playIdRef.current++; // 使正在进行的 play 请求失效
    setActiveMessageId(null);
    setAudioState('idle');
    setProgress(0);
    setDuration(0);
  }, [releaseAudio]);

  const play = useCallback(
    async (messageId: string, text: string) => {
      // 递增 playId，使之前的 play 请求失效
      const currentPlayId = ++playIdRef.current;

      // 释放旧音频资源
      releaseAudio();

      setActiveMessageId(messageId);
      setAudioState('loading');

      try {
        const response = await apiClient.post<Blob>(
          '/chat/speech/tts',
          { text },
          { responseType: 'blob' },
        );

        // 如果在请求期间用户又点了其他播放/停止，丢弃此请求
        if (playIdRef.current !== currentPlayId) return;

        // 检查是否返回了 JSON 错误（后端错误时可能以 blob 形式返回）
        const blob =
          response.data instanceof Blob
            ? response.data
            : new Blob([response.data as unknown as ArrayBuffer], { type: 'audio/wav' });

        // 如果 blob 的 type 是 JSON，说明后端返回了错误
        if (blob.type && blob.type.includes('json')) {
          const errorText = await blob.text();
          try {
            const errorJson = JSON.parse(errorText);
            const msg = errorJson?.error?.message || errorJson?.message || '语音合成失败';
            toast.error(msg);
          } catch {
            toast.error('语音合成失败');
          }
          setActiveMessageId(null);
          setAudioState('idle');
          return;
        }

        const url = URL.createObjectURL(blob);
        objectUrlRef.current = url;

        const audio = new Audio(url);
        audioRef.current = audio;

        audio.addEventListener('loadedmetadata', () => {
          if (playIdRef.current !== currentPlayId) return;
          setDuration(audio.duration);
        });

        audio.addEventListener('timeupdate', () => {
          if (playIdRef.current !== currentPlayId) return;
          if (audio.duration > 0) {
            setProgress(audio.currentTime / audio.duration);
          }
        });

        audio.addEventListener('ended', () => {
          if (playIdRef.current !== currentPlayId) return;
          stop();
        });

        audio.addEventListener('error', () => {
          if (playIdRef.current !== currentPlayId) return;
          toast.error('播放失败');
          stop();
        });

        await audio.play();

        // 再次检查，防止 await 期间状态已变
        if (playIdRef.current !== currentPlayId) return;

        setAudioState('playing');
      } catch (err) {
        if (playIdRef.current !== currentPlayId) return;
        const msg = err instanceof Error ? err.message : '语音合成失败';
        toast.error(msg);
        setActiveMessageId(null);
        setAudioState('idle');
      }
    },
    [releaseAudio, stop],
  );

  const pause = useCallback(() => {
    if (audioRef.current && audioState === 'playing') {
      audioRef.current.pause();
      setAudioState('paused');
    }
  }, [audioState]);

  const resume = useCallback(() => {
    if (audioRef.current && audioState === 'paused') {
      audioRef.current.play().catch(() => {
        toast.error('播放失败');
      });
      setAudioState('playing');
    }
  }, [audioState]);

  useEffect(() => {
    return () => {
      releaseAudio();
    };
  }, [releaseAudio]);

  return { activeMessageId, audioState, progress, duration, play, pause, resume, stop };
}

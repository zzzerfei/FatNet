import { useState, useRef, useCallback, useEffect } from 'react';
import { apiClient } from '@fatnet/http-client';
import { toast } from 'sonner';

export type RecorderState = 'idle' | 'recording' | 'processing' | 'error';

export interface UseVoiceRecorderOptions {
  onResult?: (text: string) => void;
  onError?: (error: Error) => void;
  maxDuration?: number;
}

export interface UseVoiceRecorderReturn {
  state: RecorderState;
  duration: number;
  audioLevel: number;
  error: string | null;
  start: () => Promise<void>;
  stop: () => void;
  cancel: () => void;
}

/**
 * WAV 编码：将 Float32Array PCM 数据编码为 44 字节 header + Int16 PCM 数据的 WAV
 */
export function encodeWAV(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
  }

  return buffer;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const CHUNK_SIZE = 0x8000; // 32KB 分块, 避免栈溢出
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    const chunk = bytes.subarray(i, i + CHUNK_SIZE);
    chunks.push(String.fromCharCode(...chunk));
  }
  return btoa(chunks.join(''));
}

/**
 * 录音 hook（使用 AudioWorkletNode 替代废弃的 ScriptProcessorNode）
 *
 * 采集流程：
 * 1. getUserMedia 获取麦克风流
 * 2. AudioContext + MediaStreamSource → AnalyserNode（音量检测）
 * 3. AudioContext + MediaStreamSource → AudioWorkletNode（PCM 采集）
 * 4. stop 时合并 PCM → WAV → base64 → 发送到 STT API
 */
export function useVoiceRecorder({
  onResult,
  onError,
  maxDuration = 60,
}: UseVoiceRecorderOptions = {}): UseVoiceRecorderReturn {
  const [state, setState] = useState<RecorderState>('idle');
  const [duration, setDuration] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const workletNodeRef = useRef<AudioWorkletNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const samplesRef = useRef<Float32Array[]>([]);
  const durationRef = useRef(0);
  const rafRef = useRef<number>(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const maxDurationRef = useRef(maxDuration);
  const stopRef = useRef<() => void>(() => {});

  maxDurationRef.current = maxDuration;

  const cleanupAudio = useCallback(() => {
    const timer = timerRef.current;
    if (timer) clearInterval(timer);
    timerRef.current = null;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    workletNodeRef.current?.disconnect();
    analyserRef.current?.disconnect();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    audioContextRef.current?.close().catch(() => {});
    audioContextRef.current = null;
    streamRef.current = null;
    workletNodeRef.current = null;
    analyserRef.current = null;
    samplesRef.current = [];
  }, []);

  const start = useCallback(async () => {
    setError(null);
    samplesRef.current = [];
    durationRef.current = 0;
    setDuration(0);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: 16000,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
      streamRef.current = stream;

      const ctx = new AudioContext({ sampleRate: 16000 });
      audioContextRef.current = ctx;

      const source = ctx.createMediaStreamSource(stream);

      // 音量检测
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyserRef.current = analyser;
      source.connect(analyser);

      // 使用 AudioWorklet 替代废弃的 ScriptProcessorNode
      // 内联 worklet 代码，避免外部文件路径问题
      const workletCode = `
        class PCMProcessor extends AudioWorkletProcessor {
          process(inputs) {
            const input = inputs[0];
            if (input && input[0]) {
              this.port.postMessage(new Float32Array(input[0]));
            }
            return true;
          }
        }
        registerProcessor('pcm-processor', PCMProcessor);
      `;
      const blob = new Blob([workletCode], { type: 'application/javascript' });
      const workletUrl = URL.createObjectURL(blob);

      try {
        await ctx.audioWorklet.addModule(workletUrl);
      } finally {
        URL.revokeObjectURL(workletUrl);
      }

      const workletNode = new AudioWorkletNode(ctx, 'pcm-processor');
      workletNodeRef.current = workletNode;
      source.connect(workletNode);
      workletNode.connect(ctx.destination);

      workletNode.port.onmessage = (e) => {
        if (e.data instanceof Float32Array) {
          samplesRef.current.push(e.data);
        }
      };

      // 音量可视化
      const updateLevel = () => {
        if (!analyserRef.current) return;
        const data = new Uint8Array(analyserRef.current.frequencyBinCount);
        analyserRef.current.getByteFrequencyData(data);
        const sum = data.reduce((a, b) => a + b, 0);
        setAudioLevel(Math.min(1, sum / data.length / 128));
        rafRef.current = requestAnimationFrame(updateLevel);
      };
      rafRef.current = requestAnimationFrame(updateLevel);

      // 录音计时
      timerRef.current = setInterval(() => {
        durationRef.current += 1;
        setDuration(durationRef.current);
        if (durationRef.current >= maxDurationRef.current) {
          stopRef.current();
        }
      }, 1000);

      setState('recording');
    } catch (err) {
      setError('麦克风权限未授权');
      setState('error');
      toast.error('麦克风权限未授权');
      onError?.(err instanceof Error ? err : new Error('麦克风权限未授权'));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onError]);

  const stop = useCallback(() => {
    setState((prev) => {
      if (prev !== 'recording') return prev;
      return 'processing';
    });

    const timer = timerRef.current;
    if (timer) clearInterval(timer);
    timerRef.current = null;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    // 先断开连接，再合并数据
    workletNodeRef.current?.disconnect();
    analyserRef.current?.disconnect();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    audioContextRef.current?.close().catch(() => {});

    const allSamples = samplesRef.current;
    if (allSamples.length === 0) {
      setState('idle');
      toast.warning('未识别到语音内容');
      return;
    }

    const totalLen = allSamples.reduce((s, a) => s + a.length, 0);
    const combined = new Float32Array(totalLen);
    let offset = 0;
    for (const chunk of allSamples) {
      combined.set(chunk, offset);
      offset += chunk.length;
    }

    const sampleRate = audioContextRef.current?.sampleRate ?? 16000;
    const wavBuffer = encodeWAV(combined, sampleRate);
    const base64 = arrayBufferToBase64(wavBuffer);

    apiClient
      .post<{ success: boolean; data: { text: string; duration: number } }>(
        '/chat/speech/stt',
        { audio: base64, format: 'wav' },
      )
      .then(({ data }) => {
        if (data.success && data.data) {
          const text = data.data.text;
          if (text?.trim()) {
            onResult?.(text);
          } else {
            toast.warning('未识别到语音内容');
          }
        }
        setState('idle');
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : '语音识别失败，请重试';
        setError(msg);
        setState('error');
        toast.error(msg);
        onError?.(err instanceof Error ? err : new Error(msg));
      });
  }, [onResult, onError]);

  // 保持 stopRef 同步，供 maxDuration timer 使用
  stopRef.current = stop;

  const cancel = useCallback(() => {
    if (state !== 'recording') return;
    cleanupAudio();
    setState('idle');
    setDuration(0);
    setAudioLevel(0);
  }, [state, cleanupAudio]);

  useEffect(() => {
    return () => {
      const timer = timerRef.current;
      if (timer) clearInterval(timer);
      cleanupAudio();
    };
  }, [cleanupAudio]);

  return { state, duration, audioLevel, error, start, stop, cancel };
}

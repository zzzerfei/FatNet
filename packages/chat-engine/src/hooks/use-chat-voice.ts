import { useCallback } from 'react';
import { useVoiceRecorder } from './use-voice-recorder';
import { useTts } from './use-tts';

export interface UseChatVoiceOptions {
  onSTTResult: (text: string) => void;
  ttsEnabled?: boolean;
}

export interface UseChatVoiceReturn {
  isRecording: boolean;
  recordingDuration: number;
  audioLevel: number;
  isSTTProcessing: boolean;
  onMicStart: () => Promise<void>;
  onMicStop: () => void;
  onMicCancel: () => void;
  ttsActiveMessageId: string | null;
  ttsAudioState: import('./use-tts').TtsAudioState;
  onTTSPlay: (messageId: string, text: string) => Promise<void>;
  onTTSPause: () => void;
  onTTSResume: () => void;
  onTTSStop: () => void;
}

export function useChatVoice({
  onSTTResult,
  ttsEnabled = true,
}: UseChatVoiceOptions): UseChatVoiceReturn {
  const {
    state: recorderState,
    duration: recordingDuration,
    audioLevel,
    start: startRecording,
    stop: stopRecording,
    cancel: cancelRecording,
  } = useVoiceRecorder({
    onResult: onSTTResult,
    maxDuration: 60,
  });

  const isRecording = recorderState === 'recording';
  const isSTTProcessing = recorderState === 'processing';

  const {
    activeMessageId: ttsActiveMessageId,
    audioState: ttsAudioState,
    play: ttsPlay,
    pause: ttsPause,
    resume: ttsResume,
    stop: ttsStop,
  } = useTts();

  const onMicStart = useCallback(async () => {
    await startRecording();
  }, [startRecording]);

  const onMicStop = useCallback(() => {
    stopRecording();
  }, [stopRecording]);

  const onMicCancel = useCallback(() => {
    cancelRecording();
  }, [cancelRecording]);

  const onTTSPlay = useCallback(
    async (messageId: string, text: string) => {
      if (!ttsEnabled) return;
      await ttsPlay(messageId, text);
    },
    [ttsEnabled, ttsPlay],
  );

  const onTTSPause = useCallback(() => {
    ttsPause();
  }, [ttsPause]);

  const onTTSResume = useCallback(() => {
    ttsResume();
  }, [ttsResume]);

  const onTTSStop = useCallback(() => {
    ttsStop();
  }, [ttsStop]);

  return {
    isRecording,
    recordingDuration,
    audioLevel,
    isSTTProcessing,
    onMicStart,
    onMicStop,
    onMicCancel,
    ttsActiveMessageId,
    ttsAudioState,
    onTTSPlay,
    onTTSPause,
    onTTSResume,
    onTTSStop,
  };
}

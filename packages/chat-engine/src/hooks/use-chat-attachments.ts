import { useState, useCallback, useMemo } from 'react';
import { toast } from 'sonner';
import { apiClient } from '@fatnet/http-client';
import type { AvailableModels } from '@fatnet/shared-schemas';

export interface AttachmentItem {
  url: string;
  fileName: string;
  fileType: string;
  fileSize: number;
}

export interface BlockModalState {
  show: boolean;
  modelName: string;
  imageAttachments: AttachmentItem[];
  content: string;
}

export interface UseChatAttachmentsOptions {
  modelsData: AvailableModels | undefined;
  selectedModelId: string | null;
}

export interface UseChatAttachmentsReturn {
  attachments: AttachmentItem[];
  isUploading: boolean;
  blockModal: BlockModalState | null;
  currentModelSupportsVision: boolean;
  handleAttach: (files: FileList | File[]) => Promise<void>;
  handleRemoveAttachment: (index: number) => void;
  setBlockModal: React.Dispatch<React.SetStateAction<BlockModalState | null>>;
  clearAttachments: () => void;
}

export function useChatAttachments({
  modelsData,
  selectedModelId,
}: UseChatAttachmentsOptions): UseChatAttachmentsReturn {
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [blockModal, setBlockModal] = useState<BlockModalState | null>(null);

  const currentModelSupportsVision = useMemo(() => {
    const allModels = [...(modelsData?.system ?? []), ...(modelsData?.personal ?? [])];
    const model = allModels.find((m) => m.id === selectedModelId);
    return model?.supportsVision === true;
  }, [modelsData, selectedModelId]);

  const handleAttach = useCallback(async (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;

    setIsUploading(true);
    let failedCount = 0;

    const uploads = fileArray.map(async (file) => {
      try {
        const form = new FormData();
        form.append('file', file);
        const { data } = await apiClient.post<{
          success: boolean;
          data: AttachmentItem;
        }>('/chat/upload', form, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        return data.data ?? null;
      } catch {
        failedCount++;
        return null;
      }
    });

    const results = (await Promise.all(uploads)).filter((r): r is AttachmentItem => r !== null);

    setAttachments((prev) => [...prev, ...results]);
    setIsUploading(false);

    if (failedCount > 0) {
      toast.error(`${failedCount} 个文件上传失败`);
    }
  }, []);

  const handleRemoveAttachment = useCallback((index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const clearAttachments = useCallback(() => {
    setAttachments([]);
  }, []);

  return {
    attachments,
    isUploading,
    blockModal,
    currentModelSupportsVision,
    handleAttach,
    handleRemoveAttachment,
    setBlockModal,
    clearAttachments,
  };
}

import { useRef, useState } from 'react';
import { Upload, X, Loader2 } from 'lucide-react';
import { useUploadResume } from '../hooks/useResumes';

interface ResumeUploadProps {
  onUploadSuccess?: (id: string) => void;
}

export function ResumeUpload({ onUploadSuccess }: ResumeUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const { upload, isUploading, error } = useUploadResume();

  const handleFiles = (files: FileList | null) => {
    if (!files?.length) return;
    const file = files[0];
    if (!file) return;
    upload(file, {
      onSuccess: (result) => {
        onUploadSuccess?.(result.id);
      },
    });
  };

  return (
    <div className="space-y-2">
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`
          relative flex flex-col items-center justify-center gap-2
          rounded-lg border-2 border-dashed p-8 cursor-pointer transition-colors
          ${dragOver ? 'border-blue-400 bg-blue-50' : 'border-gray-300 hover:border-gray-400 hover:bg-gray-50'}
          ${isUploading ? 'pointer-events-none opacity-60' : ''}
        `}
      >
        {isUploading ? (
          <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
        ) : (
          <Upload className="h-8 w-8 text-gray-400" />
        )}
        <p className="text-sm text-gray-500">{isUploading ? '上传中...' : '点击或拖拽上传简历'}</p>
        <p className="text-xs text-gray-400">支持 PDF、DOCX、TXT 格式</p>
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx,.txt"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>
      {error && (
        <div className="flex items-center gap-2 rounded bg-red-50 p-2 text-sm text-red-600">
          <X className="h-4 w-4" />
          <span>{(error as Error)?.message || '上传失败'}</span>
        </div>
      )}
    </div>
  );
}

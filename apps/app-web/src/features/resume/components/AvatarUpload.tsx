import { useRef, useState } from 'react';
import { Camera, Trash2, Loader2 } from 'lucide-react';
import { uploadAvatar, deleteAvatar } from '../api/resumeApi';

interface AvatarUploadProps {
  resumeId: string;
  avatarUrl: string | undefined;
  onAvatarChange: (url: string | null) => void;
}

export function AvatarUpload({ resumeId, avatarUrl, onAvatarChange }: AvatarUploadProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 前端校验
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      alert('仅支持 JPG、PNG、WebP 格式');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      alert('文件大小不能超过 2MB');
      return;
    }

    setUploading(true);
    try {
      const result = await uploadAvatar(resumeId, file);
      onAvatarChange(result.avatar);
    } catch {
      alert('头像上传失败');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteAvatar(resumeId);
      onAvatarChange(null);
    } catch {
      alert('删除头像失败');
    }
  };

  return (
    <div className="flex items-center gap-3">
      <div className="relative w-16 h-16 rounded-full bg-[#F0F0F5] overflow-hidden flex items-center justify-center">
        {avatarUrl ? (
          <img src={avatarUrl} alt="头像" className="w-full h-full object-cover" />
        ) : (
          <Camera className="w-5 h-5 text-[#B2BEC3]" />
        )}
        {uploading && (
          <div className="absolute inset-0 bg-white/60 flex items-center justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-[#6C5CE7]" />
          </div>
        )}
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => fileRef.current?.click()}
          className="px-3 py-1.5 text-[12px] rounded-lg border border-[#E8E8F0] text-[#636E72] hover:border-[#6C5CE7] hover:text-[#6C5CE7] transition-colors"
        >
          {avatarUrl ? '更换' : '上传'}
        </button>
        {avatarUrl && (
          <button
            onClick={handleDelete}
            className="px-3 py-1.5 text-[12px] rounded-lg border border-[#E8E8F0] text-[#FF7675] hover:border-[#FF7675] transition-colors flex items-center gap-1"
          >
            <Trash2 className="w-3 h-3" /> 删除
          </button>
        )}
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleUpload}
      />
    </div>
  );
}

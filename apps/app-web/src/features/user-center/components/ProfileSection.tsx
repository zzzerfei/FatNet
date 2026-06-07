import { useState } from 'react';
import { LoadingSkeleton } from '@fatnet/ui';
import { useUserProfile } from '../hooks/useUserProfile';

export function ProfileSection() {
  const { profile, isLoading, updateProfile, isUpdating } = useUserProfile();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  if (isLoading) {
    return (
      <div className="rounded-xl border border-border bg-card p-6">
        <LoadingSkeleton lines={2} />
      </div>
    );
  }

  if (!profile) return null;

  const handleEdit = () => {
    setName(profile.name);
    setAvatarUrl(profile.avatarUrl);
    setEditing(true);
  };

  const handleSave = () => {
    updateProfile({ name, avatarUrl });
    setEditing(false);
  };

  const handleCancel = () => {
    setEditing(false);
  };

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <h2 className="text-sm font-medium text-muted-foreground mb-4">个人信息</h2>
      {editing ? (
        <div className="space-y-4">
          <div>
            <label className="block text-xs text-muted-foreground mb-1">姓名</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
          <div>
            <label className="block text-xs text-muted-foreground mb-1">头像 URL</label>
            <input
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleSave}
              disabled={isUpdating}
              className="rounded-lg bg-primary px-4 py-1.5 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
            >
              {isUpdating ? '保存中...' : '保存'}
            </button>
            <button
              onClick={handleCancel}
              className="rounded-lg border border-border px-4 py-1.5 text-sm text-muted-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              取消
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-4">
          <img
            src={profile.avatarUrl}
            alt={profile.name}
            className="w-16 h-16 rounded-full ring-1 ring-border"
          />
          <div className="flex-1">
            <p className="text-lg font-medium text-foreground">{profile.name}</p>
            <p className="text-sm text-muted-foreground">{profile.email}</p>
          </div>
          <button
            onClick={handleEdit}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            编辑
          </button>
        </div>
      )}
    </div>
  );
}
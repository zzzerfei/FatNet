import { useState } from 'react';
import { useAuth } from '@fatnet/auth';
import { deleteAccount } from '../api/userCenterApi';
import { useNavigate } from 'react-router-dom';

export function DeleteAccountDialog() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState('');
  const [deleting, setDeleting] = useState(false);

  const userEmail = user?.email ?? '';
  const canConfirm = confirmEmail === userEmail;

  const handleDelete = async () => {
    if (!canConfirm) return;
    setDeleting(true);
    try {
      await deleteAccount();
      logout();
      navigate('/');
    } catch {
      setDeleting(false);
    }
  };

  return (
    <div className="rounded-xl border border-destructive/30 bg-card p-6">
      <h2 className="text-sm font-medium text-destructive mb-2">危险操作</h2>
      <p className="text-xs text-muted-foreground mb-4">
        删除账号将永久删除您的所有数据，包括对话记录和模型配置。此操作不可撤销。
      </p>
      <button
        onClick={() => setOpen(true)}
        className="rounded-lg bg-destructive px-4 py-1.5 text-sm font-medium text-destructive-foreground hover:opacity-90 transition-opacity cursor-pointer"
      >
        删除账号
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-sm rounded-xl border border-border bg-card p-6 shadow-xl mx-4">
            <h3 className="text-lg font-medium text-destructive mb-2">确认删除账号</h3>
            <p className="text-sm text-muted-foreground mb-4">
              此操作不可撤销，将永久删除您的账号及所有数据。
            </p>
            <p className="text-xs text-muted-foreground mb-2">
              请输入您的邮箱 <span className="text-foreground font-medium">{userEmail}</span> 以确认：
            </p>
            <input
              value={confirmEmail}
              onChange={(e) => setConfirmEmail(e.target.value)}
              placeholder="输入邮箱确认"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-destructive mb-4"
            />
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => {
                  setOpen(false);
                  setConfirmEmail('');
                }}
                className="rounded-lg border border-border px-4 py-1.5 text-sm text-muted-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                取消
              </button>
              <button
                onClick={handleDelete}
                disabled={!canConfirm || deleting}
                className="rounded-lg bg-destructive px-4 py-1.5 text-sm font-medium text-destructive-foreground hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
              >
                {deleting ? '删除中...' : '确认删除'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
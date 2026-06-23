import { useState } from 'react';
import { Calendar, Target, Trash2, Edit3, X } from 'lucide-react';
import { useUpsertGoal, useDeleteGoal } from '../hooks/useInterview';

interface GoalData {
  startDate: string;
  targetDate: string;
  daysTotal: number;
  daysElapsed: number;
}

interface GoalProgressCardProps {
  goal: GoalData | null;
}

function GoalDatePickerModal({
  open,
  onClose,
  onConfirm,
  defaultDate,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (date: string) => void;
  defaultDate?: string;
}) {
  const [date, setDate] = useState(() => {
    if (defaultDate) return defaultDate;
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  });

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl p-6 w-[360px]"
        style={{ boxShadow: '0 8px 32px rgba(0,0,0,0.15)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-[17px] font-bold text-[#2D3436]">设置目标面试日</h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-[#F0F0F8]">
            <X className="w-5 h-5 text-[#636E72]" />
          </button>
        </div>
        <input
          type="date"
          value={date}
          min={new Date().toISOString().split('T')[0]}
          onChange={(e) => setDate(e.target.value)}
          className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[#E8E8F0] text-[14px] text-[#2D3436] focus:border-[#6C5CE7] focus:outline-none transition-colors"
        />
        <div className="flex gap-3 mt-5">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2.5 rounded-xl text-[14px] border-[1.5px] border-[#E8E8F0] text-[#636E72] hover:border-[#6C5CE7] transition-colors"
          >
            取消
          </button>
          <button
            onClick={() => {
              onConfirm(date);
              onClose();
            }}
            className="flex-1 px-4 py-2.5 rounded-xl text-[14px] interview-gradient text-white font-medium hover:opacity-90 transition-opacity"
          >
            确认
          </button>
        </div>
      </div>
    </div>
  );
}

function ConfirmDeleteModal({
  open,
  onClose,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl p-6 w-[320px]"
        style={{ boxShadow: '0 8px 32px rgba(0,0,0,0.15)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-[17px] font-bold text-[#2D3436] mb-3">删除目标</h3>
        <p className="text-[14px] text-[#636E72] mb-5">确定要删除目标面试日吗？</p>
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2.5 rounded-xl text-[14px] border-[1.5px] border-[#E8E8F0] text-[#636E72] hover:border-[#6C5CE7] transition-colors"
          >
            取消
          </button>
          <button
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="flex-1 px-4 py-2.5 rounded-xl text-[14px] bg-[#FF7675] text-white font-medium hover:opacity-90 transition-opacity"
          >
            删除
          </button>
        </div>
      </div>
    </div>
  );
}

export function GoalProgressCard({ goal }: GoalProgressCardProps) {
  const upsertGoalMutation = useUpsertGoal();
  const deleteGoalMutation = useDeleteGoal();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('zh-CN', {
      month: 'numeric',
      day: 'numeric',
    });
  };

  // 未设置目标
  if (!goal) {
    return (
      <>
        <div
          className="bg-white rounded-2xl p-6 flex flex-col items-center justify-center min-h-[260px]"
          style={{ boxShadow: '0 2px 8px rgba(108, 92, 231, 0.08)' }}
        >
          <div className="w-14 h-14 rounded-2xl bg-[rgba(108,92,231,0.08)] flex items-center justify-center mb-4">
            <Calendar className="w-7 h-7 text-[#6C5CE7]" />
          </div>
          <h4 className="text-[15px] font-semibold text-[#2D3436] mb-1.5">设置目标面试日</h4>
          <p className="text-[13px] text-[#B2BEC3] mb-5">设定日期，追踪备考进度</p>
          <button
            onClick={() => setPickerOpen(true)}
            className="px-5 py-2 rounded-xl text-[13px] interview-gradient text-white font-medium hover:opacity-90 transition-opacity"
          >
            设置目标
          </button>
        </div>
        <GoalDatePickerModal
          open={pickerOpen}
          onClose={() => setPickerOpen(false)}
          onConfirm={(date) => upsertGoalMutation.mutate(date)}
        />
      </>
    );
  }

  const { daysElapsed, daysTotal, targetDate, startDate } = goal;
  const targetDateObj = new Date(targetDate);
  const now = new Date();
  const isExpired = now > targetDateObj;
  const progressPercent = daysTotal > 0 ? Math.min((daysElapsed / daysTotal) * 100, 100) : 0;

  // 目标已过期
  if (isExpired) {
    return (
      <>
        <div
          className="bg-white rounded-2xl p-6 flex flex-col items-center justify-center min-h-[260px]"
          style={{ boxShadow: '0 2px 8px rgba(108, 92, 231, 0.08)' }}
        >
          <div className="w-14 h-14 rounded-2xl bg-[rgba(255,118,117,0.1)] flex items-center justify-center mb-4">
            <Target className="w-7 h-7 text-[#FF7675]" />
          </div>
          <h4 className="text-[15px] font-semibold text-[#2D3436] mb-1.5">目标日已到</h4>
          <p className="text-[13px] text-[#B2BEC3] mb-5">目标日期 {formatDate(targetDate)} 已过</p>
          <button
            onClick={() => setPickerOpen(true)}
            className="px-5 py-2 rounded-xl text-[13px] interview-gradient text-white font-medium hover:opacity-90 transition-opacity"
          >
            设置新目标
          </button>
        </div>
        <GoalDatePickerModal
          open={pickerOpen}
          onClose={() => setPickerOpen(false)}
          onConfirm={(date) => upsertGoalMutation.mutate(date)}
        />
      </>
    );
  }

  // 目标进行中
  return (
    <>
      <div
        className="bg-white rounded-2xl p-6"
        style={{ boxShadow: '0 2px 8px rgba(108, 92, 231, 0.08)' }}
      >
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-[15px] font-semibold text-[#2D3436] flex items-center gap-1.5">
            <Target className="w-4.5 h-4.5 text-[#6C5CE7]" />
            目标面试日
          </h4>
          <div className="flex gap-2">
            <button
              onClick={() => setPickerOpen(true)}
              className="p-1.5 rounded-lg hover:bg-[#F0F0F8] transition-colors"
              title="修改目标"
            >
              <Edit3 className="w-3.5 h-3.5 text-[#636E72]" />
            </button>
            <button
              onClick={() => setDeleteConfirmOpen(true)}
              className="p-1.5 rounded-lg hover:bg-[rgba(255,118,117,0.08)] transition-colors"
              title="删除目标"
            >
              <Trash2 className="w-3.5 h-3.5 text-[#B2BEC3] hover:text-[#FF7675]" />
            </button>
          </div>
        </div>

        {/* 进度条 */}
        <div className="mb-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[22px] font-extrabold text-[#6C5CE7]">
              {daysElapsed}
              <span className="text-[14px] font-normal text-[#B2BEC3]">/{daysTotal} 天</span>
            </span>
            <span className="text-[12px] text-[#B2BEC3]">{Math.round(progressPercent)}%</span>
          </div>
          <div className="h-2.5 bg-[#F0F0F8] rounded-full overflow-hidden">
            <div
              className="h-full rounded-full interview-gradient transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* 日期范围 */}
        <div className="flex items-center justify-between text-[12px] text-[#B2BEC3]">
          <span>{formatDate(startDate)}</span>
          <span className="flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            {formatDate(targetDate)}
          </span>
        </div>
      </div>

      <GoalDatePickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onConfirm={(date) => upsertGoalMutation.mutate(date)}
        defaultDate={targetDate}
      />
      <ConfirmDeleteModal
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={() => deleteGoalMutation.mutate()}
      />
    </>
  );
}

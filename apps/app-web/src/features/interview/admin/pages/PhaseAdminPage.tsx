import { useState } from 'react';
import { Pencil } from 'lucide-react';
import {
  useAdminPhaseConfigs,
  useUpdatePhaseConfig,
} from '../../hooks/useInterviewAdmin';
import type { PhaseConfig } from '../../api/types';
import { cn } from '@/lib/utils';
import { Modal, FormCard, inputCls, labelCls, selectCls } from '../../shared/components/AdminShared';

export function PhaseAdminPage() {
  const { data: phases, isLoading } = useAdminPhaseConfigs();
  const updateMutation = useUpdatePhaseConfig();
  const [editing, setEditing] = useState<PhaseConfig | null>(null);

  if (isLoading) return <div className="text-center py-8 text-[#636E72]">加载中...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-[22px] font-bold">面试阶段</h2>
          <p className="text-[13px] text-[#B2BEC3] mt-1">阶段配置由系统预设，仅支持编辑</p>
        </div>
      </div>

      <div className="space-y-3">
        {phases?.map((phase: PhaseConfig) => (
          <div
            key={phase.id}
            className="rounded-2xl px-6 py-4 border-l-4 border-l-[#6C5CE7] transition-all duration-150 hover:shadow-[0_4px_16px_rgba(108,92,231,0.12)]"
            style={{ background: '#fff', boxShadow: '0 2px 8px rgba(108,92,231,0.08)' }}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[15px] font-semibold text-[#2D3436]">{phase.displayName}</div>
                <div className="flex flex-wrap gap-2 mt-1.5">
                  <span className="px-2 py-0.5 rounded-lg text-[12px]" style={{ background: '#F0F0F8' }}>
                    轮次 {phase.roundStart}-{phase.roundEnd}
                  </span>
                  <span className="px-2 py-0.5 rounded-lg text-[12px]" style={{ background: '#F0F0F8' }}>
                    难度 {phase.difficulty}
                  </span>
                  {!phase.enabled && <span className="text-[12px] text-[#FF7675]">已禁用</span>}
                </div>
              </div>
              <button
                onClick={() => setEditing(phase)}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] border-[1.5px] border-[#E8E8F0] bg-white text-[#636E72] hover:border-[#6C5CE7] hover:text-[#6C5CE7] cursor-pointer transition-all duration-200"
              >
                <Pencil className="w-3 h-3" />
                编辑
              </button>
            </div>
          </div>
        ))}
      </div>
      {editing && (
        <PhaseConfigForm
          phase={editing}
          onSave={(dto) => {
            updateMutation.mutate({ id: editing.id, dto });
            setEditing(null);
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function PhaseConfigForm({
  phase,
  onSave,
  onClose,
}: {
  phase: PhaseConfig;
  onSave: (dto: Partial<PhaseConfig>) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState({
    displayName: phase.displayName,
    roundStart: phase.roundStart,
    roundEnd: phase.roundEnd,
    difficulty: phase.difficulty,
    instruction: phase.instruction ?? '',
    enabled: phase.enabled,
  });

  return (
    <Modal title="编辑阶段配置" onClose={onClose}>
      <FormCard title="基本信息">
        <div>
          <label className={labelCls}>显示名称</label>
          <input
            placeholder="如 热身阶段"
            value={form.displayName}
            onChange={(e) => setForm({ ...form, displayName: e.target.value })}
            className={inputCls}
          />
        </div>
        <div className="grid grid-cols-2 gap-4 mt-4">
          <div>
            <label className={labelCls}>起始轮</label>
            <input
              type="number"
              value={form.roundStart}
              onChange={(e) => setForm({ ...form, roundStart: Number(e.target.value) })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>结束轮</label>
            <input
              type="number"
              value={form.roundEnd}
              onChange={(e) => setForm({ ...form, roundEnd: Number(e.target.value) })}
              className={inputCls}
            />
          </div>
        </div>
      </FormCard>

      <FormCard title="难度与指令">
        <div className="mb-4">
          <label className={labelCls}>难度</label>
          <select
            value={form.difficulty}
            onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
            className={selectCls}
          >
            <option value="easy">简单</option>
            <option value="medium">中等</option>
            <option value="hard">困难</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>指令</label>
          <textarea
            value={form.instruction}
            onChange={(e) => setForm({ ...form, instruction: e.target.value })}
            rows={3}
            className={cn(inputCls, 'text-[13px] resize-y')}
          />
        </div>
      </FormCard>

      <label className="flex items-center gap-2 text-[14px] text-[#636E72] cursor-pointer">
        <input
          type="checkbox"
          checked={form.enabled}
          onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
          className="accent-[#6C5CE7]"
        />
        启用
      </label>

      <div className="flex gap-3 mt-4">
        <button
          onClick={() => onSave(form)}
          className="flex-1 py-2.5 rounded-xl text-[14px] font-medium text-white interview-gradient-cta"
        >
          保存
        </button>
        <button
          onClick={onClose}
          className="flex-1 py-2.5 rounded-xl text-[14px] font-medium border-[1.5px] border-[#E8E8F0] text-[#636E72] hover:border-[#6C5CE7] hover:text-[#6C5CE7] cursor-pointer transition-all duration-200"
        >
          取消
        </button>
      </div>
    </Modal>
  );
}

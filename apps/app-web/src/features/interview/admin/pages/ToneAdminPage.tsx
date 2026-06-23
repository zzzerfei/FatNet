import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import {
  useAdminToneRules,
  useCreateToneRule,
  useUpdateToneRule,
  useDeleteToneRule,
} from '../../hooks/useInterviewAdmin';
import type { ToneRule } from '../../api/types';
import { Modal, FormCard, inputCls, labelCls, selectCls } from '../../shared/components/AdminShared';

export function ToneAdminPage() {
  const { data: rules, isLoading } = useAdminToneRules();
  const createMutation = useCreateToneRule();
  const updateMutation = useUpdateToneRule();
  const deleteMutation = useDeleteToneRule();
  const [editing, setEditing] = useState<ToneRule | null>(null);
  const [showForm, setShowForm] = useState(false);

  if (isLoading) return <div className="text-center py-8 text-[#636E72]">加载中...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-[22px] font-bold">语气规则</h2>
          <p className="text-[13px] text-[#B2BEC3] mt-1">根据面试者表现动态调整AI语气</p>
        </div>
        <button
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-medium text-white interview-gradient-cta"
        >
          <Plus className="w-4 h-4" />
          新增规则
        </button>
      </div>

      <div className="space-y-3">
        {rules?.map((rule: ToneRule) => (
          <div
            key={rule.id}
            className="rounded-2xl px-6 py-4 border-l-4 border-l-[#6C5CE7] transition-all duration-150 hover:shadow-[0_4px_16px_rgba(108,92,231,0.12)]"
            style={{ background: '#fff', boxShadow: '0 2px 8px rgba(108,92,231,0.08)' }}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-[15px] font-semibold text-[#2D3436]">{rule.tone}</span>
                <span
                  className="px-2 py-0.5 rounded-lg text-[11px] font-semibold"
                  style={{ background: 'rgba(108,92,231,0.1)', color: '#6C5CE7' }}
                >
                  优先级 {rule.priority}
                </span>
                {!rule.enabled && <span className="text-[12px] text-[#FF7675]">已禁用</span>}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setEditing(rule);
                    setShowForm(true);
                  }}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] border-[1.5px] border-[#E8E8F0] bg-white text-[#636E72] hover:border-[#6C5CE7] hover:text-[#6C5CE7] cursor-pointer transition-all duration-200"
                >
                  <Pencil className="w-3 h-3" />
                  编辑
                </button>
                <button
                  onClick={() => deleteMutation.mutate(rule.id)}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] border-none cursor-pointer transition-all duration-200"
                  style={{ background: 'rgba(255,118,117,0.1)', color: '#FF7675' }}
                >
                  <Trash2 className="w-3 h-3" />
                  删除
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {rule.recentAvgMin != null && (
                <span className="px-2 py-0.5 rounded-lg text-[12px]" style={{ background: '#F0F0F8' }}>
                  近期均分 {rule.recentAvgMin}~{rule.recentAvgMax ?? '-'}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
      {showForm && (
        <ToneRuleForm
          rule={editing}
          onSave={(dto) => {
            if (editing) updateMutation.mutate({ id: editing.id, dto });
            else createMutation.mutate(dto);
            setShowForm(false);
          }}
          onClose={() => setShowForm(false)}
        />
      )}
    </div>
  );
}

function ToneRuleForm({
  rule,
  onSave,
  onClose,
}: {
  rule: ToneRule | null;
  onSave: (dto: Partial<ToneRule>) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState({
    priority: rule?.priority ?? 1,
    enabled: rule?.enabled ?? true,
    recentAvgMin: rule?.recentAvgMin ?? (null as number | null),
    recentAvgMax: rule?.recentAvgMax ?? (null as number | null),
    tone: rule?.tone ?? 'encouraging',
  });

  return (
    <Modal title={rule ? '编辑语气规则' : '新增语气规则'} onClose={onClose}>
      <FormCard title="基本配置">
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className={labelCls}>优先级</label>
            <input
              type="number"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>语气</label>
            <select
              value={form.tone}
              onChange={(e) => setForm({ ...form, tone: e.target.value })}
              className={selectCls}
            >
              <option value="encouraging">鼓励</option>
              <option value="neutral">中立</option>
              <option value="challenging">挑战</option>
              <option value="strict">严格</option>
            </select>
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 text-[14px] text-[#636E72] cursor-pointer">
              <input
                type="checkbox"
                checked={form.enabled}
                onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
                className="accent-[#6C5CE7]"
              />
              启用
            </label>
          </div>
        </div>
      </FormCard>

      <FormCard title="触发条件" defaultOpen={false}>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>近期均分最小</label>
            <input
              type="number"
              value={form.recentAvgMin ?? ''}
              onChange={(e) =>
                setForm({ ...form, recentAvgMin: e.target.value ? Number(e.target.value) : null })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>近期均分最大</label>
            <input
              type="number"
              value={form.recentAvgMax ?? ''}
              onChange={(e) =>
                setForm({ ...form, recentAvgMax: e.target.value ? Number(e.target.value) : null })
              }
              className={inputCls}
            />
          </div>
        </div>
      </FormCard>

      <div className="flex gap-3 mt-2">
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

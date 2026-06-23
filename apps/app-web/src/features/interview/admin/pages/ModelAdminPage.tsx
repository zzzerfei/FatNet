import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import {
  useAdminModelConfigs,
  useCreateModelConfig,
  useUpdateModelConfig,
  useDeleteModelConfig,
} from '../../hooks/useInterviewAdmin';
import type { InterviewModelConfig } from '../../api/types';
import { Modal, FormCard, inputCls, labelCls, selectCls } from '../../shared/components/AdminShared';

export function ModelAdminPage() {
  const { data: configs, isLoading } = useAdminModelConfigs();
  const createMutation = useCreateModelConfig();
  const updateMutation = useUpdateModelConfig();
  const deleteMutation = useDeleteModelConfig();
  const [editing, setEditing] = useState<InterviewModelConfig | null>(null);
  const [showForm, setShowForm] = useState(false);

  if (isLoading) return <div className="text-center py-8 text-[#636E72]">加载中...</div>;

  const grouped = (configs ?? []).reduce<Record<string, InterviewModelConfig[]>>((acc, c) => {
    (acc[c.scene] ??= []).push(c);
    return acc;
  }, {});

  const sceneLabels: Record<string, string> = {
    plan: '计划生成',
    chat: '对话',
    report: '报告生成',
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-[22px] font-bold">模型配置</h2>
          <p className="text-[13px] text-[#B2BEC3] mt-1">管理各场景的AI模型参数</p>
        </div>
        <button
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-medium text-white interview-gradient-cta"
        >
          <Plus className="w-4 h-4" />
          新增配置
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {Object.entries(grouped).map(([scene, items]) =>
          items.map((cfg: InterviewModelConfig) => (
            <div
              key={cfg.id}
              className="rounded-2xl px-6 py-5 transition-all duration-150 hover:shadow-[0_4px_16px_rgba(108,92,231,0.12)]"
              style={{ background: '#fff', boxShadow: '0 2px 8px rgba(108,92,231,0.08)' }}
            >
              <div className="flex items-center justify-between mb-3">
                <div>
                  <span className="text-[14px] font-semibold text-[#6C5CE7]">
                    {sceneLabels[scene] ?? scene}
                  </span>
                  {!cfg.enabled && <span className="ml-2 text-[12px] text-[#FF7675]">已禁用</span>}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setEditing(cfg);
                      setShowForm(true);
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] border-[1.5px] border-[#E8E8F0] bg-white text-[#636E72] hover:border-[#6C5CE7] hover:text-[#6C5CE7] cursor-pointer transition-all duration-200"
                  >
                    <Pencil className="w-3 h-3" />
                    编辑
                  </button>
                  <button
                    onClick={() => deleteMutation.mutate(cfg.id)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] border-none cursor-pointer transition-all duration-200"
                    style={{ background: 'rgba(255,118,117,0.1)', color: '#FF7675' }}
                  >
                    <Trash2 className="w-3 h-3" />
                    删除
                  </button>
                </div>
              </div>
              <div className="text-[13px] font-medium text-[#2D3436] mb-3">{cfg.model}</div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                <div className="flex justify-between text-[13px] py-1.5 border-b border-[#F0F0F8]">
                  <span className="text-[#B2BEC3]">Temperature</span>
                  <span className="text-[#2D3436] font-medium tabular-nums">{cfg.temperature ?? '-'}</span>
                </div>
                <div className="flex justify-between text-[13px] py-1.5 border-b border-[#F0F0F8]">
                  <span className="text-[#B2BEC3]">Max Tokens</span>
                  <span className="text-[#2D3436] font-medium tabular-nums">{cfg.maxTokens ?? '-'}</span>
                </div>
                <div className="flex justify-between text-[13px] py-1.5 border-b border-[#F0F0F8]">
                  <span className="text-[#B2BEC3]">Top P</span>
                  <span className="text-[#2D3436] font-medium tabular-nums">{cfg.topP ?? '-'}</span>
                </div>
                <div className="flex justify-between text-[13px] py-1.5 border-b border-[#F0F0F8]">
                  <span className="text-[#B2BEC3]">Freq Penalty</span>
                  <span className="text-[#2D3436] font-medium tabular-nums">{cfg.frequencyPenalty ?? '-'}</span>
                </div>
              </div>
            </div>
          )),
        )}
      </div>
      {showForm && (
        <ModelConfigForm
          config={editing}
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

function ModelConfigForm({
  config,
  onSave,
  onClose,
}: {
  config: InterviewModelConfig | null;
  onSave: (dto: Partial<InterviewModelConfig>) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState({
    scene: config?.scene ?? 'chat',
    model: config?.model ?? '',
    temperature: config?.temperature ?? 0.7,
    maxTokens: config?.maxTokens ?? 2048,
    topP: config?.topP ?? 1,
    frequencyPenalty: config?.frequencyPenalty ?? 0,
    enabled: config?.enabled ?? true,
  });

  return (
    <Modal title={config ? '编辑模型配置' : '新增模型配置'} onClose={onClose}>
      <FormCard title="模型选择">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>场景</label>
            <select
              value={form.scene}
              onChange={(e) => setForm({ ...form, scene: e.target.value })}
              className={selectCls}
            >
              <option value="plan">计划生成</option>
              <option value="chat">对话</option>
              <option value="report">报告生成</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>模型</label>
            <input
              placeholder="如 gpt-4o"
              value={form.model}
              onChange={(e) => setForm({ ...form, model: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>
      </FormCard>

      <FormCard title="参数配置">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Temperature</label>
            <input
              type="number"
              step="0.1"
              value={form.temperature}
              onChange={(e) => setForm({ ...form, temperature: Number(e.target.value) })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Max Tokens</label>
            <input
              type="number"
              value={form.maxTokens}
              onChange={(e) => setForm({ ...form, maxTokens: Number(e.target.value) })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Top P</label>
            <input
              type="number"
              step="0.1"
              value={form.topP}
              onChange={(e) => setForm({ ...form, topP: Number(e.target.value) })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Frequency Penalty</label>
            <input
              type="number"
              step="0.1"
              value={form.frequencyPenalty}
              onChange={(e) => setForm({ ...form, frequencyPenalty: Number(e.target.value) })}
              className={inputCls}
            />
          </div>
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

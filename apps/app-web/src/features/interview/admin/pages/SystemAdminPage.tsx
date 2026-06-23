import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import {
  useAdminSystemConfigs,
  useCreateSystemConfig,
  useUpdateSystemConfig,
  useDeleteSystemConfig,
} from '../../hooks/useInterviewAdmin';
import type { SystemConfig } from '../../api/types';
import { Modal, FormCard, inputCls, labelCls } from '../../shared/components/AdminShared';

export function SystemAdminPage() {
  const { data: configs, isLoading } = useAdminSystemConfigs();
  const createMutation = useCreateSystemConfig();
  const updateMutation = useUpdateSystemConfig();
  const deleteMutation = useDeleteSystemConfig();
  const [editing, setEditing] = useState<SystemConfig | null>(null);
  const [showForm, setShowForm] = useState(false);

  if (isLoading) return <div className="text-center py-8 text-[#636E72]">加载中...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-[22px] font-bold">系统配置</h2>
          <p className="text-[13px] text-[#B2BEC3] mt-1">管理全局系统参数</p>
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

      <div
        className="rounded-2xl overflow-hidden"
        style={{ background: '#fff', boxShadow: '0 2px 8px rgba(108,92,231,0.08)' }}
      >
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th
                className="text-[12px] font-semibold text-[#B2BEC3] uppercase tracking-wide px-5 py-3 text-left border-b border-[#E8E8F0]"
                style={{ background: '#F8F8FE' }}
              >
                配置键
              </th>
              <th
                className="text-[12px] font-semibold text-[#B2BEC3] uppercase tracking-wide px-5 py-3 text-left border-b border-[#E8E8F0]"
                style={{ background: '#F8F8FE' }}
              >
                配置值
              </th>
              <th
                className="text-[12px] font-semibold text-[#B2BEC3] uppercase tracking-wide px-5 py-3 text-left border-b border-[#E8E8F0]"
                style={{ background: '#F8F8FE' }}
              >
                描述
              </th>
              <th
                className="text-[12px] font-semibold text-[#B2BEC3] uppercase tracking-wide px-5 py-3 text-right border-b border-[#E8E8F0]"
                style={{ background: '#F8F8FE' }}
              >
                操作
              </th>
            </tr>
          </thead>
          <tbody>
            {configs?.map((cfg: SystemConfig, idx: number) => (
              <tr key={cfg.id} className={idx % 2 === 1 ? 'bg-[#FAFAFF]' : ''}>
                <td className="px-5 py-3.5 text-[14px] font-semibold text-[#6C5CE7] border-b border-[#E8E8F0]">
                  {cfg.configKey}
                </td>
                <td className="px-5 py-3.5 text-[14px] text-[#2D3436] border-b border-[#E8E8F0]">
                  {cfg.configValue}
                </td>
                <td className="px-5 py-3.5 text-[13px] text-[#B2BEC3] border-b border-[#E8E8F0]">
                  {cfg.description || '-'}
                </td>
                <td className="px-5 py-3.5 border-b border-[#E8E8F0]">
                  <div className="flex gap-1.5 justify-end">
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
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {showForm && (
        <SystemConfigForm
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

function SystemConfigForm({
  config,
  onSave,
  onClose,
}: {
  config: SystemConfig | null;
  onSave: (dto: Partial<SystemConfig>) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState({
    configKey: config?.configKey || '',
    configValue: config?.configValue || '',
    description: config?.description || '',
  });

  return (
    <Modal title={config ? '编辑系统配置' : '新增系统配置'} onClose={onClose}>
      <FormCard title="配置信息">
        <div className="space-y-4">
          <div>
            <label className={labelCls}>配置键</label>
            <input
              placeholder="如 max_daily_sessions"
              value={form.configKey}
              onChange={(e) => setForm({ ...form, configKey: e.target.value })}
              disabled={!!config}
              className={inputCls + (config ? ' bg-[#F0F0F8] cursor-not-allowed' : '')}
            />
          </div>
          <div>
            <label className={labelCls}>配置值</label>
            <input
              placeholder="配置值"
              value={form.configValue}
              onChange={(e) => setForm({ ...form, configValue: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>描述</label>
            <input
              placeholder="可选描述"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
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

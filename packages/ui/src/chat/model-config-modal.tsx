import { useState, useEffect } from 'react';
import {
  Plus,
  Trash2,
  Pencil,
  Settings2,
  ChevronDown,
  Eye,
  EyeOff,
  Star,
} from 'lucide-react';
import { Input } from '../components/input';
import { Button } from '../components/button';

/** 用户自定义模型配置项 */
export interface UserModelConfigItem {
  localId: string;
  name: string;
  provider: string;
  model_id: string;
  base_url: string;
  api_key: string;
  isDefault?: boolean;
}

/** 支持的提供商列表 */
export const MODEL_PROVIDERS = [
  { key: 'openai', label: 'OpenAI', baseUrl: 'https://api.openai.com/v1' },
  { key: 'doubao', label: '豆包 (火山引擎)', baseUrl: 'https://ark.cn-beijing.volces.com/api/v3' },
  { key: 'moonshot', label: 'Moonshot (Kimi)', baseUrl: 'https://api.moonshot.cn/v1' },
  { key: 'deepseek', label: 'DeepSeek', baseUrl: 'https://api.deepseek.com' },
  { key: 'minimax', label: 'MiniMax', baseUrl: 'https://api.minimax.chat/v1' },
  { key: 'qwen', label: '通义千问', baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1' },
  { key: 'anthropic', label: 'Anthropic (Claude)', baseUrl: 'https://api.anthropic.com/v1' },
  { key: 'custom', label: '自定义', baseUrl: '' },
];

export const PROVIDER_COLORS: Record<string, string> = {
  doubao: '#165DFF',
  moonshot: '#8B5CF6',
  deepseek: '#06B6D4',
  minimax: '#F59E0B',
  qwen: '#10B981',
  openai: '#10A37F',
  anthropic: '#CC785C',
  custom: '#6C6F7D',
};

/* ── Model Config Modal — centered dialog for CRUD ── */
export interface ModelConfigModalProps {
  userModelConfigs: UserModelConfigItem[];
  onSave?: (model: Omit<UserModelConfigItem, 'localId'> & { localId?: string }) => void;
  onDelete?: (localId: string) => void;
  onSetDefault?: (localId: string) => void;
  onClose: () => void;
}

interface FormState {
  localId?: string;
  name: string;
  provider: string;
  model_id: string;
  base_url: string;
  api_key: string;
  showKey?: boolean;
}

export function ModelConfigModal({
  userModelConfigs,
  onSave,
  onDelete,
  onSetDefault,
  onClose,
}: ModelConfigModalProps) {
  const [editingId, setEditingId] = useState<string | null>(null); // null=closed, ''=new, localId=edit
  const [form, setForm] = useState<FormState>({
    name: '',
    provider: 'openai',
    model_id: '',
    base_url: MODEL_PROVIDERS[0].baseUrl,
    api_key: '',
    showKey: false,
  });

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const startAdd = () => {
    setEditingId('');
    setForm({
      name: '',
      provider: 'openai',
      model_id: '',
      base_url: MODEL_PROVIDERS[0].baseUrl,
      api_key: '',
      showKey: false,
    });
  };

  const startEdit = (m: UserModelConfigItem) => {
    setEditingId(m.localId);
    setForm({
      localId: m.localId,
      name: m.name,
      provider: m.provider,
      model_id: m.model_id,
      base_url: m.base_url,
      api_key: '',
      showKey: false,
    });
  };

  const handleSave = () => {
    if (!form.name || !form.model_id || !onSave) return;
    if (!editingId && !form.api_key) return;
    onSave({
      localId: editingId || undefined,
      name: form.name,
      provider: form.provider,
      model_id: form.model_id,
      base_url: form.base_url,
      api_key: form.api_key,
    });
    setEditingId(null);
    setForm({
      name: '',
      provider: 'openai',
      model_id: '',
      base_url: MODEL_PROVIDERS[0].baseUrl,
      api_key: '',
      showKey: false,
    });
  };

  const handleProviderChange = (key: string) => {
    const p = MODEL_PROVIDERS.find((x) => x.key === key);
    setForm((f) => ({ ...f, provider: key, base_url: p?.baseUrl || f.base_url }));
  };

  return (
    <div className="model-config-overlay" onClick={onClose}>
      <div className="model-config-dialog" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-4 border-b"
          style={{ borderColor: 'oklch(0 0 0 / 0.06)' }}
        >
          <div className="flex items-center gap-2">
            <Settings2 className="h-4 w-4" style={{ color: 'oklch(0.58 0.22 265)' }} />
            <span className="text-sm font-semibold text-foreground">我的模型配置</span>
          </div>
          <button
            onClick={onClose}
            className="flex items-center justify-center w-6 h-6 rounded-md cursor-pointer transition-colors"
            style={{ color: 'oklch(0.545 0.030 266)' }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'oklch(0 0 0 / 0.04)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = '')}
          >
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="px-5 py-4 max-h-[60vh] overflow-y-auto">
          {/* Model list */}
          {userModelConfigs.length === 0 && editingId === null && (
            <div className="py-8 text-center text-xs" style={{ color: 'oklch(0.545 0.030 266)' }}>
              暂无配置，点击下方添加
            </div>
          )}
          {userModelConfigs.map((m) => {
            const color = PROVIDER_COLORS[m.provider] || '#6C6F7D';
            return (
              <div key={m.localId} className="model-config-item">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: color }}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-medium truncate text-foreground">{m.name}</span>
                    {m.isDefault && (
                      <span
                        className="shrink-0 text-[10px] px-1.5 py-0.5 rounded-full font-medium"
                        style={{
                          background: 'oklch(0.58 0.22 265 / 0.1)',
                          color: 'oklch(0.58 0.22 265)',
                        }}
                      >
                        默认
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] truncate" style={{ color: 'oklch(0.545 0.030 266)' }}>
                    {m.model_id}
                  </div>
                </div>
                {!m.isDefault && onSetDefault && (
                  <button
                    onClick={() => onSetDefault(m.localId)}
                    className="model-config-action-btn"
                    title="设为默认"
                  >
                    <Star className="h-3 w-3" />
                  </button>
                )}
                <button
                  onClick={() => startEdit(m)}
                  className="model-config-action-btn"
                  title="编辑"
                >
                  <Pencil className="h-3 w-3" />
                </button>
                {onDelete && (
                  <button
                    onClick={() => onDelete(m.localId)}
                    className="model-config-action-btn model-config-delete-btn"
                    title="删除"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}

          {/* Add/Edit form */}
          {editingId !== null && (
            <ModelConfigForm
              editingId={editingId}
              form={form}
              onFormChange={setForm}
              onProviderChange={handleProviderChange}
              onSave={handleSave}
              onCancel={() => setEditingId(null)}
            />
          )}
        </div>

        {/* Footer with add button */}
        {editingId === null && onSave && (
          <div className="px-5 py-3 border-t" style={{ borderColor: 'oklch(0 0 0 / 0.06)' }}>
            <button
              onClick={startAdd}
              className="w-full py-2.5 flex items-center justify-center gap-1.5 text-xs font-medium cursor-pointer rounded-lg transition-colors"
              style={{
                color: 'oklch(0.58 0.22 265)',
                background: 'oklch(0.58 0.22 265 / 0.06)',
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.background = 'oklch(0.58 0.22 265 / 0.10)')
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.background = 'oklch(0.58 0.22 265 / 0.06)')
              }
            >
              <Plus className="h-3.5 w-3.5" /> 添加我的模型
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Model Config Form — inline form for add/edit ── */
export interface ModelConfigFormProps {
  editingId: string | null; // ''=new, localId=edit
  form: FormState;
  onFormChange: (form: FormState) => void;
  onProviderChange: (key: string) => void;
  onSave: () => void;
  onCancel: () => void;
}

export function ModelConfigForm({
  editingId,
  form,
  onFormChange,
  onProviderChange,
  onSave,
  onCancel,
}: ModelConfigFormProps) {
  return (
    <div className="model-config-form mt-3">
      <div className="text-sm font-semibold text-foreground mb-3">
        {editingId ? '编辑模型' : '添加模型'}
      </div>

      <label className="model-config-label">
        <span>模型名称</span>
        <Input
          value={form.name}
          onChange={(e) => onFormChange({ ...form, name: e.target.value })}
          placeholder="如：GPT-4o"
          className="h-8 text-sm"
        />
      </label>

      <label className="model-config-label">
        <span>服务商</span>
        <select
          value={form.provider}
          onChange={(e) => onProviderChange(e.target.value)}
          className="model-config-select"
        >
          {MODEL_PROVIDERS.map((p) => (
            <option key={p.key} value={p.key}>
              {p.label}
            </option>
          ))}
        </select>
      </label>

      <label className="model-config-label">
        <span>模型 ID</span>
        <Input
          value={form.model_id}
          onChange={(e) => onFormChange({ ...form, model_id: e.target.value })}
          placeholder="如：gpt-4o、claude-3-opus"
          className="h-8 text-sm"
        />
      </label>

      <label className="model-config-label">
        <span>API 地址</span>
        <Input
          value={form.base_url}
          onChange={(e) => onFormChange({ ...form, base_url: e.target.value })}
          placeholder="如：https://api.openai.com/v1"
          className="h-8 text-sm"
        />
      </label>

      <label className="model-config-label">
        <span>API Key</span>
        <div className="relative w-full">
          <Input
            type={form.showKey ? 'text' : 'password'}
            value={form.api_key}
            onChange={(e) => onFormChange({ ...form, api_key: e.target.value })}
            placeholder={editingId ? '不修改请留空' : 'sk-... 或其他格式的密钥'}
            className="h-8 text-sm pr-8"
          />
          <button
            type="button"
            onClick={() => onFormChange({ ...form, showKey: !form.showKey })}
            className="absolute right-2 top-1/2 -translate-y-1/2"
            style={{ color: 'oklch(0.545 0.030 266)' }}
          >
            {form.showKey ? (
              <EyeOff className="h-3.5 w-3.5" />
            ) : (
              <Eye className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </label>

      <div className="flex gap-2 pt-2">
        <Button
          size="sm"
          className="flex-1 h-8 text-sm"
          onClick={onSave}
          disabled={!form.name || !form.model_id || (!editingId && !form.api_key)}
        >
          保存
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="flex-1 h-8 text-sm"
          onClick={onCancel}
        >
          取消
        </Button>
      </div>
    </div>
  );
}

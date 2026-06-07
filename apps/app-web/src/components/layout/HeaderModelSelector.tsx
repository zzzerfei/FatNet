import { useState } from 'react';
import { ChevronDown, Plus } from 'lucide-react';
import { Popover, PopoverTrigger, PopoverContent } from '@fatnet/ui';
import { ModelConfigModal, PROVIDER_COLORS } from '@fatnet/ui';
import type { UserModelConfigItem } from '@fatnet/ui';
import { useGlobalModel } from '../../contexts/GlobalModelContext';
import { useAuth } from '@fatnet/auth';
import { useUserModelConfigs } from '../../features/user-center/hooks/useUserModelConfigs';
import type { ModelItem } from '@fatnet/shared-schemas';

export function HeaderModelSelector() {
  const { isLoggedIn } = useAuth();
  const {
    selectedModelId,
    setSelectedModelId,
    systemModels,
    personalModels,
    models,
    refreshModels,
    selectorOpen,
    openSelector,
    closeSelector,
  } = useGlobalModel();

  const [configModalOpen, setConfigModalOpen] = useState(false);

  const {
    configs: userModelConfigList,
    createConfig,
    updateConfig,
    deleteConfig,
    setDefaultConfig,
  } = useUserModelConfigs();

  // 未登录不显示
  if (!isLoggedIn) return null;

  const selectedModel = models.find((m) => m.id === selectedModelId);
  const selectedColor = selectedModel
    ? PROVIDER_COLORS[selectedModel.provider] || '#6C6F7D'
    : '#6C6F7D';

  const userModelConfigs: UserModelConfigItem[] = userModelConfigList.map((c) => ({
    localId: c.id,
    name: c.label || c.modelName,
    provider: c.provider,
    model_id: c.modelName,
    base_url: c.baseUrl,
    api_key: c.apiKeyMasked,
    isDefault: c.isDefault,
  }));

  const handleSaveUserModel = (
    model: Omit<UserModelConfigItem, 'localId'> & { localId?: string },
  ) => {
    if (model.localId) {
      updateConfig({
        id: model.localId,
        input: {
          provider: model.provider,
          baseUrl: model.base_url,
          modelName: model.model_id,
          label: model.name,
          ...(model.api_key && !model.api_key.includes('***') ? { apiKey: model.api_key } : {}),
        },
      });
    } else {
      createConfig({
        provider: model.provider,
        baseUrl: model.base_url,
        modelName: model.model_id,
        label: model.name,
        apiKey: model.api_key,
      });
    }
    refreshModels();
  };

  return (
    <>
      <Popover
        open={selectorOpen}
        onOpenChange={(open) => {
          if (open) openSelector();
          else closeSelector();
        }}
      >
        <PopoverTrigger asChild>
          <button className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer hover:bg-accent">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: selectedColor }}
            />
            <span className="max-w-[120px] truncate text-foreground">
              {selectedModel?.displayName || selectedModel?.modelName || '选择模型'}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-[280px] p-0 rounded-xl overflow-hidden">
          <ModelSelectorDropdown
            systemModels={systemModels}
            personalModels={personalModels}
            selectedModelId={selectedModelId}
            onSelectModel={setSelectedModelId}
            onOpenConfig={() => setConfigModalOpen(true)}
          />
        </PopoverContent>
      </Popover>

      {configModalOpen && (
        <ModelConfigModal
          userModelConfigs={userModelConfigs}
          onSave={handleSaveUserModel}
          onDelete={(localId) => {
            deleteConfig(localId);
            refreshModels();
          }}
          onSetDefault={(localId) => {
            setDefaultConfig(localId);
            refreshModels();
          }}
          onClose={() => setConfigModalOpen(false)}
        />
      )}
    </>
  );
}

/* ── 内部下拉框组件 ── */
interface ModelSelectorDropdownProps {
  systemModels: ModelItem[];
  personalModels: ModelItem[];
  selectedModelId: string | null;
  onSelectModel: (id: string) => void;
  onOpenConfig: () => void;
}

function ModelSelectorDropdown({
  systemModels,
  personalModels,
  selectedModelId,
  onSelectModel,
  onOpenConfig,
}: ModelSelectorDropdownProps) {
  const [activeTab, setActiveTab] = useState<'personal' | 'system'>(
    personalModels.length > 0 ? 'personal' : 'system',
  );

  return (
    <div>
      {/* Tabs */}
      <div className="flex border-b" style={{ borderColor: 'oklch(0 0 0 / 0.06)' }}>
        <button
          className={`flex-1 py-2.5 text-xs font-medium cursor-pointer transition-colors ${
            activeTab === 'personal' ? 'text-foreground border-b-2' : 'text-muted-foreground'
          }`}
          style={activeTab === 'personal' ? { borderBottomColor: 'oklch(0.58 0.22 265)' } : {}}
          onClick={() => setActiveTab('personal')}
        >
          我的配置
        </button>
        <button
          className={`flex-1 py-2.5 text-xs font-medium cursor-pointer transition-colors ${
            activeTab === 'system' ? 'text-foreground border-b-2' : 'text-muted-foreground'
          }`}
          style={activeTab === 'system' ? { borderBottomColor: 'oklch(0.58 0.22 265)' } : {}}
          onClick={() => setActiveTab('system')}
        >
          系统配置
        </button>
      </div>

      {/* Model list */}
      <div className="max-h-[240px] overflow-y-auto py-1">
        {activeTab === 'personal' && (
          <>
            {personalModels.length === 0 ? (
              <div className="py-6 text-center text-xs text-muted-foreground">
                暂无配置，点击下方添加
              </div>
            ) : (
              personalModels.map((m) => (
                <ModelItemRow
                  key={m.id}
                  model={m}
                  isSelected={m.id === selectedModelId}
                  onSelect={onSelectModel}
                />
              ))
            )}
          </>
        )}
        {activeTab === 'system' &&
          systemModels.map((m) => (
            <ModelItemRow
              key={m.id}
              model={m}
              isSelected={m.id === selectedModelId}
              onSelect={onSelectModel}
            />
          ))}
      </div>

      {/* Footer: add button (only in personal tab) */}
      {activeTab === 'personal' && (
        <div className="px-3 py-2 border-t" style={{ borderColor: 'oklch(0 0 0 / 0.06)' }}>
          <button
            onClick={onOpenConfig}
            className="w-full py-2 flex items-center justify-center gap-1.5 text-xs font-medium cursor-pointer rounded-lg transition-colors"
            style={{
              color: 'oklch(0.58 0.22 265)',
              background: 'oklch(0.58 0.22 265 / 0.06)',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'oklch(0.58 0.22 265 / 0.10)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'oklch(0.58 0.22 265 / 0.06)')}
          >
            <Plus className="h-3.5 w-3.5" /> 添加我的模型
          </button>
        </div>
      )}
    </div>
  );
}

/* ── 模型项行 ── */
function ModelItemRow({
  model,
  isSelected,
  onSelect,
}: {
  model: ModelItem;
  isSelected: boolean;
  onSelect: (id: string) => void;
}) {
  const color = PROVIDER_COLORS[model.provider] || '#6C6F7D';

  return (
    <button
      className="w-full flex items-center gap-2.5 px-3 py-2 text-left cursor-pointer transition-colors hover:bg-accent"
      onClick={() => onSelect(model.id)}
    >
      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-medium truncate text-foreground">
            {model.displayName || model.modelName}
          </span>
          {model.isDefault && (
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
        <div className="text-[10px] truncate text-muted-foreground">{model.modelName}</div>
      </div>
      {isSelected && (
        <span className="shrink-0 text-xs font-medium" style={{ color: 'oklch(0.58 0.22 265)' }}>
          ✓
        </span>
      )}
    </button>
  );
}

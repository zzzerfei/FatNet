import { useState } from 'react';
import { ProfileSection } from '../features/user-center/components/ProfileSection';
import { ModelConfigModal, PROVIDER_COLORS } from '@fatnet/ui';
import type { UserModelConfigItem } from '@fatnet/ui';
import { StatsDashboard } from '../features/user-center/components/StatsDashboard';
import { DeleteAccountDialog } from '../features/user-center/components/DeleteAccountDialog';
import { useUserModelConfigs } from '../features/user-center/hooks/useUserModelConfigs';
import { LoadingSkeleton, EmptyState } from '@fatnet/ui';

export function UserCenterPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const { configs, isLoading, createConfig, updateConfig, deleteConfig, setDefaultConfig } =
    useUserModelConfigs();

  const userModelConfigs: UserModelConfigItem[] = configs.map((c) => ({
    localId: c.id,
    name: c.label || c.modelName,
    provider: c.provider,
    model_id: c.modelName,
    base_url: c.baseUrl,
    api_key: c.apiKeyMasked,
    isDefault: c.isDefault,
  }));

  const handleSave = (model: Omit<UserModelConfigItem, 'localId'> & { localId?: string }) => {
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
  };

  return (
    <div className="max-w-2xl mx-auto px-6 py-8 space-y-6">
      <h1 className="text-2xl font-heading font-bold gradient-text">个人中心</h1>

      <ProfileSection />

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-muted-foreground">
            模型配置 ({configs.length}/10)
          </h2>
          <button
            onClick={() => setModalOpen(true)}
            className="rounded-lg bg-primary px-3 py-1 text-xs font-medium text-primary-foreground hover:opacity-90 transition-opacity cursor-pointer"
          >
            + 管理
          </button>
        </div>
        {isLoading ? (
          <LoadingSkeleton lines={3} />
        ) : configs.length === 0 ? (
          <EmptyState title="暂无模型配置" description="点击管理按钮配置 AI 模型" />
        ) : (
          <div className="rounded-xl border border-border bg-card p-4 space-y-2">
            {configs.map((config) => {
              const color = PROVIDER_COLORS[config.provider] || '#6C6F7D';
              return (
                <div
                  key={config.id}
                  className="flex items-center gap-2.5 rounded-lg bg-muted/50 px-4 py-3"
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: color }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-medium text-foreground">
                        {config.label || config.modelName}
                      </span>
                      {config.isDefault && (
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
                      {!config.isActive && <span className="text-xs text-destructive">已禁用</span>}
                    </div>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">
                      {config.modelName} · {config.apiKeyMasked}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <StatsDashboard />

      <DeleteAccountDialog />

      {modalOpen && (
        <ModelConfigModal
          userModelConfigs={userModelConfigs}
          onSave={handleSave}
          onDelete={(localId) => deleteConfig(localId)}
          onSetDefault={(localId) => setDefaultConfig(localId)}
          onClose={() => setModalOpen(false)}
        />
      )}
    </div>
  );
}

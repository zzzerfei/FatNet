import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  type ReactNode,
} from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchAvailableModels } from '@fatnet/chat-engine';
import type { ModelItem, AvailableModels } from '@fatnet/shared-schemas';

interface GlobalModelState {
  selectedModelId: string | null;
  models: ModelItem[];
  defaultModelId: string | null;
  systemModels: ModelItem[];
  personalModels: ModelItem[];
  isLoading: boolean;
  selectorOpen: boolean;
}

interface GlobalModelActions {
  setSelectedModelId: (id: string | null) => void;
  openSelector: () => void;
  closeSelector: () => void;
  refreshModels: () => void;
}

type GlobalModelContextType = GlobalModelState & GlobalModelActions;

const GlobalModelContext = createContext<GlobalModelContextType | null>(null);

export function GlobalModelProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null);
  const [selectorOpen, setSelectorOpen] = useState(false);

  const { data: modelsData, isLoading } = useQuery<AvailableModels>({
    queryKey: ['availableModels'],
    queryFn: fetchAvailableModels,
    staleTime: 5 * 60_000,
  });

  const systemModels = modelsData?.system ?? [];
  const personalModels = modelsData?.personal ?? [];
  const models = useMemo(
    () => [...personalModels, ...systemModels],
    [personalModels, systemModels],
  );

  // 自动选中默认模型
  const defaultModelId = useMemo(() => {
    const defaultModel = personalModels.find((m) => m.isDefault);
    if (defaultModel) return defaultModel.id;
    if (personalModels.length > 0) return personalModels[0].id;
    if (systemModels.length > 0) return systemModels[0].id;
    return null;
  }, [personalModels, systemModels]);

  useEffect(() => {
    if (selectedModelId) return;
    if (defaultModelId) {
      setSelectedModelId(defaultModelId);
    }
  }, [defaultModelId, selectedModelId]);

  const openSelector = useCallback(() => setSelectorOpen(true), []);
  const closeSelector = useCallback(() => setSelectorOpen(false), []);
  const refreshModels = useCallback(
    () => queryClient.invalidateQueries({ queryKey: ['availableModels'] }),
    [queryClient],
  );

  const value = useMemo<GlobalModelContextType>(
    () => ({
      selectedModelId,
      models,
      defaultModelId,
      systemModels,
      personalModels,
      isLoading,
      selectorOpen,
      setSelectedModelId,
      openSelector,
      closeSelector,
      refreshModels,
    }),
    [
      selectedModelId,
      models,
      defaultModelId,
      systemModels,
      personalModels,
      isLoading,
      selectorOpen,
      openSelector,
      closeSelector,
      refreshModels,
    ],
  );

  return <GlobalModelContext.Provider value={value}>{children}</GlobalModelContext.Provider>;
}

export function useGlobalModel(): GlobalModelContextType {
  const ctx = useContext(GlobalModelContext);
  if (!ctx) {
    throw new Error('useGlobalModel must be used within GlobalModelProvider');
  }
  return ctx;
}

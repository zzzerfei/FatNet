import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  ModelConfig,
  CreateModelInput,
  UpdateModelInput,
} from "@fatnet/shared-schemas";
import {
  fetchModelList,
  createModel,
  updateModel,
  deleteModel,
} from "../api/modelApi";

export function useModelList() {
  return useQuery<{ items: ModelConfig[] }>({
    queryKey: ["models"],
    queryFn: () => fetchModelList(),
    placeholderData: (prev) => prev,
  });
}

export function useCreateModel() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateModelInput) => createModel(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["models"] });
    },
  });
}

export function useUpdateModel() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateModelInput }) =>
      updateModel(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["models"] });
    },
  });
}

export function useDeleteModel() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteModel(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["models"] });
    },
  });
}
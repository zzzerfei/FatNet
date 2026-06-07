import { useQuery } from "@tanstack/react-query";
import type { ModelPublic } from "@fatnet/shared-schemas";
import { fetchActiveModels } from "../api/modelApi";

export function useActiveModels() {
  return useQuery<ModelPublic[]>({
    queryKey: ["models", "active"],
    queryFn: fetchActiveModels,
    staleTime: 60_000,
  });
}
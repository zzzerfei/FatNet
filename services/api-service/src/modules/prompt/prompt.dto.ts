import { z } from "zod";
import { createPromptSchema, updatePromptSchema } from "@fatnet/shared-schemas";

export const createPromptDto = createPromptSchema;

export const updatePromptDto = updatePromptSchema;

export const queryPromptDto = z.object({
  page: z.coerce.number().min(1).default(1),
  pageSize: z.coerce.number().min(1).max(100).default(20),
  search: z.string().optional(),
  category: z.string().optional(),
});

export type CreatePromptDto = z.infer<typeof createPromptDto>;
export type UpdatePromptDto = z.infer<typeof updatePromptDto>;
export type QueryPromptDto = z.infer<typeof queryPromptDto>;
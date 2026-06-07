import { z } from "zod";
import { createModelSchema, updateModelSchema } from "@fatnet/shared-schemas";

export const createModelDto = createModelSchema;

export const updateModelDto = updateModelSchema;

export type CreateModelDto = z.infer<typeof createModelDto>;
export type UpdateModelDto = z.infer<typeof updateModelDto>;
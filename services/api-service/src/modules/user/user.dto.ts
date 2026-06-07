import { z } from 'zod';
import {
  createUserModelConfigSchema,
  updateUserModelConfigSchema,
  updateProfileSchema,
} from '@fatnet/shared-schemas';

export const createUserModelConfigDto = createUserModelConfigSchema;

export const updateUserModelConfigDto = updateUserModelConfigSchema;

export const updateProfileDto = updateProfileSchema;

export type CreateUserModelConfigDto = z.infer<typeof createUserModelConfigDto>;
export type UpdateUserModelConfigDto = z.infer<typeof updateUserModelConfigDto>;
export type UpdateProfileDto = z.infer<typeof updateProfileDto>;
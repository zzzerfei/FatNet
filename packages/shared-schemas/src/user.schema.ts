import { z } from 'zod';

export const userSchema = z.object({
  id: z.string().uuid(),
  provider: z.string(),
  providerId: z.string(),
  email: z.string().email(),
  name: z.string(),
  avatarUrl: z.string().url(),
  role: z.string(),
  status: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type User = z.infer<typeof userSchema>;

export const userPublicSchema = userSchema.omit({
  provider: true,
  providerId: true,
  createdAt: true,
  updatedAt: true,
});

export type UserPublic = z.infer<typeof userPublicSchema>;

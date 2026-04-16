import { z } from 'zod';

const passwordRules = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
  .regex(/[0-9]/, 'Must contain at least one number');

export const createUserSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters').trim().toLowerCase(),
  password: passwordRules,
  workspaceIds: z
    .array(z.string().min(1))
    .min(1, 'Select at least one workspace'),
});

export const updateUserSchema = z
  .object({
    id: z.string().min(1, 'User ID is required'),
    username: z.string().min(3, 'Username must be at least 3 characters').trim().toLowerCase().optional(),
    password: passwordRules.optional(),
    workspaceIds: z.array(z.string().min(1)).min(1).optional(),
  })
  .refine((data) => data.username || data.password || (data.workspaceIds && data.workspaceIds.length > 0), {
    message: 'Provide at least one field to update',
  });

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;

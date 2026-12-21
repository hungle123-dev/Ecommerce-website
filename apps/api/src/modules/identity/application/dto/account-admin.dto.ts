import { z } from 'zod';

export const lockAccountSchema = z.object({
  reason: z.string().trim().min(1).max(500),
});

export type LockAccountInput = z.infer<typeof lockAccountSchema>;

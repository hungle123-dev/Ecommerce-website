import { z } from 'zod';
import type { Account } from '../../domain/model/account/account.js';

const email = z.string().trim().toLowerCase().pipe(z.email().max(254));

export const registerSchema = z.object({
  email,
  password: z.string().min(8).max(128),
  fullName: z.string().trim().min(1).max(100),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1).max(128),
});

export const verifyEmailSchema = z.object({
  token: z.string().min(1).max(200),
});

export const resendVerificationSchema = z.object({ email });

export const sessionUserSchema = z
  .object({
    id: z.uuid(),
    email: z.string(),
    emailVerified: z.boolean(),
    fullName: z.string(),
    permissions: z.array(z.string()),
  })
  .meta({ id: 'SessionUser' });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type SessionUser = z.infer<typeof sessionUserSchema>;

export const toSessionUser = (account: Account): SessionUser => ({
  id: account.id,
  email: account.email,
  emailVerified: account.emailVerifiedAt !== null,
  fullName: account.fullName,
  permissions: account.permissions,
});

import 'dotenv/config'

import { z } from 'zod'
export const env = z
  .object({
    DATABASE_URL: z.url().refine((value) => /^postgres(ql)?:/.test(value)),
    PORT: z.coerce.number().int().min(1).max(65535).default(3101),
  })
  .parse(process.env)

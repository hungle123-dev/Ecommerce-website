import 'server-only'

import { createApiClient } from '@repo/api-client'
export const api = createApiClient(process.env.API_URL ?? 'http://127.0.0.1:3101')

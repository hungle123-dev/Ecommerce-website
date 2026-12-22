import createClient, { type Client } from 'openapi-fetch'

import type { components, paths } from './schema'

export type { components, paths }
export type ApiClient = Client<paths>
export type CategoryNode = components['schemas']['CategoryNodeDto']

export const createApiClient = (baseUrl: string): ApiClient =>
  createClient<paths>({ baseUrl, cache: 'no-store' })

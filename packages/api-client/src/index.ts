import createClient, { type Client } from 'openapi-fetch'

import type { components, paths } from './schema'

export type { components, paths }
export type ApiClient = Client<paths>
export type CategoryNode = components['schemas']['CategoryNodeDto']
export type Account = components['schemas']['AccountDto']
export type Profile = components['schemas']['ProfileDto']
export type Address = components['schemas']['AddressDto']
export type Problem = components['schemas']['ProblemDto']
export type AdminCategory = components['schemas']['AdminCategoryDto']
export type AdminProductSummary = components['schemas']['AdminProductSummaryDto']
export type AdminProduct = components['schemas']['AdminProductDetailDto']
export type AdminColorway = components['schemas']['AdminColorwayDto']
export type AdminSku = components['schemas']['AdminSkuDto']

export const createApiClient = (baseUrl: string, headers?: Record<string, string>): ApiClient =>
  createClient<paths>({ baseUrl, cache: 'no-store', headers })

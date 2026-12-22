import createClient from 'openapi-fetch'
import type { components, paths } from './schema'
export type { components, paths }
export type User = components['schemas']['UserResponseDto']
export type UserInput = components['schemas']['CreateUserDto']
export const createApiClient = (baseUrl: string) =>
  createClient<paths>({ baseUrl, cache: 'no-store' })

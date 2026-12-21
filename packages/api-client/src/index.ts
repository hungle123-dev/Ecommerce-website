import createClient, { type ClientOptions } from 'openapi-fetch';
import type { components, paths } from './generated/schema';

type Schemas = components['schemas'];

export type CategoryNode = Schemas['CategoryNode'];
export type SessionUser = Schemas['SessionUser'];
export type Profile = Schemas['Profile'];
export type Address = Schemas['Address'];
export type Problem = Schemas['Problem'];

export const createApiClient = (options: ClientOptions) =>
  createClient<paths>(options);

import createClient, { type ClientOptions } from 'openapi-fetch';
import type { components, paths } from './generated/schema';

export type CategoryNode = components['schemas']['CategoryNode'];
export type Problem = components['schemas']['Problem'];

export const createApiClient = (options: ClientOptions) =>
  createClient<paths>(options);

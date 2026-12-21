import { authHeaders } from '@/lib/auth/get-session';
import { readApi, serverApi } from '@/lib/http/server-api';

export async function getProfile() {
  return readApi(serverApi.GET('/me', { headers: await authHeaders() }));
}

export async function getAddresses() {
  const { items } = await readApi(
    serverApi.GET('/me/addresses', { headers: await authHeaders() }),
  );
  return items;
}

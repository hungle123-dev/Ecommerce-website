import { connection } from 'next/server';
import { cache } from 'react';
import { readApi, serverApi } from '@/lib/http/server-api';

/** Header và trang cùng cần cây danh mục, cache() giúp mỗi request chỉ gọi API một lần. */
export const getCategoryTree = cache(async () => {
  await connection(); // Đọc theo từng request, không gọi API lúc build.
  const { items } = await readApi(serverApi.GET('/categories/tree'));
  return items;
});

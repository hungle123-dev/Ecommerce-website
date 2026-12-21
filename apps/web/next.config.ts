import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Package nội bộ xuất thẳng TypeScript, chưa build sẵn.
  transpilePackages: ['@strideshop/api-client'],
  // Trình duyệt gọi API cùng origin, nên cookie phiên và kiểm tra Origin hoạt động như production sau Nginx.
  async rewrites() {
    const api = process.env.API_INTERNAL_URL ?? 'http://localhost:3001/api/v1';
    return [{ source: '/api/v1/:path*', destination: `${api}/:path*` }];
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;

# StrideShop

Cửa hàng giày và thời trang thể thao. Next.js, NestJS, PostgreSQL, Prisma.

**Hiện trạng** — Xong khung M07. Chưa có database và nghiệp vụ.

## Chạy local

Cần Node.js 24 (từ 24.15) và pnpm 10.

1. `pnpm install`
2. Sao chép `apps/api/.env.example` thành `apps/api/.env`, và `apps/web/.env.example` thành `apps/web/.env.local`.
3. `pnpm dev`, rồi mở http://localhost:3000. API ở http://localhost:3001/api/v1/health.

**Khi cổng đang bận** — Đổi `PORT` trong `apps/api/.env` và `API_INTERNAL_URL` trong `apps/web/.env.local` cho khớp. Cổng của web đặt khi chạy: `pnpm dev:web --port 3100`.

## Lệnh kiểm tra

| Lệnh             | Việc                  |
| ---------------- | --------------------- |
| `pnpm lint`      | Lint cả hai ứng dụng  |
| `pnpm typecheck` | Kiểm tra kiểu         |
| `pnpm test`      | Unit test             |
| `pnpm test:e2e`  | Test API qua HTTP     |
| `pnpm build`     | Build cả hai ứng dụng |
| `pnpm format`    | Định dạng code        |

## Cấu trúc

- `apps/web` — Next.js App Router
- `apps/api` — NestJS (ESM), prefix `/api/v1`

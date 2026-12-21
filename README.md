# StrideShop

Cửa hàng giày và thời trang thể thao. Next.js, NestJS, PostgreSQL, Prisma.

**Hiện trạng** — Xong M07 đến M10: khung dự án, database và dữ liệu mẫu, nền API, nền giao diện với danh mục đọc từ database. Chưa có nghiệp vụ.

## Chạy local

Cần Node.js 24 (từ 24.15), pnpm 10 và Docker.

1. `pnpm install`
2. Sao chép `apps/api/.env.example` thành `apps/api/.env`, và `apps/web/.env.example` thành `apps/web/.env.local`.
3. `docker compose up -d --wait` để bật PostgreSQL (cổng 5440) và Redis (cổng 6390).
4. `pnpm db:migrate`, rồi `pnpm db:seed`. Chạy lại seed không ghi đè dữ liệu đã có.
5. `pnpm dev`, rồi mở http://localhost:3000. API ở http://localhost:3001/api/v1/health, tài liệu API ở http://localhost:3001/api/v1/docs.

**Khi cổng đang bận** — Đổi `PORT` trong `apps/api/.env` và `API_INTERNAL_URL` trong `apps/web/.env.local` cho khớp. Cổng của web đặt khi chạy: `pnpm dev:web --port 3100`.

## Lệnh kiểm tra

| Lệnh                    | Việc                                 |
| ----------------------- | ------------------------------------ |
| `pnpm lint`             | Lint cả hai ứng dụng                 |
| `pnpm typecheck`        | Kiểm tra kiểu                        |
| `pnpm test`             | Unit test                            |
| `pnpm test:e2e`         | Test API qua HTTP                    |
| `pnpm test:integration` | Test trên PostgreSQL tạm, cần Docker |
| `pnpm api:generate`     | Sinh lại API client khi API đổi      |
| `pnpm build`            | Build cả hai ứng dụng                |
| `pnpm format`           | Định dạng code                       |

## Cấu trúc

- `apps/web` — Next.js App Router
- `apps/api` — NestJS (ESM), prefix `/api/v1`
- `packages/api-client` — Kiểu và client sinh từ OpenAPI, không sửa tay

### `apps/api/src`

Cấu trúc theo cách của dự án YBA: mỗi module nghiệp vụ là một lục giác trong `modules/<tên>/`. Test đơn vị nằm cạnh file nguồn, test tích hợp nằm trong `test/` của từng module, e2e nằm trong `apps/api/test/`.

```text
src/
├── main.ts · app.module.ts · configure-app.ts
├── permission-catalog.ts   gom mã quyền của mọi module, seed vai trò đọc từ đây
├── config/                 kiểm tra biến môi trường
├── health/                 liveness và readiness
├── shared/                 dùng chung, không biết module nào
│   ├── auth/ http/         kiểu người dùng; decorator, lỗi, filter, middleware, pipe, OpenAPI
│   └── persistence/ redis/ mail/ logging/ audit/   kết nối và dịch vụ kỹ thuật
└── modules/<tên>/
    ├── <tên>.module.ts     nối cổng với adapter, đăng ký bộ lọc lỗi
    ├── index.ts            cổng duy nhất cho module khác và app
    ├── domain/model/<aggregate>/        TypeScript thuần, test .spec.ts cạnh file
    ├── application/
    │   ├── dto/            schema Zod và kiểu dữ liệu vào ra
    │   ├── exception/      <tên>-use-case-error.ts: mã lỗi có kiểu
    │   ├── permissions.ts  mã quyền của module
    │   ├── port/driving/   cổng vào (use case, query)
    │   ├── port/driven/    cổng ra (repository, read, mail, Redis)
    │   └── service/        cài đặt cổng vào
    ├── infrastructure/
    │   ├── adapter/        cài đặt cổng ra: Prisma, Redis, argon2, SMTP
    │   ├── exceptionhandler/   đổi lỗi của module ra mã HTTP
    │   └── restapi/{public,admin}/  controller theo người gọi
    └── test/               test tích hợp *.int.spec.ts
```

Chiều phụ thuộc đi một hướng: `infrastructure → application → domain`. `oxlint` chặn import ngược: domain không import NestJS, Prisma hay hai tầng trên, application không import `infrastructure`, Prisma, hay `shared/persistence`, `shared/redis`, `shared/mail`, `shared/audit`. Module khác chỉ import qua `index.ts`.

- Thư mục con theo aggregate (`profile/`, `address/`, `category/`) khi module có từ hai aggregate trở lên.
- `public/` là phía khách (storefront), `admin/` là nhân viên và luôn có prefix `/admin` cùng `@RequirePermission`.
- Cổng đọc (`*-read.port.ts`) cho truy vấn không đi qua aggregate, cổng `*-repository.port.ts` cho aggregate.
- Lỗi nghiệp vụ ném `<Tên>UseCaseError(code)`; bộ lọc của module đổi ra HTTP. Lỗi chưa có bộ lọc rơi vào `ProblemFilter`.

### `apps/web/src`

`app/` chỉ định tuyến (route group `(storefront)`, `(auth)`, `(account)`). Code còn lại nằm ở thư mục cùng cấp.

```text
src/
├── app/            route, layout, loading, error: mỏng, gọi sang features
├── features/<tên>/ auth, account, catalog: mỗi tính năng khép kín
│   ├── api/ components/ utils/
│   └── index.ts    cổng duy nhất cho app/ và tính năng khác
├── components/     không biết tính năng nào
│   ├── ui/         nút, ô nhập, breadcrumb, trạng thái rỗng và lỗi
│   └── layout/     header, footer (nhận nội dung qua props)
└── lib/            http/ (gọi API, useFormRequest), utils/
```

Chiều phụ thuộc `app → features → components → lib`, ESLint chặn import ngược. Tính năng khác chỉ import qua `index.ts` (`@/features/auth`), trong cùng tính năng dùng import tương đối.

## Quy ước code

- Import kiểu dùng `import type { X }` ở dòng riêng, không viết `type` trong ngoặc. Riêng API, class được tiêm qua constructor phải là import thường để NestJS tiêm được.
- Component có props thì khai báo `interface <Tên>Props`, không viết kiểu ngay tại tham số.
- `export default` chỉ cho file Next.js quy định (`page`, `layout`, `error`…). Còn lại dùng `export function` hoặc `export const`.
- Prettier tự lo nháy đơn, dấu phẩy cuối, độ rộng 80 và thứ tự class Tailwind. Chạy `pnpm format`.
- Màu giao diện dùng thang `neutral`, thông báo lỗi `red`, thành công `green`, cảnh báo `amber`.
- Comment bằng tiếng Việt, ngắn, giải thích lý do chứ không lặp lại code.

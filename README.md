# StrideShop · NestJS + Next.js

Monorepo TypeScript có một chức năng hoàn chỉnh để làm mẫu. Trang **Thành viên** đọc và ghi dữ liệu thật qua NestJS, Prisma và PostgreSQL. Bạn có thể thêm, sửa, xóa, tìm theo tên hoặc email không dấu, lọc theo vai trò và trạng thái, chuyển trang.

## Chạy trên máy cá nhân

Cài Node.js 22.12 trở lên trong nhánh 22 hoặc Node.js 24, pnpm 10.33 và Docker có Compose v2. Khởi động Docker, mở terminal tại thư mục chứa `pnpm-workspace.yaml` rồi chạy lần lượt.

```sh
pnpm install --frozen-lockfile
pnpm bootstrap
pnpm dev
```

Nếu PowerShell chặn tệp `pnpm.ps1`, dùng `pnpm.cmd` thay cho `pnpm` trong các lệnh trên.

| Dịch vụ      | Địa chỉ                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------- |
| Giao diện    | [http://127.0.0.1:3100](http://127.0.0.1:3100)                                               |
| Swagger UI   | [http://127.0.0.1:3101/docs](http://127.0.0.1:3101/docs)                                     |
| Cây danh mục | [http://127.0.0.1:3101/api/v1/categories/tree](http://127.0.0.1:3101/api/v1/categories/tree) |
| Kiểm tra API | [http://127.0.0.1:3101/api/v1/health](http://127.0.0.1:3101/api/v1/health)                   |
| PostgreSQL   | `127.0.0.1:5454`                                                                             |
| Redis        | `127.0.0.1:6390`                                                                             |
| Mailpit      | [http://127.0.0.1:8054](http://127.0.0.1:8054), SMTP `127.0.0.1:1054`                        |

`pnpm bootstrap` sao chép các tệp môi trường còn thiếu, khởi động PostgreSQL, Redis và Mailpit bằng Docker Compose, sinh Prisma Client, áp dụng migration và nạp dữ liệu mẫu (vai trò và quyền, danh mục, bộ sưu tập, Velocity 01 cùng áo, mũ và tồn kho). Lệnh giữ nguyên tệp `.env` đã có, chạy lại không tạo bản ghi trùng và không ghi đè số tồn đã đổi. Chỉ chạy trên database phát triển. Email xác minh gửi vào Mailpit. Tạo quản trị đầu tiên bằng `pnpm --filter @repo/api admin:create` sau khi đặt `ADMIN_EMAIL`, `ADMIN_PASSWORD` trong `apps/api/.env`. FE và BE chạy bằng Node.js trên máy.

Dừng hai ứng dụng bằng Ctrl+C. Chạy `pnpm db:down` để dừng PostgreSQL, Redis, Mailpit và giữ volume dữ liệu. Lần sau dùng `pnpm db:up` rồi `pnpm dev`.

## Vị trí mã nguồn

| Đường dẫn                                                                                                    | Nội dung                                          |
| ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------- |
| [apps/api/src/modules/catalog](apps/api/src/modules/catalog)                                                 | Controller, service, repository, DTO và unit test |
| [apps/api/src/infrastructure](apps/api/src/infrastructure)                                                   | Kết nối Prisma, quản lý vòng đời kết nối          |
| [apps/api/prisma](apps/api/prisma)                                                                           | Schema, migration và dữ liệu phát triển           |
| [apps/web/src/app](apps/web/src/app)                                                                         | App Router, layout, loading và trang lỗi          |
| [apps/web/src/features/catalog](apps/web/src/features/catalog)                                               | Đọc dữ liệu, menu danh mục và trang danh mục      |
| [packages/api-client](packages/api-client)                                                                   | OpenAPI, kiểu TypeScript và HTTP client           |
| [packages/shared](packages/shared)                                                                           | Hằng số và hàm thuần dùng cả hai phía             |
| [packages/typescript-config](packages/typescript-config) và [packages/eslint-config](packages/eslint-config) | Cấu hình chung                                    |
| [tests](tests)                                                                                               | Playwright cho API và trình duyệt                 |

Cách thêm module nghiệp vụ và quy ước source nằm ở `docs/12-monorepo.md` đến `docs/15-tich-hop-kiem-thu.md` (thư mục `docs/` chỉ giữ ở máy).

## Các lệnh thường dùng

| Lệnh                                       | Tác dụng                                                                        |
| ------------------------------------------ | ------------------------------------------------------------------------------- |
| `pnpm env:init`                            | Tạo `apps/api/.env` và `apps/web/.env` từ tệp mẫu nếu thiếu                     |
| `pnpm db:generate`                         | Sinh Prisma Client sau khi thay đổi schema                                      |
| `pnpm db:migrate`                          | Áp dụng các migration trong repository                                          |
| `pnpm db:seed`                             | Thêm dữ liệu mẫu còn thiếu                                                      |
| `pnpm api:generate`                        | Biên dịch API và sinh lại OpenAPI, types, client khi DTO hoặc endpoint thay đổi |
| `pnpm format`                              | Định dạng mã nguồn với Prettier                                                 |
| `pnpm lint` và `pnpm typecheck`            | Kiểm tra ESLint và TypeScript                                                   |
| `pnpm test`                                | Chạy unit test với Node test runner                                             |
| `pnpm build`                               | Build các package và hai ứng dụng                                               |
| `pnpm --filter @repo/api test:integration` | Test ràng buộc và seed trên PostgreSQL thật, tự tạo rồi xóa database tạm        |

Khi chỉnh sửa `packages/shared`, chạy lại `pnpm dev` để biên dịch dependency. Với thay đổi API, commit cả `packages/api-client/openapi.json` và `packages/api-client/src/schema.ts`. CI kiểm tra hai tệp này có khớp với backend hay không.

## Kiểm thử E2E

Giữ PostgreSQL chạy và dừng `pnpm dev` để giải phóng hai cổng ứng dụng. Playwright sẽ tự khởi động và dừng bản build. Mỗi bài kiểm thử dùng email ngẫu nhiên và dọn bản ghi đã tạo.

```sh
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

Nếu đã có Google Chrome, có thể bỏ bước tải Chromium và chạy `$env:PW_CHANNEL='chrome'` trong PowerShell trước khi kiểm thử.

## Cấu hình và phạm vi

- Dùng PostgreSQL có sẵn bằng cách chạy `pnpm env:init`, sửa `DATABASE_URL` trong `apps/api/.env`, rồi chạy `pnpm db:generate`, `pnpm db:migrate` và `pnpm dev`. Chỉ seed khi cần dữ liệu mẫu.
- Để đổi cổng API, sửa `PORT` trong `apps/api/.env`, đồng bộ `API_URL` và `NEXT_PUBLIC_DOCS_URL` trong `apps/web/.env`. Các test E2E dùng cổng mặc định.
- Các cổng chỉ mở trên loopback. Thông tin đăng nhập PostgreSQL trong Compose dùng cho phát triển cục bộ.
- **Chưa có đăng nhập hay kiểm soát quyền truy cập.** Vai trò và trạng thái là dữ liệu minh họa. Cần bổ sung xác thực và kiểm tra quyền tại API trước khi mở dịch vụ ra mạng hoặc dùng dữ liệu thật.
- Danh sách hiện tải toàn bộ để lọc và phân trang ở trình duyệt. Với dữ liệu lớn, đưa điều kiện lọc và phân trang xuống repository.

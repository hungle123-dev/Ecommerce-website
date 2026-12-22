# CLAUDE.md

StrideShop là cửa hàng online một nhà bán (giày, đồ thể thao, phụ kiện), làm portfolio. Monorepo pnpm + Turborepo: NestJS API, Next.js web, PostgreSQL qua Prisma 7. Người dùng viết tiếng Việt, trả lời bằng tiếng Việt.

## Tài liệu thiết kế

`docs/` nằm trong `.gitignore`, chỉ có trên máy của chủ repo. Đọc trước khi làm nghiệp vụ:

- `docs/02-use-cases.md`, `docs/03-business-rules.md`: mã UC và BR, tiêu chí nghiệm thu
- `docs/05-du-lieu.md`: ERD, ràng buộc, index
- `docs/07-giao-dich.md`: đặt hàng, giữ kho, thứ tự khóa, webhook, hoàn tiền
- `docs/08-api-va-phan-quyen.md`: endpoint, hợp đồng lỗi, ma trận quyền
- `docs/09-ke-hoach.md`: milestone và tiến độ, cập nhật khi xong một mốc
- `docs/12-monorepo.md` đến `docs/15-tich-hop-kiem-thu.md`: cách đặt file, phải khớp với code

Khi đổi cấu trúc source, công cụ hay lệnh, sửa luôn chương 12–15 cho khớp.

## Lệnh

```sh
pnpm install --frozen-lockfile
pnpm bootstrap          # tạo .env từ mẫu, bật PostgreSQL, Redis, Mailpit, build @repo/shared, prisma generate, migrate, seed
pnpm dev                # web 127.0.0.1:3100, API 127.0.0.1:3101, Swagger /docs
pnpm lint && pnpm typecheck && pnpm test && pnpm build
pnpm format:check      # CI chạy bước này, sửa bằng pnpm format
pnpm api:generate       # sau mọi thay đổi DTO hoặc endpoint
pnpm --filter @repo/api test:e2e   # hợp đồng HTTP của API, cần PostgreSQL và Redis, tự chọn cổng ngẫu nhiên
pnpm --filter @repo/api admin:create   # tạo quản trị đầu tiên từ ADMIN_EMAIL, ADMIN_PASSWORD
pnpm build && pnpm test:e2e   # Playwright, cần pnpm db:up và cổng 3100, 3101 trống
pnpm --filter @repo/api test:integration   # test trên PostgreSQL thật, cần pnpm db:up
pnpm format
```

- Migration mới: `pnpm --filter @repo/api exec prisma migrate dev --create-only --name <tên>`, đọc `migration.sql`, rồi `prisma migrate dev` và `pnpm db:generate`.
- PostgreSQL local ở cổng 5454, Redis ở 6390, Mailpit SMTP 1054 và giao diện http://127.0.0.1:8054 (`pnpm db:up`, `pnpm db:down`). Redis giữ phiên và bộ đếm rate limit.
- Xác thực: cookie `strideshop_session` HttpOnly, SameSite=Lax, Redis chỉ lưu bản băm token. Route cần đăng nhập gắn `@Authenticated()` (thêm mã quyền trong `PERMISSIONS` của `@repo/shared` để đòi quyền), lấy người gọi bằng `@CurrentPrincipal()`, không lấy account ID từ input. Request thay đổi dữ liệu có `Origin` lạ bị chặn (`WEB_ORIGINS`). Web gọi API có phiên bằng `getApi()`, Server Action đăng nhập chép cookie bằng `applySessionCookie()`.
- Seed tách theo module ở `apps/api/prisma/seeds/*.seed.ts`, gọi từ `prisma/seed.ts`. Dùng ID cố định và `skipDuplicates`, tồn đầu kỳ nhập bằng `StockMovement` có `operation_ref` `seed:<mã SKU>`, nên chạy lại không ghi đè tồn đã đổi. API prefix `/api/v1`.
- Trên Windows, nếu PowerShell chặn `pnpm.ps1` thì dùng `pnpm.cmd`.

## Cấu trúc

- `apps/api/src/modules/<tên>/`: module phẳng gồm `dto/`, `<tên>.controller.ts`, `<tên>.service.ts`, `<tên>.repository.ts`, `<tên>.module.ts`, `<tên>.service.spec.ts`. Chỉ thêm `domain/`, `use-cases/`, `jobs/` khi nghiệp vụ cần. `catalog` là module mẫu cho khuôn này.
- `apps/api/src/infrastructure/`: kết nối hạ tầng (`database/` có `PrismaService`). `common/`: cơ chế HTTP dùng chung (`errors/`, `logging/`, `request-context/`). `infrastructure/health/`: liveness và readiness. `config/env.ts`: kiểm tra biến môi trường bằng Zod.
- `apps/web/src/app/`: chỉ định tuyến. `features/<tên>/`: `api/get-*.ts` để đọc, `api/actions.ts` cho Server Actions, `components/`, `views/`, `schemas/`. `lib/api/client.ts` có `server-only`.
- `packages/api-client`: `openapi.json` và `src/schema.ts` sinh tự động, không sửa tay. `packages/shared`: hằng số và hàm thuần dùng cả hai phía, không chứa env, Prisma hay NestJS.

## Quy tắc code

- Controller chỉ nhận input và gọi service. Chỉ repository gọi Prisma, và chỉ chạm model của module mình. Module khác dùng service được export, không tiêm repository của nhau.
- DTO dùng class-validator kèm `@ApiProperty`. `ValidationPipe` đang chặn trường lạ. Response khai báo `select` rõ ràng, không trả kiểu Prisma ra ngoài.
- Web đọc dữ liệu ở Server Component, ghi qua Server Action, rồi `revalidatePath`. Component client không import `lib/api/client`.
- Model Prisma mới: PascalCase số ít, `@@map` sang bảng snake_case số nhiều, `@map` cho cột. CHECK viết tay trong `migration.sql`. Không sửa migration đã commit.
- Thao tác quản trị đổi dữ liệu (danh mục, giá, tồn, quyền) ghi `AuditService.record()` trong cùng `tx`. Bảng `audit_logs` chỉ thêm, trigger chặn UPDATE và DELETE. Sửa hoặc xóa bản ghi có `version` đọc `@IfMatchVersion()` (thiếu là 428, cũ là 412) và trả `ETag`.
- Tiền là VND nguyên đồng. Backend quyết định giá. Trừ hoặc giữ kho bằng `UPDATE` có điều kiện qua `tx.$executeRaw` và kiểm tra số dòng, không đọc rồi ghi. Thao tác nhiều module dùng chung một `tx` và khóa theo thứ tự ở `docs/07-giao-dich.md`.
- Prettier: không chấm phẩy, nháy đơn, 100 ký tự, LF (`.gitattributes` ép LF cả trên Windows). UI tiếng Việt.

## Hợp đồng lỗi và request ID

- Mọi lỗi trả `application/problem+json` (RFC 9457): `type`, `title`, `status`, `detail`, `instance`, `code` ổn định, `requestId`, và `errors[{ field, message }]` với lỗi input. Bộ lọc toàn cục ở `common/errors/`. Không lộ stack, SQL, token. Lỗi lạ thành 500 `INTERNAL_ERROR`, chi tiết chỉ vào log.
- Service ném `ApiException(status, code, detail?)`, không ném `HttpException` của Nest. Mã mặc định theo mã HTTP ở `common/errors/error-codes.ts`, mã riêng của nghiệp vụ (vd `EMAIL_ALREADY_USED`) viết hoa, ổn định, web đọc `code` thay vì đoán theo mã HTTP.
- Controller khai báo response lỗi bằng `@ApiProblemResponses(400, 404, ...)`, rồi chạy `pnpm api:generate`.
- Mọi response có header `X-Request-Id` (nhận từ client nếu hợp lệ, ngược lại sinh UUID). `currentRequestId()` lấy ID từ `AsyncLocalStorage`, không truyền tay. Log là một dòng JSON mỗi request qua `log()` ở `common/logging/`, tự che `password`, `token`, `authorization`, `cookie`.
- `GET /api/v1/health` là liveness, `GET /api/v1/health/ready` kiểm tra PostgreSQL (503 `DEPENDENCY_UNAVAILABLE` khi lỗi).

## Lint ép kiến trúc

Cấu hình chung ở `packages/eslint-config/index.js` (`base(import.meta.dirname)`), luật ranh giới ở `eslint.config.mjs` của từng app. Gặp lỗi lint thì sửa code cho đúng ranh giới, không tắt luật. Nếu một luật thật sự sai, sửa cấu hình và ghi lý do.

- Luật có thông tin kiểu của typescript-eslint: `no-floating-promises`, `no-misused-promises`, `no-unsafe-*`, `consistent-type-imports`. Không đổi import của class được NestJS tiêm sang `import type`.
- Import tự sắp xếp (`simple-import-sort`), chạy `pnpm --filter <app> exec eslint src --fix`. Tên file và thư mục kebab-case, `app/` của web theo quy ước App Router.
- API (`eslint-plugin-boundaries`, kiểm tra cả import trong cùng module):
  - controller → service, use case, dto của module mình
  - service → repository, domain, dto của module mình, service của module khác, `common` (ném `ApiException`, lấy request ID)
  - use case → như service, thêm `infrastructure`
  - repository → domain, dto, `infrastructure`, Prisma Client. Repository và domain không import `common`
  - dto → dto, domain. domain → domain, không import NestJS, Prisma, class-validator
  - `*.module.ts` nối mọi thứ trong module, module khác và `infrastructure`. `common` và `config` không import module
- Web: `app → features → components → lib`, tính năng không import lẫn nhau. Thứ dùng chung đưa xuống `components/` hoặc `lib/`.
- `packages/shared` không import NestJS, Prisma, Next, React hay `node:*`.

## Kiểm thử

- Unit: `node:test` trong `*.spec.ts` cạnh file, chạy trên `dist/` với `node --test "dist/**/*.spec.js"`.
- Tích hợp: `apps/api/test/integration/*.spec.ts` chạy bằng `tsx` (`test:integration`), mỗi lần tự tạo database tạm từ `DATABASE_URL`, chạy `prisma migrate deploy` từ DB trống rồi xóa. Phủ CHECK, unique và seed. Migration có CHECK viết tay thì thêm ca test cho từng CHECK.
- Hợp đồng HTTP của API: `apps/api/test/e2e/*.e2e-spec.ts`, `pnpm --filter @repo/api test:e2e` biên dịch bằng `tsc` (tsx không giữ metadata decorator nên không chạy được Nest) ra `dist-e2e/`, dựng app bằng `createApp()` trên cổng ngẫu nhiên, gọi bằng `fetch`, dùng `DATABASE_URL` hiện tại. CI chạy sau `pnpm build`.
- API và trình duyệt: Playwright trong `tests/`, dùng email ngẫu nhiên và dọn dữ liệu trong `finally`.
- Không báo xong khi chưa chạy lint, typecheck, test và build. Nói rõ bước nào chưa chạy.

## Git và PR

- `main` có ruleset: không push thẳng, không force-push. Mọi thay đổi đi qua nhánh riêng (`feat/…`, `fix/…`, `chore/…`, `docs/…`) và PR.
- Merge chỉ bằng squash. Tiêu đề PR theo Conventional Commits vì nó thành commit trên `main`, workflow `pr-title` kiểm tra. Check `verify` phải xanh, nhánh phải cập nhật theo `main`.
- Mô tả PR điền theo `.github/pull_request_template.md`. Chỉ đánh dấu mục checklist đã thật sự làm.
- Không thêm dòng `Co-Authored-By` của Claude hay dòng ghi công Claude vào commit và PR.
- Đổi DTO hoặc endpoint thì commit kèm `packages/api-client`. CI chạy `pnpm api:generate` và báo lỗi nếu lệch.
- Không commit `.env`, secret hay dữ liệu thật. Chỉ commit `.env.example`, và cập nhật nó khi thêm biến môi trường.
- Commit, push hay merge chỉ khi người dùng yêu cầu.

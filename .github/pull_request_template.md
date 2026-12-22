<!--
Tiêu đề PR theo Conventional Commits, ví dụ: feat(api): add product listing endpoint
Khi squash merge, tiêu đề này thành commit trên main và phần mô tả thành nội dung commit.
-->

## Mô tả

<!-- Thay đổi gì và vì sao cần thay đổi. -->

## Loại thay đổi

- [ ] Tính năng mới
- [ ] Sửa lỗi
- [ ] Refactor, không đổi hành vi
- [ ] Tài liệu
- [ ] Cấu hình, CI hoặc dependency

## Thay đổi chính

-

## Cách kiểm tra

<!-- Các bước để người review tự chạy lại và kết quả mong đợi. -->

1.

## Ảnh chụp

<!-- Với thay đổi giao diện: trước và sau, ở màn hình rộng và điện thoại. Xóa mục này nếu không có. -->

## Checklist

- [ ] `pnpm lint`, `pnpm typecheck` và `pnpm test` chạy đạt ở máy
- [ ] Đã thêm hoặc cập nhật test cho hành vi thay đổi
- [ ] Đổi DTO hoặc endpoint: đã chạy `pnpm api:generate` và commit `packages/api-client`
- [ ] Đổi schema Prisma: có migration mới, đã đọc `migration.sql`, không sửa migration đã áp dụng
- [ ] Thêm biến môi trường: đã cập nhật `.env.example`
- [ ] Không commit secret, file `.env` hay dữ liệu thật

## Rủi ro và cách rollback

<!-- Phần nào có thể hỏng, ảnh hưởng tới dữ liệu ra sao, cách quay lại. Ghi "Không có" nếu không đáng kể. -->

## Liên quan

<!-- Issue hoặc PR liên quan, ví dụ: Closes #12 -->

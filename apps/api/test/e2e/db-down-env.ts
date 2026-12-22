// Cổng 1 không có dịch vụ nào lắng nghe nên kết nối bị từ chối ngay.
// Chỉ import file này ở đầu test mô phỏng mất DB, vì env.ts đọc DATABASE_URL một lần.
process.env.DATABASE_URL = 'postgresql://nobody:hunter2@127.0.0.1:1/missing?schema=public'

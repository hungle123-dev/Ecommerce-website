'use client'
export default function ErrorPage() {
  return (
    <div className="notice" role="alert">
      <h1>Không tải được danh sách</h1>
      <p>Kiểm tra kết nối với API và PostgreSQL, sau đó thử lại.</p>
      <button className="primary" onClick={() => location.reload()}>
        Tải lại
      </button>
    </div>
  )
}

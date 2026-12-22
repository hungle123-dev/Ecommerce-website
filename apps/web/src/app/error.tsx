'use client'

export default function ErrorPage() {
  return (
    <div className="notice" role="alert">
      <h1>Không tải được dữ liệu</h1>
      <p>Hệ thống đang gặp sự cố, vui lòng thử lại sau ít phút.</p>
      <button className="primary" onClick={() => location.reload()}>
        Tải lại
      </button>
    </div>
  )
}

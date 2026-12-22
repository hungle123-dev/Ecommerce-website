import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="notice">
      <h1>Không tìm thấy trang</h1>
      <p>Trang bạn mở không tồn tại hoặc đã bị ẩn.</p>
      <Link className="primary" href="/">
        Về trang chủ
      </Link>
    </div>
  )
}

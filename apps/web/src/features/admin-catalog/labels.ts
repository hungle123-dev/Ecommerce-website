export const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Nháp',
  PUBLISHED: 'Đang bán',
  HIDDEN: 'Đã ẩn',
  ARCHIVED: 'Ngừng kinh doanh',
}
export const GENDER_LABELS: Record<string, string> = { MEN: 'Nam', WOMEN: 'Nữ', UNISEX: 'Unisex' }
export const FAMILY_LABELS: Record<string, string> = {
  black: 'Đen',
  white: 'Trắng',
  grey: 'Xám',
  red: 'Đỏ',
  orange: 'Cam',
  yellow: 'Vàng',
  green: 'Xanh lá',
  blue: 'Xanh dương',
  purple: 'Tím',
  pink: 'Hồng',
  brown: 'Nâu',
  beige: 'Be',
  multi: 'Nhiều màu',
}
export const formatVnd = (value: number) => value.toLocaleString('vi-VN') + ' ₫'

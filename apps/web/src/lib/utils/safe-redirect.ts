/** Chỉ cho quay lại trang trong cùng website, để liên kết đăng nhập không đưa người dùng sang trang lạ. */
export function safeRedirectPath(value: string | string[] | undefined): string {
  if (typeof value !== 'string') return '/';
  const isLocalPath = value.startsWith('/') && !value.startsWith('//');
  return isLocalPath && !value.includes('\\') ? value : '/';
}

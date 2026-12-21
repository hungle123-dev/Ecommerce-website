import type { Metadata } from 'next';
import { AuthPage, RegisterForm } from '@/features/auth';

export const metadata: Metadata = { title: 'Đăng ký' };

export default function RegisterPage() {
  return (
    <AuthPage title="Tạo tài khoản">
      <RegisterForm />
    </AuthPage>
  );
}

import type { Metadata } from 'next';
import { FormPage } from '@/components/shared/form-page';
import { RegisterForm } from '@/features/auth/components/register-form';

export const metadata: Metadata = { title: 'Đăng ký' };

export default function RegisterPage() {
  return (
    <FormPage title="Tạo tài khoản">
      <RegisterForm />
    </FormPage>
  );
}

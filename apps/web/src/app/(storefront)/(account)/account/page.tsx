import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { getProfile } from '@/features/account/api/get-account';
import { ProfileForm } from '@/features/account/components/profile-form';
import { ResendVerificationForm } from '@/features/auth/components/resend-verification-form';

export const metadata: Metadata = { title: 'Hồ sơ' };

export default function ProfilePage() {
  return (
    <>
      <h1 className="mb-6 text-3xl font-black tracking-tight">Hồ sơ</h1>
      <Suspense fallback={<Skeleton className="h-72 max-w-md" />}>
        <Profile />
      </Suspense>
    </>
  );
}

async function Profile() {
  await connection();
  const profile = await getProfile();

  return (
    <div className="flex flex-col gap-8">
      {!profile.emailVerified && (
        <section className="max-w-md rounded-lg border border-amber-300 bg-amber-50 p-5">
          <h2 className="mb-1 font-semibold">Email chưa được xác minh</h2>
          <p className="mb-4 text-sm">
            Hãy mở liên kết trong email chúng tôi đã gửi, hoặc nhận liên kết
            mới.
          </p>
          <ResendVerificationForm initialEmail={profile.email} />
        </section>
      )}
      <ProfileForm profile={profile} />
    </div>
  );
}

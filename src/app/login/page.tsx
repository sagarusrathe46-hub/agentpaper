import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { LoginClient } from '@/components/AuthForms';

export const dynamic = 'force-dynamic';

function safeNext(raw: string | undefined): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
    return '/dashboard';
  }
  return raw;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const nextPath = safeNext(params.next);
  const user = await getSessionUser();
  if (user) {
    redirect(nextPath);
  }

  return <LoginClient nextPath={nextPath} />;
}

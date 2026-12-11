import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { RegisterClient } from '@/components/AuthForms';

export const dynamic = 'force-dynamic';

function safeNext(raw: string | undefined): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
    return '/dashboard';
  }
  return raw;
}

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; role?: string }>;
}) {
  const params = await searchParams;
  const nextPath = safeNext(params.next);
  const defaultRole = params.role === 'developer' ? 'developer' : 'client';
  const user = await getSessionUser();
  if (user) {
    redirect(nextPath);
  }

  return <RegisterClient nextPath={nextPath} defaultRole={defaultRole} />;
}

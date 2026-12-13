import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { getDashboardData } from '@/lib/dashboard';
import { DashboardClient } from '@/components/DashboardClient';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect('/login?next=/dashboard');
  }

  const data = await getDashboardData(user.id);
  return <DashboardClient initialUser={user} initialData={data} />;
}

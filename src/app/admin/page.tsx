import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';
import { getSessionUser } from '@/lib/auth';
import { getAdminDashboardData } from '@/lib/monetization';
import { AdminDashboardClient } from '@/components/AdminDashboardClient';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect('/login?next=/admin');
  }

  if (!user.isAdmin) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
        <div className="paper-card-crisp rounded-3xl bg-white p-8 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-red-600" />
          <h1 className="mt-3 text-2xl font-extrabold text-[#252525]">
            Administrator Access Required
          </h1>
          <p className="mt-2 text-sm text-[#252525]/70">
            Your account ({user.email}) is not configured as a marketplace administrator. Add your email to <code>ADMIN_EMAILS</code> in your environment configuration to access this console.
          </p>
          <Link
            href="/dashboard"
            className="mt-5 inline-block rounded-xl border-[1.5px] border-[#252525] bg-[#FFE58A] px-5 py-2.5 text-xs font-bold"
          >
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const data = await getAdminDashboardData();
  return <AdminDashboardClient initialData={data} />;
}

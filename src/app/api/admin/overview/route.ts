import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getAdminDashboardData } from '@/lib/monetization';

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (!user.isAdmin) {
    return NextResponse.json({ error: 'Administrator access required' }, { status: 403 });
  }

  const data = await getAdminDashboardData();
  return NextResponse.json(data);
}

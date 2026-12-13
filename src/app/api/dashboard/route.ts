import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getDashboardData } from '@/lib/dashboard';

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const data = await getDashboardData(user.id);
  return NextResponse.json({ user, ...data });
}

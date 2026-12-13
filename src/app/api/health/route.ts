import { NextResponse } from 'next/server';
import { checkDbConnection } from '@/lib/db';

export async function GET() {
  const check = await checkDbConnection();
  if (!check.ok) {
    return NextResponse.json({ ok: false, db: 'disconnected' }, { status: 503 });
  }
  return NextResponse.json({ ok: true, db: 'connected' });
}

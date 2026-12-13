import { NextResponse } from 'next/server';
import {
  createSessionForUser,
  mapUserRow,
  setSessionCookie,
  type UserRow,
  verifyPassword,
} from '@/lib/auth';
import { getDb } from '@/lib/db';
import { ensureSeedData } from '@/lib/seed';
import { loginSchema } from '@/lib/validation';

export async function POST(req: Request) {
  try {
    await ensureSeedData();
    const body: unknown = await req.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid login credentials' },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;
    const db = await getDb();
    const row = await db.get<UserRow>('SELECT * FROM users WHERE email = ?', email);

    if (!row) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const valid = await verifyPassword(password, row.password_hash);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const user = mapUserRow(row);
    const session = await createSessionForUser(user.id);

    const response = NextResponse.json({ user }, { status: 200 });
    setSessionCookie(response, session.rawToken, session.expiresAt);
    return response;
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ error: 'Unable to sign in' }, { status: 500 });
  }
}

import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import {
  createSessionForUser,
  getUserById,
  hashPassword,
  setSessionCookie,
} from '@/lib/auth';
import { EMPTY_CONTACT_INFO } from '@/lib/constants';
import { getDb } from '@/lib/db';
import { ensureDeveloperSubscription } from '@/lib/monetization';
import { ensureSeedData } from '@/lib/seed';
import { registerSchema } from '@/lib/validation';

export async function POST(req: Request) {
  try {
    await ensureSeedData();
    const body: unknown = await req.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid registration data' },
        { status: 400 }
      );
    }

    const { name, email, password, initialRole } = parsed.data;
    const db = await getDb();

    const existing = await db.get('SELECT id FROM users WHERE email = ?', email);
    if (existing) {
      return NextResponse.json(
        { error: 'An account with this email already exists' },
        { status: 409 }
      );
    }

    const userId = `usr_${crypto.randomUUID()}`;
    const passwordHash = await hashPassword(password);
    const now = new Date().toISOString();
    const roles = initialRole === 'developer' ? ['developer', 'client'] : ['client'];

    await db.run(
      `INSERT INTO users (
        id, email, password_hash, name, avatar_url, bio, roles_json, active_role,
        skills_json, portfolio_links_json, social_links_json, availability, contact_info_json,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, '', '', ?, ?, '[]', '[]', '{}', 'available', ?, ?, ?)`,
      userId,
      email,
      passwordHash,
      name,
      JSON.stringify(roles),
      initialRole,
      JSON.stringify(EMPTY_CONTACT_INFO),
      now,
      now
    );

    const user = await getUserById(userId);
    if (!user) {
      return NextResponse.json({ error: 'Unable to load created account' }, { status: 500 });
    }
    if (initialRole === 'developer') {
      await ensureDeveloperSubscription(userId);
    }
    const session = await createSessionForUser(userId);

    const response = NextResponse.json({ user }, { status: 201 });
    setSessionCookie(response, session.rawToken, session.expiresAt);
    return response;
  } catch (err) {
    console.error('Register error:', err);
    return NextResponse.json({ error: 'Unable to create account' }, { status: 500 });
  }
}

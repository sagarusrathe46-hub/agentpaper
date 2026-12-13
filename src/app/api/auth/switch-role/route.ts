import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser, getUserById } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { ensureDeveloperSubscription } from '@/lib/monetization';

const switchRoleSchema = z.object({
  role: z.enum(['client', 'developer']),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const body: unknown = await req.json().catch(() => null);
  const parsed = switchRoleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
  }

  const targetRole = parsed.data.role;
  const nextRoles = user.roles.includes(targetRole)
    ? user.roles
    : [...user.roles, targetRole];

  const db = await getDb();
  const now = new Date().toISOString();
  await db.run(
    'UPDATE users SET roles_json = ?, active_role = ?, updated_at = ? WHERE id = ?',
    JSON.stringify(nextRoles),
    targetRole,
    now,
    user.id
  );

  if (targetRole === 'developer') {
    await ensureDeveloperSubscription(user.id);
  }

  const updated = await getUserById(user.id);
  return NextResponse.json({ user: updated });
}

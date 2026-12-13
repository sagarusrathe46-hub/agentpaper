import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getDb } from '@/lib/db';

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const { id } = await context.params;
  const db = await getDb();
  const agent = await db.get<{ id: string }>(
    "SELECT id FROM agents WHERE (id = ? OR slug = ?) AND status = 'published'",
    id,
    id
  );

  if (!agent) {
    return NextResponse.json({ error: 'Agent not found' }, { status: 404 });
  }

  const existing = await db.get(
    'SELECT 1 FROM saved_agents WHERE user_id = ? AND agent_id = ?',
    user.id,
    agent.id
  );

  if (existing) {
    await db.run(
      'DELETE FROM saved_agents WHERE user_id = ? AND agent_id = ?',
      user.id,
      agent.id
    );
    return NextResponse.json({ saved: false });
  }

  await db.run(
    'INSERT INTO saved_agents (user_id, agent_id, created_at) VALUES (?, ?, ?)',
    user.id,
    agent.id,
    new Date().toISOString()
  );

  return NextResponse.json({ saved: true });
}

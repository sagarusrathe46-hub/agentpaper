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
  const db = getDb();
  const agent = db
    .prepare("SELECT id FROM agents WHERE (id = ? OR slug = ?) AND status = 'published'")
    .get(id, id) as { id: string } | undefined;

  if (!agent) {
    return NextResponse.json({ error: 'Agent not found' }, { status: 404 });
  }

  const existing = db
    .prepare('SELECT 1 FROM saved_agents WHERE user_id = ? AND agent_id = ?')
    .get(user.id, agent.id);

  if (existing) {
    db.prepare('DELETE FROM saved_agents WHERE user_id = ? AND agent_id = ?').run(
      user.id,
      agent.id
    );
    return NextResponse.json({ saved: false });
  }

  db.prepare(
    'INSERT INTO saved_agents (user_id, agent_id, created_at) VALUES (?, ?, ?)'
  ).run(user.id, agent.id, new Date().toISOString());

  return NextResponse.json({ saved: true });
}

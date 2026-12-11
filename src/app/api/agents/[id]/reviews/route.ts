import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { reviewPayloadSchema } from '@/lib/validation';

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: 'Please sign in as a verified user to leave a review' },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const db = getDb();
  const agent = db
    .prepare("SELECT id, developer_id, status FROM agents WHERE (id = ? OR slug = ?) AND status = 'published'")
    .get(id, id) as { id: string; developer_id: string; status: string } | undefined;

  if (!agent) {
    return NextResponse.json({ error: 'Agent not found' }, { status: 404 });
  }

  if (agent.developer_id === user.id) {
    return NextResponse.json(
      { error: 'You cannot review your own agent' },
      { status: 403 }
    );
  }

  const body: unknown = await req.json().catch(() => null);
  const parsed = reviewPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid review' },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const existing = db
    .prepare('SELECT id FROM reviews WHERE agent_id = ? AND author_id = ?')
    .get(agent.id, user.id) as { id: string } | undefined;

  if (existing) {
    db.prepare('UPDATE reviews SET rating = ?, comment = ?, created_at = ? WHERE id = ?').run(
      parsed.data.rating,
      parsed.data.comment,
      now,
      existing.id
    );
  } else {
    db.prepare(
      'INSERT INTO reviews (id, agent_id, author_id, rating, comment, verified_account, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)'
    ).run(
      `rev_${crypto.randomUUID()}`,
      agent.id,
      user.id,
      parsed.data.rating,
      parsed.data.comment,
      now
    );
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}

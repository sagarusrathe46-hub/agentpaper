import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser } from '@/lib/auth';
import { getDb } from '@/lib/db';

const updateProposalStatusSchema = z.object({
  status: z.enum(['submitted', 'shortlisted', 'contacted', 'declined']),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();

  const row = db
    .prepare(
      `SELECT p.id, t.client_id
       FROM proposals p
       JOIN tasks t ON t.id = p.task_id
       WHERE p.id = ?`
    )
    .get(id) as { id: string; client_id: string } | undefined;

  if (!row) {
    return NextResponse.json({ error: 'Proposal not found' }, { status: 404 });
  }
  if (row.client_id !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body: unknown = await req.json().catch(() => null);
  const parsed = updateProposalStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid proposal status' }, { status: 400 });
  }

  db.prepare('UPDATE proposals SET status = ?, updated_at = ? WHERE id = ?').run(
    parsed.data.status,
    new Date().toISOString(),
    id
  );

  return NextResponse.json({ ok: true });
}

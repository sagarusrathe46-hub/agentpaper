import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { sanitizeExternalUrl } from '@/lib/privacy';
import { taskUpdateSchema } from '@/lib/validation';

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
  const current = db
    .prepare('SELECT * FROM tasks WHERE id = ?')
    .get(id) as Record<string, unknown> | undefined;

  if (!current) {
    return NextResponse.json({ error: 'Task not found' }, { status: 404 });
  }
  if (String(current.client_id) !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body: unknown = await req.json().catch(() => null);
  const parsed = taskUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid task update' },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const now = new Date().toISOString();

  db.prepare(
    `UPDATE tasks SET
      title = ?,
      description = ?,
      category = ?,
      expected_deliverables = ?,
      budget_range = ?,
      desired_deadline = ?,
      required_skills_json = ?,
      reference_links_json = ?,
      contact_preference = ?,
      contact_handle = ?,
      status = ?,
      updated_at = ?
    WHERE id = ? AND client_id = ?`
  ).run(
    d.title ?? String(current.title),
    d.description ?? String(current.description),
    d.category ?? String(current.category),
    d.expectedDeliverables ?? String(current.expected_deliverables),
    d.budgetRange ?? String(current.budget_range),
    d.desiredDeadline ?? String(current.desired_deadline),
    d.requiredSkills !== undefined
      ? JSON.stringify(d.requiredSkills)
      : String(current.required_skills_json),
    d.referenceLinks !== undefined
      ? JSON.stringify(d.referenceLinks.map(sanitizeExternalUrl).filter(Boolean))
      : String(current.reference_links_json),
    d.contactPreference ?? String(current.contact_preference),
    d.contactHandle ?? String(current.contact_handle),
    d.status ?? String(current.status),
    now,
    id,
    user.id
  );

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();
  const existing = db
    .prepare('SELECT client_id FROM tasks WHERE id = ?')
    .get(id) as { client_id: string } | undefined;

  if (!existing) {
    return NextResponse.json({ error: 'Task not found' }, { status: 404 });
  }
  if (existing.client_id !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  db.prepare('DELETE FROM tasks WHERE id = ? AND client_id = ?').run(id, user.id);
  return NextResponse.json({ ok: true });
}

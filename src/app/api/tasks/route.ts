import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getSessionUser, userHasCapability } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { listTasks } from '@/lib/marketplace';
import { sanitizeExternalUrl } from '@/lib/privacy';
import { taskPayloadSchema } from '@/lib/validation';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q') ?? undefined;
  const category = searchParams.get('category') ?? undefined;
  const tasks = await listTasks({ q, category });
  return NextResponse.json({ tasks });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (!userHasCapability(user, 'client')) {
    return NextResponse.json(
      { error: 'Client capability is required to post a task' },
      { status: 403 }
    );
  }

  const body: unknown = await req.json().catch(() => null);
  const parsed = taskPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid task details' },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const id = `tsk_${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const db = await getDb();

  await db.run(
    `INSERT INTO tasks (
      id, client_id, title, description, category, expected_deliverables,
      budget_range, desired_deadline, required_skills_json, reference_links_json,
      contact_preference, contact_handle, status, is_demo, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', 0, ?, ?)`,
    id,
    user.id,
    d.title,
    d.description,
    d.category,
    d.expectedDeliverables,
    d.budgetRange,
    d.desiredDeadline,
    JSON.stringify(d.requiredSkills),
    JSON.stringify(d.referenceLinks.map(sanitizeExternalUrl).filter(Boolean)),
    d.contactPreference,
    d.contactHandle || (d.contactPreference === 'Email' ? user.email : 'Message via AgentPaper'),
    now,
    now
  );

  const allTasks = await listTasks();
  const created = allTasks.find((t) => t.id === id);
  return NextResponse.json({ task: created }, { status: 201 });
}

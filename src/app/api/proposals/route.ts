import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getSessionUser, userHasCapability } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { proposalPayloadSchema } from '@/lib/validation';

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (!userHasCapability(user, 'developer')) {
    return NextResponse.json(
      { error: 'Developer role is required to submit proposals' },
      { status: 403 }
    );
  }

  const body: unknown = await req.json().catch(() => null);
  const parsed = proposalPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid proposal details' },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const db = getDb();

  const task = db
    .prepare('SELECT id, client_id, status FROM tasks WHERE id = ?')
    .get(d.taskId) as { id: string; client_id: string; status: string } | undefined;

  if (!task || task.status === 'closed') {
    return NextResponse.json({ error: 'Task is not open for proposals' }, { status: 404 });
  }
  if (task.client_id === user.id) {
    return NextResponse.json(
      { error: 'You cannot submit a proposal to your own task' },
      { status: 400 }
    );
  }

  let verifiedAgentId: string | null = null;
  if (d.agentId) {
    const agent = db
      .prepare('SELECT id, developer_id FROM agents WHERE id = ?')
      .get(d.agentId) as { id: string; developer_id: string } | undefined;
    if (!agent || agent.developer_id !== user.id) {
      return NextResponse.json({ error: 'Selected agent is invalid' }, { status: 400 });
    }
    verifiedAgentId = agent.id;
  }

  const id = `prop_${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO proposals (
      id, task_id, developer_id, agent_id, proposed_solution,
      estimated_delivery, proposed_price, contact_details, status,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'submitted', ?, ?)`
  ).run(
    id,
    task.id,
    user.id,
    verifiedAgentId,
    d.proposedSolution,
    d.estimatedDelivery,
    d.proposedPrice,
    d.contactDetails,
    now,
    now
  );

  return NextResponse.json({ id, ok: true }, { status: 201 });
}

import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { inquiryPayloadSchema } from '@/lib/validation';

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Please sign in to send an inquiry' }, { status: 401 });
  }

  const body: unknown = await req.json().catch(() => null);
  const parsed = inquiryPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid inquiry details' },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const db = await getDb();
  const agent = await db.get<{ id: string; developer_id: string; status: string }>(
    "SELECT id, developer_id, status FROM agents WHERE id = ? AND status = 'published'",
    d.agentId
  );

  if (!agent) {
    return NextResponse.json({ error: 'Agent not found or unavailable' }, { status: 404 });
  }

  if (agent.developer_id === user.id) {
    return NextResponse.json(
      { error: 'You cannot send an inquiry to your own agent' },
      { status: 400 }
    );
  }

  const id = `inq_${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  await db.run(
    `INSERT INTO inquiries (
      id, agent_id, client_id, developer_id, subject, message,
      client_contact, status, developer_note, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'sent', '', ?, ?)`,
    id,
    agent.id,
    user.id,
    agent.developer_id,
    d.subject,
    d.message,
    d.clientContact,
    now,
    now
  );

  return NextResponse.json({ id, ok: true }, { status: 201 });
}

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser } from '@/lib/auth';
import { getDb } from '@/lib/db';

const updateInquirySchema = z.object({
  status: z.enum(['sent', 'viewed', 'replied', 'closed']),
  developerNote: z.string().trim().max(1000).optional(),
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
  const db = await getDb();
  const inquiry = await db.get<{ id: string; developer_id: string; developer_note: string }>(
    'SELECT id, developer_id, developer_note FROM inquiries WHERE id = ?',
    id
  );

  if (!inquiry) {
    return NextResponse.json({ error: 'Inquiry not found' }, { status: 404 });
  }
  if (inquiry.developer_id !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body: unknown = await req.json().catch(() => null);
  const parsed = updateInquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid inquiry update' }, { status: 400 });
  }

  await db.run(
    'UPDATE inquiries SET status = ?, developer_note = ?, updated_at = ? WHERE id = ?',
    parsed.data.status,
    parsed.data.developerNote ?? inquiry.developer_note,
    new Date().toISOString(),
    id
  );

  return NextResponse.json({ ok: true });
}

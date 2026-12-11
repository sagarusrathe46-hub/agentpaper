import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { getAgentDetail } from '@/lib/marketplace';
import { sanitizeExternalUrl } from '@/lib/privacy';
import { agentUpdateSchema } from '@/lib/validation';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getSessionUser();
  const detail = getAgentDetail(id, user?.id ?? null);
  if (!detail) {
    return NextResponse.json({ error: 'Agent not found' }, { status: 404 });
  }
  return NextResponse.json(detail);
}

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
  const existing = db
    .prepare('SELECT id, developer_id FROM agents WHERE id = ?')
    .get(id) as { id: string; developer_id: string } | undefined;

  if (!existing) {
    return NextResponse.json({ error: 'Agent not found' }, { status: 404 });
  }
  if (existing.developer_id !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body: unknown = await req.json().catch(() => null);
  const parsed = agentUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid agent update' },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const now = new Date().toISOString();

  // Explicit allowlisted field updates
  const current = db.prepare('SELECT * FROM agents WHERE id = ?').get(id) as Record<string, unknown>;

  const nextPricingModel = d.pricingModel ?? String(current.pricing_model);
  const nextStartingPrice =
    d.startingPrice !== undefined
      ? nextPricingModel === 'custom'
        ? null
        : d.startingPrice
      : (current.starting_price as number | null);

  db.prepare(
    `UPDATE agents SET
      name = ?,
      short_description = ?,
      overview = ?,
      problems_solved = ?,
      use_cases_json = ?,
      category = ?,
      avatar_style = ?,
      accent_color = ?,
      capabilities_json = ?,
      tasks_completed_json = ?,
      tools_json = ?,
      pricing_model = ?,
      starting_price = ?,
      delivery_estimate = ?,
      availability = ?,
      demo_url = ?,
      github_url = ?,
      video_url = ?,
      screenshots_json = ?,
      contact_overrides_json = ?,
      status = ?,
      updated_at = ?
    WHERE id = ? AND developer_id = ?`
  ).run(
    d.name ?? String(current.name),
    d.shortDescription ?? String(current.short_description),
    d.overview ?? String(current.overview),
    d.problemsSolved ?? String(current.problems_solved),
    d.useCases !== undefined ? JSON.stringify(d.useCases) : String(current.use_cases_json),
    d.category ?? String(current.category),
    d.avatarStyle ?? String(current.avatar_style),
    d.accentColor ?? String(current.accent_color),
    d.capabilities !== undefined
      ? JSON.stringify(d.capabilities)
      : String(current.capabilities_json),
    d.tasksCompleted !== undefined
      ? JSON.stringify(d.tasksCompleted)
      : String(current.tasks_completed_json),
    d.tools !== undefined ? JSON.stringify(d.tools) : String(current.tools_json),
    nextPricingModel,
    nextStartingPrice,
    d.deliveryEstimate ?? String(current.delivery_estimate),
    d.availability ?? String(current.availability),
    d.demoUrl !== undefined ? sanitizeExternalUrl(d.demoUrl) : String(current.demo_url),
    d.githubUrl !== undefined ? sanitizeExternalUrl(d.githubUrl) : String(current.github_url),
    d.videoUrl !== undefined ? sanitizeExternalUrl(d.videoUrl) : String(current.video_url),
    d.screenshots !== undefined
      ? JSON.stringify(d.screenshots.map(sanitizeExternalUrl).filter(Boolean))
      : String(current.screenshots_json),
    d.contactOverrides !== undefined
      ? JSON.stringify(d.contactOverrides)
      : String(current.contact_overrides_json),
    d.status ?? String(current.status),
    now,
    id,
    user.id
  );

  const detail = getAgentDetail(id, user.id);
  return NextResponse.json({ agent: detail?.agent });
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
    .prepare('SELECT id, developer_id FROM agents WHERE id = ?')
    .get(id) as { id: string; developer_id: string } | undefined;

  if (!existing) {
    return NextResponse.json({ error: 'Agent not found' }, { status: 404 });
  }
  if (existing.developer_id !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  db.prepare('DELETE FROM agents WHERE id = ? AND developer_id = ?').run(id, user.id);
  return NextResponse.json({ ok: true });
}

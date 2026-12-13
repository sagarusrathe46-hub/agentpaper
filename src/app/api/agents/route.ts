import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getSessionUser, userHasCapability } from '@/lib/auth';
import { DEFAULT_CURRENCY } from '@/lib/currency';
import { getDb } from '@/lib/db';
import {
  generateUniqueSlug,
  getAgentDetail,
  listPublishedAgents,
} from '@/lib/marketplace';
import { getDeveloperPublishingAllowance } from '@/lib/monetization';
import { sanitizeExternalUrl } from '@/lib/privacy';
import { agentPayloadSchema } from '@/lib/validation';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q') ?? undefined;
  const category = searchParams.get('category') ?? undefined;
  const sortParam = searchParams.get('sort');
  const sort =
    sortParam === 'recent' || sortParam === 'top-rated' || sortParam === 'price-asc'
      ? sortParam
      : 'featured';
  const featuredOnly = searchParams.get('featured') === '1';

  const agents = await listPublishedAgents({ q, category, sort, featuredOnly });
  return NextResponse.json({ agents });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (!userHasCapability(user, 'developer')) {
    return NextResponse.json(
      { error: 'Developer role is required to list an AI agent' },
      { status: 403 }
    );
  }

  const body: unknown = await req.json().catch(() => null);
  const parsed = agentPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid agent details' },
      { status: 400 }
    );
  }

  const d = parsed.data;

  // Strictly enforce Free (3) vs Premium (30) active publishing limits server-side
  if (d.status === 'published') {
    const allowance = await getDeveloperPublishingAllowance(user.id);
    if (!allowance.canPublishMore) {
      return NextResponse.json(
        {
          error: `Your ${allowance.plan === 'premium' ? 'Premium' : 'Free'} plan allows up to ${allowance.limit} active agents (${allowance.publishedCount}/${allowance.limit} used). Save as Draft or upgrade to Premium.`,
          code: 'LISTING_LIMIT_REACHED',
          allowance,
        },
        { status: 403 }
      );
    }
  }

  const id = `agt_${crypto.randomUUID()}`;
  const slug = await generateUniqueSlug(d.name);
  const now = new Date().toISOString();
  const db = await getDb();

  await db.run(
    `INSERT INTO agents (
      id, slug, developer_id, name, short_description, overview, problems_solved,
      use_cases_json, category, avatar_style, accent_color, capabilities_json,
      tasks_completed_json, tools_json, pricing_model, starting_price, currency,
      delivery_estimate, availability, demo_url, github_url, video_url,
      screenshots_json, contact_overrides_json, status, featured, is_demo,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?)`,
    id,
    slug,
    user.id,
    d.name,
    d.shortDescription,
    d.overview,
    d.problemsSolved,
    JSON.stringify(d.useCases),
    d.category,
    d.avatarStyle,
    d.accentColor,
    JSON.stringify(d.capabilities),
    JSON.stringify(d.tasksCompleted),
    JSON.stringify(d.tools),
    d.pricingModel,
    d.pricingModel === 'custom' ? null : (d.startingPrice ?? null),
    DEFAULT_CURRENCY,
    d.deliveryEstimate,
    d.availability,
    sanitizeExternalUrl(d.demoUrl),
    sanitizeExternalUrl(d.githubUrl),
    sanitizeExternalUrl(d.videoUrl),
    JSON.stringify(d.screenshots.map(sanitizeExternalUrl).filter(Boolean)),
    JSON.stringify(d.contactOverrides ?? {}),
    d.status,
    now,
    now
  );

  const detail = await getAgentDetail(id, user.id);
  return NextResponse.json({ agent: detail?.agent }, { status: 201 });
}

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser, userHasCapability } from '@/lib/auth';
import {
  claimIncludedPremiumFeatured,
  getDeveloperAnalytics,
  getDeveloperPublishingAllowance,
  getPlatformPaymentSettings,
  listDeveloperFeaturedPlacements,
  listDeveloperPayments,
} from '@/lib/monetization';

const claimFeaturedSchema = z.object({
  action: z.literal('claim_included_featured'),
  agentId: z.string().trim().min(1),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (!userHasCapability(user, 'developer')) {
    return NextResponse.json({ error: 'Developer access required' }, { status: 403 });
  }

  const subscription = await getDeveloperPublishingAllowance(user.id);
  const [analytics, settings, payments, featuredPlacements] = await Promise.all([
    getDeveloperAnalytics(user.id, subscription.isPremium),
    getPlatformPaymentSettings(),
    listDeveloperPayments(user.id),
    listDeveloperFeaturedPlacements(user.id),
  ]);

  return NextResponse.json({
    subscription,
    analytics,
    settings,
    payments,
    featuredPlacements,
  });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (!userHasCapability(user, 'developer')) {
    return NextResponse.json({ error: 'Developer access required' }, { status: 403 });
  }

  const body: unknown = await req.json().catch(() => null);
  const parsed = claimFeaturedSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  const result = await claimIncludedPremiumFeatured(user.id, parsed.data.agentId);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ ok: true, placementId: result.placementId }, { status: 201 });
}

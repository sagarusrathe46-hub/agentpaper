import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { adminUpdateSubscription } from '@/lib/monetization';
import { adminSubscriptionUpdateSchema } from '@/lib/validation';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ developerId: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (!user.isAdmin) {
    return NextResponse.json({ error: 'Administrator access required' }, { status: 403 });
  }

  const { developerId } = await context.params;
  const body: unknown = await req.json().catch(() => null);
  const parsed = adminSubscriptionUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid subscription update' },
      { status: 400 }
    );
  }

  const result = await adminUpdateSubscription({
    developerId,
    action: parsed.data.action,
    days: parsed.data.days,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}

import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { adminReviewPaymentRequest } from '@/lib/monetization';
import { adminPaymentReviewSchema } from '@/lib/validation';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (!user.isAdmin) {
    return NextResponse.json({ error: 'Administrator access required' }, { status: 403 });
  }

  const { id } = await context.params;
  const body: unknown = await req.json().catch(() => null);
  const parsed = adminPaymentReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid review payload' },
      { status: 400 }
    );
  }

  const result = await adminReviewPaymentRequest({
    paymentId: id,
    adminId: user.id,
    action: parsed.data.action,
    rejectionReason: parsed.data.rejectionReason,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ ok: true });
}

import { NextResponse } from 'next/server';
import { getSessionUser, userHasCapability } from '@/lib/auth';
import {
  getPlatformPaymentSettings,
  listDeveloperPayments,
  submitUpiPaymentRequest,
} from '@/lib/monetization';
import { upiPaymentSubmissionSchema } from '@/lib/validation';

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (!userHasCapability(user, 'developer')) {
    return NextResponse.json({ error: 'Developer access required' }, { status: 403 });
  }

  const [payments, settings] = await Promise.all([
    listDeveloperPayments(user.id),
    getPlatformPaymentSettings(),
  ]);

  return NextResponse.json({ payments, settings });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (!userHasCapability(user, 'developer')) {
    return NextResponse.json(
      { error: 'Developer role is required to submit developer payments' },
      { status: 403 }
    );
  }

  const body: unknown = await req.json().catch(() => null);
  const parsed = upiPaymentSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid payment submission' },
      { status: 400 }
    );
  }

  const result = await submitUpiPaymentRequest({
    developerId: user.id,
    paymentType: parsed.data.paymentType,
    transactionReference: parsed.data.transactionReference,
    agentId: parsed.data.agentId ?? null,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ payment: result.payment }, { status: 201 });
}

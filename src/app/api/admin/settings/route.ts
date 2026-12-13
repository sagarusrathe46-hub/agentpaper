import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { updatePlatformPaymentSettings } from '@/lib/monetization';
import { sanitizeExternalUrl } from '@/lib/privacy';
import { adminSettingsUpdateSchema } from '@/lib/validation';

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (!user.isAdmin) {
    return NextResponse.json({ error: 'Administrator access required' }, { status: 403 });
  }

  const body: unknown = await req.json().catch(() => null);
  const parsed = adminSettingsUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid payment settings' },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const rawQr = d.qrImageUrl.trim();
  const safeQr =
    rawQr.startsWith('data:image/png;base64,') ||
    rawQr.startsWith('data:image/jpeg;base64,') ||
    rawQr.startsWith('data:image/webp;base64,') ||
    rawQr.startsWith('/')
      ? rawQr
      : sanitizeExternalUrl(rawQr);

  const settings = await updatePlatformPaymentSettings({
    upiId: d.upiId,
    qrImageUrl: safeQr,
    paymentInstructions: d.paymentInstructions,
    premiumPrice: d.premiumPrice,
    featuredPrice: d.featuredPrice,
    promotionPrice: d.promotionPrice,
    subscriptionDuration: d.subscriptionDuration,
    featuredDuration: d.featuredDuration,
  });

  return NextResponse.json({ settings });
}

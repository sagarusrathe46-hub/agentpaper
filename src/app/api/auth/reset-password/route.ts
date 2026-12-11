import { NextResponse } from 'next/server';
import { consumePasswordResetToken } from '@/lib/auth';
import { resetPasswordSchema } from '@/lib/validation';

export async function POST(req: Request) {
  const body: unknown = await req.json().catch(() => null);
  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid reset payload' },
      { status: 400 }
    );
  }

  const ok = await consumePasswordResetToken(parsed.data.token, parsed.data.password);
  if (!ok) {
    return NextResponse.json(
      { error: 'Reset link is invalid or has expired' },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true, message: 'Password updated. Please sign in.' });
}

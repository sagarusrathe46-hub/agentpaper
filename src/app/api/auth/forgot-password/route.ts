import { NextResponse } from 'next/server';
import { createPasswordResetToken } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { forgotPasswordSchema } from '@/lib/validation';

export async function POST(req: Request) {
  const body: unknown = await req.json().catch(() => null);
  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid email address' },
      { status: 400 }
    );
  }

  const db = getDb();
  const user = db
    .prepare('SELECT id FROM users WHERE email = ?')
    .get(parsed.data.email) as { id: string } | undefined;

  let devResetUrl: string | undefined;
  if (user) {
    const { rawToken } = createPasswordResetToken(user.id);
    if (process.env.NODE_ENV !== 'production') {
      devResetUrl = `/reset-password?token=${rawToken}`;
    }
  }

  return NextResponse.json({
    ok: true,
    message: 'If an account matches that email, password reset instructions have been prepared.',
    ...(devResetUrl ? { devResetUrl } : {}),
  });
}

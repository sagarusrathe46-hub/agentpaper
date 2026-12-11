'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Lock } from 'lucide-react';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const initialToken = searchParams.get('token') ?? '';

  const [token, setToken] = useState(initialToken);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Reset failed');
      } else {
        setDone(true);
      }
    } catch {
      setError('Network error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="paper-card-crisp rounded-3xl bg-white p-7 sm:p-8">
        <h1 className="text-2xl font-extrabold text-[#252525]">Set a new password</h1>

        {done ? (
          <div className="mt-5 rounded-xl border border-[#252525]/20 bg-[#B9E7B0]/45 p-5 text-center">
            <CheckCircle2 className="mx-auto h-8 w-8 text-[#252525]" />
            <p className="mt-2 text-sm font-bold text-[#252525]">Password updated!</p>
            <Link
              href="/login"
              className="mt-4 inline-block rounded-xl border-[1.5px] border-[#252525] bg-[#4788F5] px-5 py-2.5 text-xs font-bold text-white"
            >
              Log in with new password
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && (
              <p className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                {error}
              </p>
            )}

            <div>
              <label className="mb-1 block text-xs font-bold text-[#252525]">
                Reset token
              </label>
              <input
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="w-full rounded-xl border border-[#252525]/25 bg-[#FAFAF5] px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#252525]">
                New password (8+ characters)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-[#252525]/25 bg-[#FAFAF5] px-4 py-2.5 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#252525] bg-[#4788F5] px-5 py-3 text-sm font-bold text-white"
            >
              <Lock className="h-4 w-4" />
              {submitting ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md px-4 py-14">Loading...</div>}>
      <ResetPasswordForm />
    </Suspense>
  );
}

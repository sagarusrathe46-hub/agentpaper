'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { KeyRound } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [devResetUrl, setDevResetUrl] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setDevResetUrl('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as {
        message?: string;
        devResetUrl?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? 'Unable to process request');
      } else {
        setMessage(
          data.message ?? 'If an account matches that email, reset instructions are ready.'
        );
        if (data.devResetUrl) {
          setDevResetUrl(data.devResetUrl);
        }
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
        <span className="font-mono-label inline-block rounded-full border border-[#252525]/20 bg-[#FFE58A] px-3 py-1 text-[11px] font-semibold">
          ACCOUNT RECOVERY
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-[#252525]">
          Reset your password
        </h1>
        <p className="mt-1 text-sm text-[#252525]/70">
          Enter your account email to generate a secure password reset link.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <p className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {error}
            </p>
          )}
          {message && (
            <div className="rounded-xl border border-[#252525]/20 bg-[#B9E7B0]/45 px-4 py-3 text-xs text-[#252525]">
              <p className="font-semibold">{message}</p>
              {devResetUrl && (
                <div className="mt-2 border-t border-[#252525]/15 pt-2">
                  <p className="font-mono-label text-[10px] uppercase text-[#252525]/65">
                    Local Dev Preview Link:
                  </p>
                  <Link
                    href={devResetUrl}
                    className="mt-1 inline-block font-bold text-[#4788F5] underline break-all"
                  >
                    Continue to Reset Password →
                  </Link>
                </div>
              )}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold text-[#252525]">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-[#252525]/25 bg-[#FAFAF5] px-4 py-2.5 text-sm focus:border-[#4788F5] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#252525] bg-[#4788F5] px-5 py-3 text-sm font-bold text-white shadow-[2px_2px_0px_#252525] disabled:opacity-60"
          >
            <KeyRound className="h-4 w-4" />
            {submitting ? 'Generating...' : 'Send Reset Link'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#252525]/70">
          Remembered it?{' '}
          <Link href="/login" className="font-bold text-[#4788F5] hover:underline">
            Back to Log in
          </Link>
        </p>
      </div>
    </div>
  );
}

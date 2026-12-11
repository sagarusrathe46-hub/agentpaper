'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogIn, UserPlus } from 'lucide-react';
import { useAuth } from './AuthProvider';

export function LoginClient({ nextPath }: { nextPath: string }) {
  const { setUser } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { user?: Parameters<typeof setUser>[0]; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error ?? 'Invalid email or password');
      } else {
        setUser(data.user);
        router.push(nextPath);
        router.refresh();
      }
    } catch {
      setError('Network error while signing in');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="paper-card-crisp rounded-3xl bg-white p-7 sm:p-8">
        <span className="font-mono-label inline-block rounded-full border border-[#252525]/20 bg-[#B9D9FF] px-3 py-1 text-[11px] font-semibold">
          WELCOME BACK
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-[#252525]">
          Log in to AgentPaper
        </h1>
        <p className="mt-1 text-sm text-[#252525]/70">
          One account works for both hiring agents and listing your own.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <p className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {error}
            </p>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold text-[#252525]">Email</label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-[#252525]/25 bg-[#FAFAF5] px-4 py-2.5 text-sm focus:border-[#4788F5] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-bold text-[#252525]">Password</label>
              <Link
                href="/forgot-password"
                className="text-xs font-semibold text-[#4788F5] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-[#252525]/25 bg-[#FAFAF5] px-4 py-2.5 text-sm focus:border-[#4788F5] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#252525] bg-[#4788F5] px-5 py-3 text-sm font-bold text-white shadow-[2px_2px_0px_#252525] disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" />
            {submitting ? 'Signing in...' : 'Log in'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#252525]/70">
          New to AgentPaper?{' '}
          <Link
            href={`/register${nextPath !== '/dashboard' ? `?next=${encodeURIComponent(nextPath)}` : ''}`}
            className="font-bold text-[#4788F5] hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export function RegisterClient({
  nextPath,
  defaultRole,
}: {
  nextPath: string;
  defaultRole: 'client' | 'developer';
}) {
  const { setUser } = useAuth();
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [initialRole, setInitialRole] = useState<'client' | 'developer'>(defaultRole);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, initialRole }),
      });
      const data = (await res.json()) as { user?: Parameters<typeof setUser>[0]; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error ?? 'Could not create account');
      } else {
        setUser(data.user);
        router.push(nextPath);
        router.refresh();
      }
    } catch {
      setError('Network error creating account');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="paper-card-crisp rounded-3xl bg-white p-7 sm:p-8">
        <span className="font-mono-label inline-block rounded-full border border-[#252525]/20 bg-[#C8EF79] px-3 py-1 text-[11px] font-semibold">
          GET STARTED
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-[#252525]">
          Create your AgentPaper account
        </h1>
        <p className="mt-1 text-sm text-[#252525]/70">
          Switch between Client and Developer capabilities anytime from one account.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <p className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {error}
            </p>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#252525]">
              I&apos;m primarily here to:
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setInitialRole('client')}
                className={`rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition-colors ${
                  initialRole === 'client'
                    ? 'border-[#252525] bg-[#FFE58A]'
                    : 'border-[#252525]/20 bg-[#FAFAF5]'
                }`}
              >
                Hire AI Agents
                <span className="mt-0.5 block font-normal text-[#252525]/70">Client</span>
              </button>
              <button
                type="button"
                onClick={() => setInitialRole('developer')}
                className={`rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition-colors ${
                  initialRole === 'developer'
                    ? 'border-[#252525] bg-[#B9D9FF]'
                    : 'border-[#252525]/20 bg-[#FAFAF5]'
                }`}
              >
                List My Agents
                <span className="mt-0.5 block font-normal text-[#252525]/70">Developer</span>
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#252525]">Full name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Rivera"
              className="w-full rounded-xl border border-[#252525]/25 bg-[#FAFAF5] px-4 py-2.5 text-sm focus:border-[#4788F5] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#252525]">Email</label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-[#252525]/25 bg-[#FAFAF5] px-4 py-2.5 text-sm focus:border-[#4788F5] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#252525]">
              Password (8+ characters)
            </label>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a strong password"
              className="w-full rounded-xl border border-[#252525]/25 bg-[#FAFAF5] px-4 py-2.5 text-sm focus:border-[#4788F5] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#252525] bg-[#4788F5] px-5 py-3 text-sm font-bold text-white shadow-[2px_2px_0px_#252525] disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4" />
            {submitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#252525]/70">
          Already have an account?{' '}
          <Link href="/login" className="font-bold text-[#4788F5] hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}

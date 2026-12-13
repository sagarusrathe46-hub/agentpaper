'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, FileText, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { BRAND } from '@/lib/brand';
import { CATEGORIES } from '@/lib/constants';
import type { TaskListing } from '@/lib/marketplace';

const DRAFT_STORAGE_KEY = 'agentpaper_task_draft';

export default function PostTaskPage() {
  const { user, switchRole } = useAuth();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [expectedDeliverables, setExpectedDeliverables] = useState('');
  const [budgetRange, setBudgetRange] = useState('');
  const [desiredDeadline, setDesiredDeadline] = useState('');
  const [requiredSkillsRaw, setRequiredSkillsRaw] = useState('');
  const [referenceLinksRaw, setReferenceLinksRaw] = useState('');
  const [contactPreference, setContactPreference] = useState<
    'Platform Inquiry' | 'Email' | 'WhatsApp' | 'Telegram' | 'Discord'
  >('Platform Inquiry');
  const [contactHandle, setContactHandle] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [publishedTask, setPublishedTask] = useState<TaskListing | null>(null);

  // Restore draft after hydration if user paused to log in
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = sessionStorage.getItem(DRAFT_STORAGE_KEY);
        if (!saved) return;
        const d = JSON.parse(saved) as Record<string, string>;
        if (d.title) setTitle(d.title);
        if (d.description) setDescription(d.description);
        if (d.category) setCategory(d.category);
        if (d.expectedDeliverables) setExpectedDeliverables(d.expectedDeliverables);
        if (d.budgetRange) setBudgetRange(d.budgetRange);
        if (d.desiredDeadline) setDesiredDeadline(d.desiredDeadline);
        if (d.requiredSkillsRaw) setRequiredSkillsRaw(d.requiredSkillsRaw);
        if (d.referenceLinksRaw) setReferenceLinksRaw(d.referenceLinksRaw);
        if (
          d.contactPreference === 'Platform Inquiry' ||
          d.contactPreference === 'Email' ||
          d.contactPreference === 'WhatsApp' ||
          d.contactPreference === 'Telegram' ||
          d.contactPreference === 'Discord'
        ) {
          setContactPreference(d.contactPreference);
        }
        if (d.contactHandle) setContactHandle(d.contactHandle);
      } catch {
        // ignore invalid draft
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const saveDraftBeforeAuth = () => {
    try {
      sessionStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({
          title,
          description,
          category,
          expectedDeliverables,
          budgetRange,
          desiredDeadline,
          requiredSkillsRaw,
          referenceLinksRaw,
          contactPreference,
          contactHandle,
        })
      );
    } catch {
      // ignore storage errors
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!user) {
      saveDraftBeforeAuth();
      setError('Please sign in or create an account first so developers can reply to your task.');
      return;
    }

    setSubmitting(true);
    try {
      if (!user.roles.includes('client')) {
        await switchRole('client');
      }

      const requiredSkills = requiredSkillsRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const referenceLinks = referenceLinksRaw
        .split(/\n|,/)
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          category,
          expectedDeliverables,
          budgetRange,
          desiredDeadline,
          requiredSkills,
          referenceLinks,
          contactPreference,
          contactHandle,
        }),
      });

      const data = (await res.json()) as { task?: TaskListing; error?: string };
      if (!res.ok || !data.task) {
        setError(data.error ?? 'Could not publish your task');
      } else {
        sessionStorage.removeItem(DRAFT_STORAGE_KEY);
        setPublishedTask(data.task);
      }
    } catch {
      setError('Network error publishing task');
    } finally {
      setSubmitting(false);
    }
  };

  if (publishedTask) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.97, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="paper-card-crisp rounded-3xl bg-white p-8 sm:p-10"
        >
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border-[1.5px] border-[#252525] bg-[#B9E7B0]">
            <CheckCircle2 className="h-6 w-6 text-[#252525]" />
          </div>

          <h1 className="mt-4 text-3xl font-extrabold text-[#252525]">
            Your task is live!
          </h1>
          <p className="mt-2 text-sm text-[#252525]/75">
            Independent AI developers can now discover your brief on Find Work, submit proposals, or reach out via your preferred contact method.
          </p>

          <div className="mt-6 rounded-2xl border border-[#252525]/15 bg-[#FAFAF5] p-5 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-label rounded-full border border-[#252525]/15 bg-[#FFE58A] px-2.5 py-0.5 text-[11px] font-semibold">
                {publishedTask.category}
              </span>
              {publishedTask.budgetRange && (
                <span className="font-mono-label text-xs text-[#252525]/70">
                  Budget: {publishedTask.budgetRange}
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-[#252525]">{publishedTask.title}</h2>
            <p className="text-sm text-[#252525]/80">{publishedTask.description}</p>
            <p className="text-xs text-[#252525]/65">
              <strong>Deliverables:</strong> {publishedTask.expectedDeliverables}
            </p>
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="/work"
              className="inline-flex items-center gap-2 rounded-xl border-[1.5px] border-[#252525] bg-[#4788F5] px-5 py-3 text-sm font-bold text-white shadow-[2px_2px_0px_#252525]"
            >
              View on Find Work
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl border-[1.5px] border-[#252525]/25 bg-white px-5 py-3 text-sm font-bold text-[#252525]"
            >
              Manage in Dashboard
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <span className="font-mono-label inline-block rounded-full border border-[#252525]/20 bg-[#FFE58A] px-3 py-1 text-[11px] font-semibold">
        SIMPLE TASK BRIEF
      </span>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#252525] sm:text-4xl">
        Post a Task
      </h1>
      <p className="mt-2 text-sm text-[#252525]/75 sm:text-base">
        No AI jargon required. Explain what you want off your plate, and independent agent builders will pitch you directly.
      </p>

      {!user && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[1.5px] border-[#252525] bg-[#B9D9FF]/45 p-4">
          <div className="flex items-start gap-2.5">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#252525]" />
            <div className="text-xs leading-relaxed text-[#252525]">
              <p className="font-bold">Sign in before publishing</p>
              <p className="text-[#252525]/75">
                You can draft everything below right now—your inputs stay saved while you log in.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Link
              href="/login?next=/post-task"
              onClick={saveDraftBeforeAuth}
              className="rounded-lg border-[1.5px] border-[#252525] bg-white px-3.5 py-2 text-xs font-bold"
            >
              Log in
            </Link>
            <Link
              href="/register?next=/post-task"
              onClick={saveDraftBeforeAuth}
              className="rounded-lg border-[1.5px] border-[#252525] bg-[#4788F5] px-3.5 py-2 text-xs font-bold text-white"
            >
              Create Account
            </Link>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="paper-card-crisp mt-7 space-y-6 rounded-3xl bg-white p-6 sm:p-8"
      >
        {error && (
          <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-sm font-bold text-[#252525]">
            Task title *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Weekly competitor pricing check saved into Notion"
            className="w-full rounded-xl border border-[#252525]/25 bg-[#FAFAF5] px-4 py-3 text-sm focus:border-[#4788F5] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-bold text-[#252525]">
            What needs to be done? *
          </label>
          <textarea
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe your workflow in plain words: what goes in, what should happen, and what saves you time..."
            className="w-full rounded-xl border border-[#252525]/25 bg-[#FAFAF5] px-4 py-3 text-sm focus:border-[#4788F5] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-bold text-[#252525]">
              Category *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-[#252525]/25 bg-[#FAFAF5] px-4 py-3 text-sm focus:border-[#4788F5] focus:bg-white focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-bold text-[#252525]">
              Expected deliverables *
            </label>
            <input
              type="text"
              required
              value={expectedDeliverables}
              onChange={(e) => setExpectedDeliverables(e.target.value)}
              placeholder="e.g. Working automation + short setup guide"
              className="w-full rounded-xl border border-[#252525]/25 bg-[#FAFAF5] px-4 py-3 text-sm focus:border-[#4788F5] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-[#252525]">
              Budget range <span className="font-normal text-[#252525]/55">(optional)</span>
            </label>
            <input
              type="text"
              value={budgetRange}
              onChange={(e) => setBudgetRange(e.target.value)}
              placeholder="e.g. ₹5,000 - ₹10,000 or open to quotes"
              className="w-full rounded-xl border border-[#252525]/20 bg-white px-4 py-3 text-sm focus:border-[#4788F5] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-[#252525]">
              Desired deadline <span className="font-normal text-[#252525]/55">(optional)</span>
            </label>
            <input
              type="text"
              value={desiredDeadline}
              onChange={(e) => setDesiredDeadline(e.target.value)}
              placeholder="e.g. Within 2 weeks"
              className="w-full rounded-xl border border-[#252525]/20 bg-white px-4 py-3 text-sm focus:border-[#4788F5] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-semibold text-[#252525]">
            Required skills <span className="font-normal text-[#252525]/55">(optional, comma-separated)</span>
          </label>
          <input
            type="text"
            value={requiredSkillsRaw}
            onChange={(e) => setRequiredSkillsRaw(e.target.value)}
            placeholder="e.g. Notion API, Browser Scraping, Slack"
            className="w-full rounded-xl border border-[#252525]/20 bg-white px-4 py-3 text-sm focus:border-[#4788F5] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-semibold text-[#252525]">
            Reference links <span className="font-normal text-[#252525]/55">(optional, one URL per line)</span>
          </label>
          <textarea
            rows={2}
            value={referenceLinksRaw}
            onChange={(e) => setReferenceLinksRaw(e.target.value)}
            placeholder="https://docs.example.com/example-output"
            className="w-full rounded-xl border border-[#252525]/20 bg-white px-4 py-3 text-sm focus:border-[#4788F5] focus:outline-none"
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-bold text-[#252525]">
              Contact preference *
            </label>
            <select
              value={contactPreference}
              onChange={(e) =>
                setContactPreference(
                  e.target.value as
                    | 'Platform Inquiry'
                    | 'Email'
                    | 'WhatsApp'
                    | 'Telegram'
                    | 'Discord'
                )
              }
              className="w-full rounded-xl border border-[#252525]/25 bg-white px-4 py-3 text-sm focus:border-[#4788F5] focus:outline-none"
            >
              <option value="Platform Inquiry">AgentPaper Proposals (Recommended)</option>
              <option value="Email">Email</option>
              <option value="WhatsApp">WhatsApp</option>
              <option value="Telegram">Telegram</option>
              <option value="Discord">Discord</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-[#252525]">
              Contact handle / detail <span className="font-normal text-[#252525]/55">(optional)</span>
            </label>
            <input
              type="text"
              value={contactHandle}
              onChange={(e) => setContactHandle(e.target.value)}
              placeholder={
                contactPreference === 'Platform Inquiry'
                  ? 'Developers will pitch in your dashboard'
                  : `Your ${contactPreference} handle`
              }
              className="w-full rounded-xl border border-[#252525]/20 bg-white px-4 py-3 text-sm focus:border-[#4788F5] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-[#252525]/12 bg-[#FAFAF5] p-4 text-xs text-[#252525]/75">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#4788F5]" />
          <p>{BRAND.directPaymentNotice}</p>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#252525] bg-[#4788F5] px-6 py-3.5 text-sm font-bold text-white shadow-[3px_3px_0px_#252525] transition-transform hover:-translate-y-0.5 disabled:opacity-60"
        >
          <FileText className="h-4 w-4" />
          {submitting ? 'Publishing...' : 'Publish My Task'}
        </button>
      </form>
    </div>
  );
}

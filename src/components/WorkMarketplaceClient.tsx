'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  ExternalLink,
  IndianRupee,
  Search,
  Send,
  X,
} from 'lucide-react';
import { CATEGORIES } from '@/lib/constants';
import type { AgentListing, TaskListing } from '@/lib/marketplace';
import { useAuth } from './AuthProvider';

export function WorkMarketplaceClient({
  initialTasks,
  myAgents,
}: {
  initialTasks: TaskListing[];
  myAgents: AgentListing[];
}) {
  const { user, switchRole } = useAuth();
  const [tasks, setTasks] = useState<TaskListing[]>(initialTasks);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(false);
  const didMountRef = useRef(false);

  // Proposal Modal State
  const [activeTask, setActiveTask] = useState<TaskListing | null>(null);
  const [proposedSolution, setProposedSolution] = useState('');
  const [estimatedDelivery, setEstimatedDelivery] = useState('3-5 days');
  const [proposedPrice, setProposedPrice] = useState('');
  const [selectedAgentId, setSelectedAgentId] = useState<string>(myAgents[0]?.id ?? '');
  const [contactDetails, setContactDetails] = useState(user?.email ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sentSuccess, setSentSuccess] = useState(false);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set('q', query.trim());
        if (category !== 'All') params.set('category', category);
        const res = await fetch(`/api/tasks?${params.toString()}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as { tasks: TaskListing[] };
          setTasks(data.tasks);
        }
      } catch {
        // ignore abort
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, category]);

  const openProposalModal = (task: TaskListing) => {
    setActiveTask(task);
    setError('');
    setSentSuccess(false);
    setContactDetails(user?.contactInfo.email || user?.email || '');
  };

  const handleSubmitProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTask || !user) return;
    setError('');
    setSubmitting(true);

    try {
      if (!user.roles.includes('developer')) {
        await switchRole('developer');
      }

      const res = await fetch('/api/proposals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskId: activeTask.id,
          agentId: selectedAgentId || null,
          proposedSolution,
          estimatedDelivery,
          proposedPrice,
          contactDetails,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Could not submit proposal');
      } else {
        setSentSuccess(true);
        setProposedSolution('');
        setProposedPrice('');
        setTasks((prev) =>
          prev.map((t) =>
            t.id === activeTask.id ? { ...t, proposalCount: t.proposalCount + 1 } : t
          )
        );
      }
    } catch {
      setError('Network error submitting proposal');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="font-mono-label inline-block rounded-full border border-[#252525]/20 bg-[#C8EF79] px-3 py-1 text-[11px] font-semibold">
            TASK MARKETPLACE
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#252525] sm:text-4xl">
            Find Work
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#252525]/75 sm:text-base">
            Browse real tasks posted by clients looking for AI agents. Pitch your solution and negotiate directly.
          </p>
        </div>

        <div className="flex gap-2.5">
          <Link
            href="/list-agent"
            className="rounded-xl border-[1.5px] border-[#252525]/25 bg-white px-4 py-2.5 text-xs font-bold text-[#252525] hover:border-[#252525]"
          >
            List Your Agent
          </Link>
          <Link
            href="/post-task"
            className="rounded-xl border-[1.5px] border-[#252525] bg-[#4788F5] px-4 py-2.5 text-xs font-bold text-white shadow-[2px_2px_0px_#252525]"
          >
            Post a Task
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#252525]/45" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search client tasks by skill, deliverable, or keyword..."
            className="w-full rounded-xl border-[1.5px] border-[#252525]/20 bg-white py-3 pl-10 pr-4 text-sm focus:border-[#4788F5] focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter tasks by category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border-[1.5px] border-[#252525]/20 bg-white px-4 py-3 text-sm font-medium text-[#252525] focus:border-[#4788F5] focus:outline-none sm:w-60"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Task list */}
      {loading ? (
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="paper-card h-60 animate-pulse rounded-2xl bg-white p-6" />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <div className="paper-card mt-10 rounded-2xl bg-white p-10 text-center">
          <Briefcase className="mx-auto h-8 w-8 text-[#252525]/40" />
          <p className="mt-3 text-lg font-bold text-[#252525]">No tasks match your filter</p>
          <p className="mt-1 text-sm text-[#252525]/65">
            Try switching back to All Categories or clearing your search.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {tasks.map((task) => {
            const isOwnTask = user?.id === task.clientId;
            return (
              <motion.article
                key={task.id}
                whileHover={{ y: -3 }}
                transition={{ duration: 0.16 }}
                className="paper-card flex min-w-0 w-full flex-col justify-between overflow-hidden rounded-2xl bg-white p-5 sm:p-6"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-label rounded-md border border-[#252525]/15 bg-[#FFE58A] px-2.5 py-0.5 text-[10px] font-semibold">
                        {task.category}
                      </span>
                      {task.isDemo && (
                        <span className="font-mono-label rounded-md border border-[#252525]/12 bg-[#FAFAF5] px-2 py-0.5 text-[10px] text-[#252525]/60">
                          Demo Brief
                        </span>
                      )}
                    </div>
                    <span className="font-mono-label text-[11px] text-[#252525]/55">
                      {new Date(task.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>

                  <h2 className="mt-3 text-lg font-bold leading-snug text-[#252525]">
                    {task.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#252525]/80">
                    {task.description}
                  </p>

                  <div className="mt-3 rounded-xl border border-[#252525]/10 bg-[#FAFAF5] p-3 text-xs text-[#252525]/80">
                    <span className="font-semibold text-[#252525]">Deliverables: </span>
                    {task.expectedDeliverables}
                  </div>

                  {task.requiredSkills.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {task.requiredSkills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md border border-[#252525]/15 bg-[#EEF5FF] px-2 py-0.5 text-[11px] font-medium text-[#252525]"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}

                  {task.referenceLinks.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {task.referenceLinks.map((url) => (
                        <a
                          key={url}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#4788F5] hover:underline"
                        >
                          Reference link <ExternalLink className="h-3 w-3" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-5 border-t border-[#252525]/10 pt-4">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#252525]/70">
                    {task.budgetRange && (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#252525]">
                        <IndianRupee className="h-3.5 w-3.5 text-[#4788F5]" />
                        {task.budgetRange}
                      </span>
                    )}
                    {task.desiredDeadline && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {task.desiredDeadline}
                      </span>
                    )}
                    <span>
                      Contact: <strong>{task.contactPreference}</strong>
                    </span>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3">
                    <span className="font-mono-label text-[11px] text-[#252525]/60">
                      Posted by {task.clientName} · {task.proposalCount}{' '}
                      {task.proposalCount === 1 ? 'proposal' : 'proposals'}
                    </span>

                    {isOwnTask ? (
                      <Link
                        href="/dashboard"
                        className="rounded-lg border border-[#252525]/25 bg-[#FAFAF5] px-3.5 py-2 text-xs font-semibold text-[#252525]"
                      >
                        Manage in Dashboard
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openProposalModal(task)}
                        className="inline-flex items-center gap-1.5 rounded-lg border-[1.5px] border-[#252525] bg-[#C8EF79] px-4 py-2 text-xs font-bold text-[#252525] shadow-[2px_2px_0px_#252525] transition-transform hover:-translate-y-0.5"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Send Proposal
                      </button>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Proposal Modal */}
      <AnimatePresence>
        {activeTask && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#252525]/35 p-4 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="paper-card-crisp relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6"
            >
              <button
                type="button"
                onClick={() => setActiveTask(null)}
                aria-label="Close proposal modal"
                className="absolute right-4 top-4 rounded-lg border border-[#252525]/15 p-1.5 text-[#252525]/70 hover:bg-[#FAFAF5]"
              >
                <X className="h-4 w-4" />
              </button>

              <span className="font-mono-label inline-block rounded-full border border-[#252525]/15 bg-[#C8EF79] px-2.5 py-0.5 text-[10px] font-semibold">
                SEND PROPOSAL
              </span>
              <h2 className="mt-2 pr-8 text-lg font-bold text-[#252525]">
                {activeTask.title}
              </h2>
              <p className="mt-1 text-xs text-[#252525]/65">
                Client preference: {activeTask.contactPreference}
                {activeTask.contactHandle ? ` (${activeTask.contactHandle})` : ''}
              </p>

              {sentSuccess ? (
                <div className="mt-5 rounded-xl border border-[#252525]/15 bg-[#B9E7B0]/45 p-5 text-center">
                  <CheckCircle2 className="mx-auto h-8 w-8 text-[#252525]" />
                  <h3 className="mt-2 font-bold text-[#252525]">Proposal submitted!</h3>
                  <p className="mt-1 text-xs text-[#252525]/75">
                    The client can now review your proposal and contact you directly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTask(null)}
                    className="mt-4 rounded-lg border-[1.5px] border-[#252525] bg-white px-4 py-2 text-xs font-bold"
                  >
                    Back to Find Work
                  </button>
                </div>
              ) : !user ? (
                <div className="mt-5 rounded-xl border border-[#252525]/15 bg-[#B9D9FF]/35 p-5">
                  <p className="text-sm font-bold text-[#252525]">
                    Sign in as a developer to submit a proposal
                  </p>
                  <p className="mt-1 text-xs text-[#252525]/75">
                    One account works for both posting tasks and pitching agents.
                  </p>
                  <div className="mt-4 flex gap-2">
                    <Link
                      href="/login?next=/work"
                      className="rounded-lg border-[1.5px] border-[#252525] bg-[#4788F5] px-4 py-2 text-xs font-bold text-white"
                    >
                      Log in
                    </Link>
                    <Link
                      href="/register?role=developer&next=/work"
                      className="rounded-lg border border-[#252525]/25 bg-white px-4 py-2 text-xs font-bold"
                    >
                      Join as Developer
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmitProposal} className="mt-5 space-y-3.5">
                  {error && (
                    <p className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700">
                      {error}
                    </p>
                  )}

                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#252525]">
                      Proposed solution *
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={proposedSolution}
                      onChange={(e) => setProposedSolution(e.target.value)}
                      placeholder="Explain how your agent or build solves this task..."
                      className="w-full rounded-xl border border-[#252525]/25 px-3 py-2 text-sm focus:border-[#4788F5] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-[#252525]">
                        Estimated delivery *
                      </label>
                      <input
                        type="text"
                        required
                        value={estimatedDelivery}
                        onChange={(e) => setEstimatedDelivery(e.target.value)}
                        placeholder="e.g. 4 days"
                        className="w-full rounded-xl border border-[#252525]/25 px-3 py-2 text-sm focus:border-[#4788F5] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-[#252525]">
                        Proposed price *
                      </label>
                      <input
                        type="text"
                        required
                        value={proposedPrice}
                        onChange={(e) => setProposedPrice(e.target.value)}
                        placeholder="e.g. ₹6,500 fixed"
                        className="w-full rounded-xl border border-[#252525]/25 px-3 py-2 text-sm focus:border-[#4788F5] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#252525]">
                      Relevant agent <span className="font-normal text-[#252525]/55">(optional)</span>
                    </label>
                    <select
                      value={selectedAgentId}
                      onChange={(e) => setSelectedAgentId(e.target.value)}
                      className="w-full rounded-xl border border-[#252525]/25 bg-white px-3 py-2 text-sm focus:border-[#4788F5] focus:outline-none"
                    >
                      <option value="">Custom build / no existing listing</option>
                      {myAgents.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name} ({a.category})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#252525]">
                      Your contact details *
                    </label>
                    <input
                      type="text"
                      required
                      value={contactDetails}
                      onChange={(e) => setContactDetails(e.target.value)}
                      placeholder="Email, Telegram, Discord, or WhatsApp..."
                      className="w-full rounded-xl border border-[#252525]/25 px-3 py-2 text-sm focus:border-[#4788F5] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-xl border-[1.5px] border-[#252525] bg-[#4788F5] px-4 py-3 text-sm font-bold text-white shadow-[2px_2px_0px_#252525] disabled:opacity-60"
                  >
                    {submitting ? 'Sending Proposal...' : 'Submit Proposal'}
                  </button>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

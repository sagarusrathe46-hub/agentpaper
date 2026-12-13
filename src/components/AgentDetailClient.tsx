'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Clock,
  Code2,
  Crown,
  ExternalLink,
  Film,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { BRAND } from '@/lib/brand';
import { formatAgentPrice } from '@/lib/currency';
import type {
  AgentListing,
  AgentReview,
  PublicDeveloperSummary,
} from '@/lib/marketplace';
import { AgentAvatar } from './AgentAvatar';
import { useAuth } from './AuthProvider';
import { ContactDeveloperModal } from './ContactDeveloperModal';

const PRICING_DISPLAY: Record<string, string> = {
  fixed: 'Fixed Price',
  hourly: 'Hourly Rate',
  subscription: 'Monthly Subscription',
  custom: 'Custom Quote',
};

export function AgentDetailClient({
  agent,
  developer,
  initialReviews,
  initialSaved,
}: {
  agent: AgentListing;
  developer: PublicDeveloperSummary;
  initialReviews: AgentReview[];
  initialSaved: boolean;
}) {
  const { user } = useAuth();
  const router = useRouter();
  const [contactOpen, setContactOpen] = useState(false);
  const [saved, setSaved] = useState(initialSaved);
  const [reviews, setReviews] = useState(initialReviews);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewSaving, setReviewSaving] = useState(false);

  const priceLine = formatAgentPrice(agent.pricingModel, agent.startingPrice);

  const handleSave = async () => {
    const res = await fetch(`/api/agents/${agent.id}/save`, { method: 'POST' });
    if (res.status === 401) {
      router.push(`/login?next=/agents/${agent.slug}`);
      return;
    }
    if (res.ok) {
      const data = (await res.json()) as { saved: boolean };
      setSaved(data.saved);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError('');
    setReviewSaving(true);
    try {
      const res = await fetch(`/api/agents/${agent.id}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating, comment }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setReviewError(data.error ?? 'Could not submit review');
      } else {
        setComment('');
        // Refresh full detail
        const detailRes = await fetch(`/api/agents/${agent.id}`);
        if (detailRes.ok) {
          const detail = (await detailRes.json()) as { reviews: AgentReview[] };
          setReviews(detail.reviews);
        }
        router.refresh();
      }
    } catch {
      setReviewError('Network error submitting review');
    } finally {
      setReviewSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Link
        href="/agents"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#252525]/70 hover:text-[#252525]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Explore Agents
      </Link>

      {agent.status !== 'published' && (
        <div className="mt-4 rounded-xl border border-[#252525]/25 bg-[#FFE58A] px-4 py-2.5 text-xs font-semibold">
          Preview Mode: This agent is currently <strong>{agent.status}</strong> and only visible to you.
        </div>
      )}

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        {/* Left Main Content */}
        <div className="space-y-6 lg:col-span-8">
          {/* Header Card */}
          <div className="paper-card-crisp rounded-2xl bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <AgentAvatar style={agent.avatarStyle} name={agent.name} size="lg" />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-label rounded-full border border-[#252525]/20 bg-[#B9D9FF] px-3 py-0.5 text-[11px] font-semibold">
                      {agent.category}
                    </span>
                    <span className="font-mono-label rounded-full border border-[#252525]/15 bg-[#B9E7B0] px-2.5 py-0.5 text-[11px] font-semibold capitalize">
                      {agent.availability}
                    </span>
                    {agent.isDemo && (
                      <span className="font-mono-label rounded-full border border-[#252525]/15 bg-[#FAFAF5] px-2.5 py-0.5 text-[10px] text-[#252525]/65">
                        Demo Listing
                      </span>
                    )}
                  </div>
                  <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#252525]">
                    {agent.name}
                  </h1>
                  <p className="mt-1 text-sm text-[#252525]/70">
                    Built independently by{' '}
                    <span className="font-semibold text-[#252525]">
                      {developer.name}
                    </span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSave}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  saved
                    ? 'border-[#252525] bg-[#FFE58A] text-[#252525]'
                    : 'border-[#252525]/20 bg-[#FAFAF5] text-[#252525] hover:border-[#252525]'
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" fill={saved ? 'currentColor' : 'none'} />
                {saved ? 'Saved' : 'Save Agent'}
              </button>
            </div>

            <p className="mt-5 text-base leading-relaxed text-[#252525]/85">
              {agent.shortDescription}
            </p>
          </div>

          {/* Overview & What it does */}
          <div className="paper-card rounded-2xl bg-white p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="text-lg font-bold text-[#252525]">Overview & What This Agent Does</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#252525]/80">
                {agent.overview}
              </p>
            </div>

            {agent.problemsSolved && (
              <div className="rounded-xl border border-[#252525]/12 bg-[#FAFAF5] p-4">
                <h3 className="text-sm font-bold text-[#252525]">Problems It Solves</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#252525]/80">
                  {agent.problemsSolved}
                </p>
              </div>
            )}

            {agent.useCases.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-[#252525]">Example Use Cases</h3>
                <ul className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  {agent.useCases.map((uc) => (
                    <li
                      key={uc}
                      className="flex items-start gap-2 rounded-xl border border-[#252525]/12 bg-[#FAFAF5] p-3 text-sm text-[#252525]/85"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4788F5]" />
                      <span>{uc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {agent.tasksCompleted.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-[#252525]">Tasks It Can Complete</h3>
                <ul className="mt-2 space-y-1.5 text-sm text-[#252525]/80">
                  {agent.tasksCompleted.map((task) => (
                    <li key={task} className="flex items-center gap-2">
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#4788F5]" />
                      <span>{task}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Skills & Tech Stack */}
          <div className="paper-card rounded-2xl bg-white p-6 sm:p-8">
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#252525]/65">
                  Skills & Capabilities
                </h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {agent.capabilities.length > 0 ? (
                    agent.capabilities.map((cap) => (
                      <span
                        key={cap}
                        className="rounded-lg border border-[#252525]/15 bg-[#EEF5FF] px-3 py-1 text-xs font-semibold text-[#252525]"
                      >
                        {cap}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-[#252525]/55">Not specified</span>
                  )}
                </div>
              </div>

              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#252525]/65">
                  Technologies Used
                </h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {agent.tools.length > 0 ? (
                    agent.tools.map((tool) => (
                      <span
                        key={tool}
                        className="font-mono-label rounded-lg border border-[#252525]/15 bg-[#FAFAF5] px-3 py-1 text-xs font-medium text-[#252525]"
                      >
                        {tool}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-[#252525]/55">Not specified</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Portfolio, Demo, Video & Screenshots */}
          {(agent.demoUrl ||
            agent.githubUrl ||
            agent.videoUrl ||
            agent.screenshots.length > 0 ||
            developer.portfolioLinks.length > 0) && (
            <div className="paper-card rounded-2xl bg-white p-6 sm:p-8 space-y-4">
              <h2 className="text-lg font-bold text-[#252525]">
                Demos, Links & Portfolio
              </h2>

              <div className="flex flex-wrap gap-3">
                {agent.demoUrl && (
                  <a
                    href={agent.demoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#252525]/20 bg-[#B9D9FF]/45 px-4 py-2 text-xs font-semibold text-[#252525] hover:border-[#252525]"
                  >
                    Live Demo
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                {agent.githubUrl && (
                  <a
                    href={agent.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#252525]/20 bg-[#FAFAF5] px-4 py-2 text-xs font-semibold text-[#252525] hover:border-[#252525]"
                  >
                    <Code2 className="h-3.5 w-3.5" />
                    GitHub Repository
                  </a>
                )}
                {agent.videoUrl && (
                  <a
                    href={agent.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#252525]/20 bg-[#FFE58A]/65 px-4 py-2 text-xs font-semibold text-[#252525] hover:border-[#252525]"
                  >
                    <Film className="h-3.5 w-3.5" />
                    Video Walkthrough
                  </a>
                )}
                {developer.portfolioLinks.map((link) => {
                  let hostLabel = link;
                  try {
                    hostLabel = new URL(link).hostname.replace(/^www\./, '');
                  } catch {
                    hostLabel = 'Portfolio';
                  }
                  return (
                    <a
                      key={link}
                      href={link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#252525]/20 bg-white px-4 py-2 text-xs font-semibold text-[#252525] hover:border-[#252525]"
                    >
                      {hostLabel}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  );
                })}
              </div>

              {agent.screenshots.length > 0 && (
                <div className="grid gap-3 pt-2 sm:grid-cols-2">
                  {agent.screenshots.map((src, idx) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={`${src}-${idx}`}
                      src={src}
                      alt={`${agent.name} screenshot ${idx + 1}`}
                      className="h-44 w-full rounded-xl border border-[#252525]/15 object-cover"
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Verified Reviews Section */}
          <div className="paper-card rounded-2xl bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[#252525]">
                Verified User Reviews ({reviews.length})
              </h2>
              <span className="font-mono-label rounded-full border border-[#252525]/15 bg-[#FAFAF5] px-2.5 py-0.5 text-[10px] font-semibold text-[#252525]/70">
                VERIFIED ACCOUNTS ONLY
              </span>
            </div>

            {reviews.length === 0 ? (
              <p className="mt-3 text-sm text-[#252525]/65">
                No verified user reviews yet. Reviews appear only after real signed-in users submit feedback.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-xl border border-[#252525]/12 bg-[#FAFAF5] p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-[#252525]">
                        {rev.authorName}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#252525]">
                        <Star className="h-3.5 w-3.5 fill-[#FFE58A] text-[#252525]" />
                        {rev.rating}/5
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-[#252525]/80">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}

            {user && user.id !== developer.id && (
              <form onSubmit={handleReviewSubmit} className="mt-6 border-t border-[#252525]/10 pt-5 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#252525]/70">
                  Leave a Verified Review
                </p>
                {reviewError && (
                  <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                    {reviewError}
                  </p>
                )}
                <div className="flex items-center gap-3">
                  <label className="text-xs font-semibold text-[#252525]">Rating:</label>
                  <select
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="rounded-lg border border-[#252525]/25 bg-white px-2.5 py-1.5 text-xs font-semibold"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'Star' : 'Stars'}
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  required
                  rows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share how this agent or developer performed..."
                  className="w-full rounded-xl border border-[#252525]/20 bg-white px-3 py-2 text-sm focus:border-[#4788F5] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={reviewSaving}
                  className="rounded-lg border-[1.5px] border-[#252525] bg-[#C8EF79] px-4 py-2 text-xs font-bold text-[#252525] disabled:opacity-60"
                >
                  {reviewSaving ? 'Submitting...' : 'Submit Verified Review'}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Right Sidebar: Pricing, Hire CTA & Developer Profile */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="paper-card-crisp sticky top-24 rounded-2xl bg-white p-6 space-y-5">
            <div>
              <span className="font-mono-label text-[11px] font-semibold uppercase tracking-wider text-[#4788F5]">
                {PRICING_DISPLAY[agent.pricingModel] ?? 'Pricing'}
              </span>
              <p className="mt-1 text-3xl font-extrabold text-[#252525]">{priceLine}</p>
              <div className="mt-2 flex items-center gap-2 text-xs text-[#252525]/70">
                <Clock className="h-3.5 w-3.5" />
                <span>Estimated delivery: {agent.deliveryEstimate}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setContactOpen(true)}
              className="w-full rounded-xl border-[1.5px] border-[#252525] bg-[#4788F5] px-5 py-3.5 text-sm font-bold text-white shadow-[3px_3px_0px_#252525] transition-transform hover:-translate-y-0.5"
            >
              Hire This Agent
            </button>

            <div className="rounded-xl border border-[#252525]/15 bg-[#FFE58A]/45 p-3.5 text-xs leading-relaxed text-[#252525]/85">
              <div className="mb-1 flex items-center gap-1.5 font-bold text-[#252525]">
                <ShieldCheck className="h-4 w-4 text-[#4788F5]" />
                Direct Payment Notice
              </div>
              {BRAND.directPaymentNotice}
            </div>

            {/* Developer Box */}
            <div className="border-t border-[#252525]/12 pt-5">
              <p className="font-mono-label text-[10px] font-semibold uppercase tracking-wider text-[#252525]/55">
                Independent Developer
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <p className="text-base font-bold text-[#252525]">{developer.name}</p>
                {developer.isPremium && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#252525]/20 bg-[#B9D9FF] px-2 py-0.5 text-[10px] font-bold text-[#252525]">
                    <Crown className="h-3 w-3" /> Premium Developer
                  </span>
                )}
              </div>
              {developer.bio && (
                <p className="mt-1.5 text-xs leading-relaxed text-[#252525]/75">
                  {developer.bio}
                </p>
              )}

              {developer.skills.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {developer.skills.slice(0, 5).map((s) => (
                    <span
                      key={s}
                      className="rounded-md border border-[#252525]/12 bg-[#FAFAF5] px-2 py-0.5 text-[11px] font-medium"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-4">
                <p className="mb-2 text-xs font-semibold text-[#252525]">
                  Public Contact Options:
                </p>
                {developer.publicContacts.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {developer.publicContacts.map((ch) =>
                      ch.href ? (
                        <a
                          key={ch.key}
                          href={ch.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-[#252525]/20 bg-[#FAFAF5] px-2.5 py-1 text-xs font-semibold text-[#252525] hover:border-[#4788F5]"
                        >
                          {ch.label}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span
                          key={ch.key}
                          className="rounded-lg border border-[#252525]/20 bg-[#FAFAF5] px-2.5 py-1 text-xs font-semibold text-[#252525]"
                        >
                          {ch.label}: {ch.value}
                        </span>
                      )
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-[#252525]/60">
                    Contact via the “Hire This Agent” inquiry button above.
                  </p>
                )}
              </div>
            </div>
          </div>
        </aside>
      </div>

      <ContactDeveloperModal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        agentId={agent.id}
        agentName={agent.name}
        developerName={developer.name}
        publicContacts={developer.publicContacts}
      />
    </div>
  );
}

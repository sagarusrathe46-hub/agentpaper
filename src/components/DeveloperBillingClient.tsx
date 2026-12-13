'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Crown,
  Lock,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import { formatINR } from '@/lib/currency';
import type { AgentListing } from '@/lib/marketplace';
import type {
  FeaturedAgentRecord,
  PaymentRequestRecord,
  PaymentType,
  PlatformPaymentSettings,
  PublishingAllowance,
} from '@/lib/monetization';
import { UpiPaymentModal } from './UpiPaymentModal';

export function DeveloperBillingClient({
  initialSubscription,
  initialSettings,
  initialPayments,
  initialPlacements,
  agents,
}: {
  initialSubscription: PublishingAllowance;
  initialSettings: PlatformPaymentSettings;
  initialPayments: PaymentRequestRecord[];
  initialPlacements: FeaturedAgentRecord[];
  agents: AgentListing[];
}) {
  const [sub, setSub] = useState(initialSubscription);
  const [settings, setSettings] = useState(initialSettings);
  const [payments, setPayments] = useState(initialPayments);
  const [placements, setPlacements] = useState(initialPlacements);

  const publishedAgents = agents.filter((a) => a.status === 'published');
  const [selectedAgentId, setSelectedAgentId] = useState(publishedAgents[0]?.id ?? '');

  const [modalConfig, setModalConfig] = useState<{
    open: boolean;
    paymentType: PaymentType;
    amount: number;
    title: string;
    subtitle: string;
    agentId: string | null;
  }>({
    open: false,
    paymentType: 'premium_subscription',
    amount: settings.premiumPrice,
    title: 'Upgrade to Premium Developer',
    subtitle: '',
    agentId: null,
  });

  const [claimMsg, setClaimMsg] = useState('');
  const [claimError, setClaimError] = useState('');
  const [claiming, setClaiming] = useState(false);

  const refreshBilling = async () => {
    const res = await fetch('/api/subscription', { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as {
        subscription: PublishingAllowance;
        settings: PlatformPaymentSettings;
        payments: PaymentRequestRecord[];
        featuredPlacements: FeaturedAgentRecord[];
      };
      setSub(data.subscription);
      setSettings(data.settings);
      setPayments(data.payments);
      setPlacements(data.featuredPlacements);
    }
  };

  const openPaymentModal = (
    paymentType: PaymentType,
    amount: number,
    title: string,
    subtitle: string,
    agentId: string | null = null
  ) => {
    setModalConfig({ open: true, paymentType, amount, title, subtitle, agentId });
  };

  const handleClaimIncludedFeatured = async () => {
    if (!selectedAgentId) return;
    setClaimError('');
    setClaimMsg('');
    setClaiming(true);
    try {
      const res = await fetch('/api/subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'claim_included_featured',
          agentId: selectedAgentId,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setClaimError(data.error ?? 'Unable to claim included featured placement');
      } else {
        setClaimMsg('Included 7-day Featured Placement activated!');
        await refreshBilling();
      }
    } catch {
      setClaimError('Network error');
    } finally {
      setClaiming(false);
    }
  };

  const usagePct = Math.min(100, Math.round((sub.publishedCount / Math.max(1, sub.limit)) * 100));
  const pendingPremium = payments.some(
    (p) => p.paymentType === 'premium_subscription' && p.status === 'pending'
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#252525]/70 hover:text-[#252525]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Dashboard
      </Link>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono-label inline-block rounded-full border border-[#252525]/20 bg-[#FFE58A] px-3 py-1 text-[11px] font-semibold">
            DEVELOPER SUBSCRIPTION &amp; PROMOTIONS
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#252525]">
            Plan, Billing &amp; Agent Promotions
          </h1>
          <p className="mt-1 text-sm text-[#252525]/75">
            Manage your publishing allowance, upgrade to Premium, or boost agent visibility via UPI QR.
          </p>
        </div>
      </div>

      {/* Expiry / Limit Notice */}
      {sub.exceedsFreeLimit && (
        <div className="mt-6 flex items-start gap-3 rounded-2xl border-[1.5px] border-[#252525] bg-[#FFE58A] p-4 text-xs text-[#252525]">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-bold">
              Your Free plan limit is {sub.limit} active agents ({sub.publishedCount} currently active).
            </p>
            <p className="mt-0.5">
              All your existing listings are safely preserved. Renew Premium ({formatINR(settings.premiumPrice)} / {settings.subscriptionDuration} days) to publish new agents up to 30, or pause existing agents to drop under 3.
            </p>
          </div>
        </div>
      )}

      {/* Current Subscription + Usage Card */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="paper-card-crisp rounded-3xl bg-white p-6 sm:p-7 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="font-mono-label text-[10px] font-semibold uppercase tracking-wider text-[#4788F5]">
                Current Subscription
              </span>
              <div className="mt-1 flex items-center gap-2.5">
                <h2 className="text-2xl font-extrabold text-[#252525]">
                  {sub.isPremium ? 'Premium Developer' : 'Free Developer'}
                </h2>
                <span
                  className={`font-mono-label rounded-full border border-[#252525]/20 px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                    sub.isPremium
                      ? 'bg-[#B9D9FF]'
                      : sub.status === 'expired'
                        ? 'bg-[#FFE58A]'
                        : 'bg-[#B9E7B0]'
                  }`}
                >
                  {sub.isPremium ? 'Active' : sub.status === 'expired' ? 'Expired → Free' : 'Active Free'}
                </span>
              </div>
            </div>

            <div className="text-right">
              <p className="text-2xl font-extrabold text-[#252525]">
                {sub.isPremium ? formatINR(settings.premiumPrice) : formatINR(0)}
              </p>
              <p className="text-xs text-[#252525]/60">
                {sub.isPremium ? `per ${settings.subscriptionDuration} days` : 'Forever free'}
              </p>
            </div>
          </div>

          {/* Dates */}
          <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl border border-[#252525]/12 bg-[#FAFAF5] p-4 text-xs">
            <div>
              <span className="block text-[#252525]/60">Start Date</span>
              <span className="mt-0.5 block font-bold text-[#252525]">
                {new Date(sub.startDate).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </span>
            </div>
            <div>
              <span className="block text-[#252525]/60">Expiry Date</span>
              <span className="mt-0.5 block font-bold text-[#252525]">
                {sub.expiryDate
                  ? new Date(sub.expiryDate).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })
                  : 'No expiry (Free tier)'}
              </span>
            </div>
          </div>

          {/* Agent Publishing Usage Bar */}
          <div className="mt-5">
            <div className="flex items-center justify-between text-xs font-bold text-[#252525]">
              <span>Agent Publishing Usage</span>
              <span>
                {sub.publishedCount} / {sub.limit} active ({sub.remaining} remaining)
              </span>
            </div>
            <div className="mt-2 h-3 w-full overflow-hidden rounded-full border border-[#252525]/20 bg-[#FAFAF5]">
              <div
                className={`h-full transition-all duration-300 ${
                  sub.remaining === 0 ? 'bg-[#FFE58A]' : 'bg-[#4788F5]'
                }`}
                style={{ width: `${usagePct}%` }}
              />
            </div>
            {sub.draftOrPausedCount > 0 && (
              <p className="mt-1.5 text-[11px] text-[#252525]/60">
                Plus {sub.draftOrPausedCount} draft/paused listing(s) not counting toward your active allowance.
              </p>
            )}
          </div>

          {/* Locked Features Note if Free */}
          {!sub.isPremium && (
            <div className="mt-5 rounded-2xl border border-[#252525]/12 bg-[#FAFAF5] p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#252525]">
                <Lock className="h-3.5 w-3.5 text-[#4788F5]" />
                Locked Premium Features
              </p>
              <p className="mt-1 text-xs text-[#252525]/70">
                Upgrade to unlock up to 30 active agents, Premium Developer badge, Advanced Analytics (views &amp; conversion breakdown), 1 included Featured Placement per cycle, and priority placement.
              </p>
            </div>
          )}

          {/* Upgrade / Renew Actions */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {pendingPremium ? (
              <span className="inline-flex items-center gap-2 rounded-xl border border-[#252525]/25 bg-[#FFE58A] px-4 py-2.5 text-xs font-bold text-[#252525]">
                <Clock className="h-4 w-4" />
                Premium Upgrade Pending Admin Verification
              </span>
            ) : (
              <button
                type="button"
                onClick={() =>
                  openPaymentModal(
                    'premium_subscription',
                    settings.premiumPrice,
                    sub.isPremium
                      ? 'Renew Premium Developer Plan'
                      : 'Upgrade to Premium Developer',
                    `Pay ${formatINR(settings.premiumPrice)} via UPI QR for ${settings.subscriptionDuration} days of Premium access.`,
                    null
                  )
                }
                className="inline-flex items-center gap-2 rounded-xl border-[1.5px] border-[#252525] bg-[#4788F5] px-5 py-3 text-sm font-bold text-white shadow-[2px_2px_0px_#252525]"
              >
                <Crown className="h-4 w-4" />
                {sub.isPremium
                  ? `Renew / Extend ${settings.subscriptionDuration} Days — ${formatINR(settings.premiumPrice)}`
                  : `Upgrade to Premium — ${formatINR(settings.premiumPrice)}`}
              </button>
            )}
          </div>
        </div>

        {/* Free vs Premium Plan Comparison */}
        <div className="paper-card rounded-3xl bg-white p-6 lg:col-span-5">
          <h2 className="text-lg font-bold text-[#252525]">Free vs Premium Plan</h2>

          <div className="mt-4 space-y-4">
            <div className="rounded-2xl border border-[#252525]/15 bg-[#FAFAF5] p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#252525]">Free Developer</span>
                <span className="text-sm font-extrabold text-[#252525]">{formatINR(0)}</span>
              </div>
              <ul className="mt-2.5 space-y-1.5 text-xs text-[#252525]/80">
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#4788F5]" /> Publish up to 3 active AI agents
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#4788F5]" /> Basic profile &amp; customer inquiries
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#4788F5]" /> Basic agent analytics
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border-[1.5px] border-[#252525] bg-[#EEF5FF] p-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#252525]">
                  <Crown className="h-4 w-4 text-[#4788F5]" /> Premium Developer
                </span>
                <span className="text-sm font-extrabold text-[#252525]">
                  {formatINR(settings.premiumPrice)} / {settings.subscriptionDuration}d
                </span>
              </div>
              <ul className="mt-2.5 space-y-1.5 text-xs text-[#252525]/85">
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#4788F5]" /> Publish up to 30 active AI agents
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#4788F5]" /> Verified Premium Developer badge
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#4788F5]" /> Advanced views &amp; conversion analytics
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#4788F5]" /> 1 included Featured Placement ({settings.featuredDuration}d) per cycle
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#4788F5]" /> Higher marketplace visibility &amp; priority support
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Featured Agent Placement & Agent Promotion */}
      <div className="paper-card-crisp mt-8 rounded-3xl bg-white p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="font-mono-label inline-block rounded-full border border-[#252525]/15 bg-[#C8EF79] px-2.5 py-0.5 text-[10px] font-semibold">
              VISIBILITY BOOSTS ({settings.featuredDuration} DAYS)
            </span>
            <h2 className="mt-2 text-xl font-bold text-[#252525]">
              Featured Agent Placement &amp; Promotion
            </h2>
            <p className="mt-1 text-xs text-[#252525]/70">
              Put an active agent in the Homepage Featured Agents section ({formatINR(settings.featuredPrice)}) or boost it with a Promoted badge ({formatINR(settings.promotionPrice)}).
            </p>
          </div>
        </div>

        {claimError && (
          <p className="mt-4 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2 text-xs text-red-700">
            {claimError}
          </p>
        )}
        {claimMsg && (
          <p className="mt-4 rounded-xl border border-[#252525]/20 bg-[#B9E7B0]/50 px-3.5 py-2 text-xs font-semibold text-[#252525]">
            {claimMsg}
          </p>
        )}

        {publishedAgents.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-[#252525]/12 bg-[#FAFAF5] p-5 text-xs text-[#252525]/75">
            Publish at least one AI agent first to request Featured Placement or Agent Promotion.{' '}
            <Link href="/list-agent" className="font-bold text-[#4788F5] underline">
              List an Agent →
            </Link>
          </div>
        ) : (
          <div className="mt-5 grid gap-5 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-4">
              <label className="mb-1.5 block text-xs font-bold text-[#252525]">
                Select Published Agent
              </label>
              <select
                value={selectedAgentId}
                onChange={(e) => setSelectedAgentId(e.target.value)}
                className="w-full rounded-xl border border-[#252525]/25 bg-[#FAFAF5] px-3.5 py-2.5 text-sm font-medium"
              >
                {publishedAgents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.category})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap gap-3 lg:col-span-8">
              {sub.isPremium && sub.includedFeaturedAvailable ? (
                <button
                  type="button"
                  disabled={claiming}
                  onClick={handleClaimIncludedFeatured}
                  className="inline-flex items-center gap-2 rounded-xl border-[1.5px] border-[#252525] bg-[#B9E7B0] px-4 py-2.5 text-xs font-bold text-[#252525] shadow-[2px_2px_0px_#252525]"
                >
                  <Star className="h-4 w-4" />
                  {claiming
                    ? 'Activating...'
                    : `Claim Included Featured (${formatINR(0)} — Premium Benefit)`}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const target = publishedAgents.find((a) => a.id === selectedAgentId);
                    openPaymentModal(
                      'featured_agent',
                      settings.featuredPrice,
                      `Featured Placement — ${target?.name ?? 'Agent'}`,
                      `${settings.featuredDuration}-day Featured badge & Homepage showcase for ${formatINR(settings.featuredPrice)}.`,
                      selectedAgentId
                    );
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border-[1.5px] border-[#252525] bg-[#FFE58A] px-4 py-2.5 text-xs font-bold text-[#252525] shadow-[2px_2px_0px_#252525]"
                >
                  <Sparkles className="h-4 w-4" />
                  Feature Agent — {formatINR(settings.featuredPrice)} ({settings.featuredDuration}d)
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  const target = publishedAgents.find((a) => a.id === selectedAgentId);
                  openPaymentModal(
                    'agent_promotion',
                    settings.promotionPrice,
                    `Promote Agent — ${target?.name ?? 'Agent'}`,
                    `${settings.featuredDuration}-day Promoted boost across marketplace listings for ${formatINR(settings.promotionPrice)}.`,
                    selectedAgentId
                  );
                }}
                className="inline-flex items-center gap-2 rounded-xl border-[1.5px] border-[#252525] bg-[#C8EF79] px-4 py-2.5 text-xs font-bold text-[#252525] shadow-[2px_2px_0px_#252525]"
              >
                <Zap className="h-4 w-4" />
                Promote Agent — {formatINR(settings.promotionPrice)} ({settings.featuredDuration}d)
              </button>
            </div>
          </div>
        )}

        {/* Featured & Promotion History */}
        {placements.length > 0 && (
          <div className="mt-6 border-t border-[#252525]/10 pt-5">
            <h3 className="font-mono-label mb-3 text-xs font-semibold uppercase tracking-wider text-[#252525]/65">
              Featured &amp; Promotion Requests
            </h3>
            <div className="space-y-2">
              {placements.map((pl) => (
                <div
                  key={pl.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#252525]/12 bg-[#FAFAF5] px-4 py-3 text-xs"
                >
                  <div>
                    <span className="font-bold text-[#252525]">{pl.agentName}</span>
                    <span className="ml-2 font-mono-label text-[10px] uppercase text-[#4788F5]">
                      {pl.placementType} {pl.isPlanIncluded ? '(Included in Premium)' : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    {pl.expiryDate && (
                      <span className="text-[#252525]/65">
                        Expires{' '}
                        {new Date(pl.expiryDate).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </span>
                    )}
                    <span className="font-mono-label rounded-full border border-[#252525]/15 bg-white px-2.5 py-0.5 text-[10px] font-bold uppercase">
                      {pl.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Payment History */}
      <div className="paper-card mt-8 rounded-3xl bg-white p-6 sm:p-7">
        <h2 className="text-lg font-bold text-[#252525]">UPI Payment History</h2>
        {payments.length === 0 ? (
          <p className="mt-2 text-xs text-[#252525]/65">
            No UPI payment confirmations submitted yet.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#252525]/15 text-[#252525]/60">
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 pr-3">Amount</th>
                  <th className="py-2 pr-3">UTR / Reference</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252525]/10">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-3 whitespace-nowrap">
                      {new Date(p.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-2.5 pr-3 font-semibold">
                      {p.paymentType === 'premium_subscription'
                        ? 'Premium Plan'
                        : p.paymentType === 'featured_agent'
                          ? `Featured (${p.agentName ?? 'Agent'})`
                          : `Promotion (${p.agentName ?? 'Agent'})`}
                    </td>
                    <td className="py-2.5 pr-3 font-bold">{formatINR(p.amount)}</td>
                    <td className="font-mono-label py-2.5 pr-3">{p.transactionReference}</td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`font-mono-label rounded-full border border-[#252525]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          p.status === 'approved'
                            ? 'bg-[#B9E7B0]'
                            : p.status === 'rejected'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-[#FFE58A]'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-[#252525]/70">
                      {p.status === 'rejected' && p.rejectionReason
                        ? p.rejectionReason
                        : p.reviewedAt
                          ? `Verified ${new Date(p.reviewedAt).toLocaleDateString('en-IN')}`
                          : 'Awaiting admin check'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <UpiPaymentModal
        open={modalConfig.open}
        onClose={() => setModalConfig((prev) => ({ ...prev, open: false }))}
        paymentType={modalConfig.paymentType}
        amount={modalConfig.amount}
        title={modalConfig.title}
        subtitle={modalConfig.subtitle}
        agentId={modalConfig.agentId}
        settings={settings}
        onSubmitted={() => void refreshBilling()}
      />
    </div>
  );
}

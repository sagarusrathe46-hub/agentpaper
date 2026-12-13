'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Crown,
  IndianRupee,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sparkles,
  Upload,
  Users,
  XCircle,
} from 'lucide-react';
import { formatINR } from '@/lib/currency';
import type {
  FeaturedAgentRecord,
  PaymentRequestRecord,
  PlatformPaymentSettings,
} from '@/lib/monetization';

interface AdminDataPayload {
  metrics: {
    totalDevelopers: number;
    totalPremiumDevelopers: number;
    activeSubscriptions: number;
    pendingPayments: number;
    approvedPayments: number;
    totalRecordedRevenue: number;
    featuredRequests: number;
    promotionRequests: number;
  };
  developers: Array<{
    developerId: string;
    name: string;
    email: string;
    plan: 'free' | 'premium';
    status: 'active' | 'expired';
    isPremium: boolean;
    startDate: string;
    expiryDate: string | null;
    agentListingLimit: number;
    publishedAgents: number;
    totalAgents: number;
  }>;
  payments: PaymentRequestRecord[];
  featuredPlacements: FeaturedAgentRecord[];
  settings: PlatformPaymentSettings;
}

export function AdminDashboardClient({
  initialData,
}: {
  initialData: AdminDataPayload;
}) {
  const [data, setData] = useState<AdminDataPayload>(initialData);
  const [tab, setTab] = useState<'payments' | 'subscriptions' | 'featured' | 'settings'>('payments');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [rejectionReasons, setRejectionReasons] = useState<Record<string, string>>({});
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  // Settings form state
  const [upiId, setUpiId] = useState(initialData.settings.upiId);
  const [qrImageUrl, setQrImageUrl] = useState(initialData.settings.qrImageUrl);
  const [paymentInstructions, setPaymentInstructions] = useState(
    initialData.settings.paymentInstructions
  );
  const [premiumPrice, setPremiumPrice] = useState(String(initialData.settings.premiumPrice));
  const [featuredPrice, setFeaturedPrice] = useState(String(initialData.settings.featuredPrice));
  const [promotionPrice, setPromotionPrice] = useState(String(initialData.settings.promotionPrice));
  const [subscriptionDuration, setSubscriptionDuration] = useState(
    String(initialData.settings.subscriptionDuration)
  );
  const [featuredDuration, setFeaturedDuration] = useState(
    String(initialData.settings.featuredDuration)
  );

  const refreshAdmin = async () => {
    const res = await fetch('/api/admin/overview', { cache: 'no-store' });
    if (res.ok) {
      const next = (await res.json()) as AdminDataPayload;
      setData(next);
    }
  };

  const handlePaymentAction = async (paymentId: string, action: 'approve' | 'reject') => {
    setBusyId(paymentId);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await fetch(`/api/admin/payments/${paymentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          rejectionReason: rejectionReasons[paymentId] ?? '',
        }),
      });
      const out = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(out.error ?? 'Failed to update payment');
      } else {
        setStatusMsg(
          action === 'approve'
            ? 'Payment approved and benefit activated.'
            : 'Payment marked as rejected.'
        );
        await refreshAdmin();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleSubscriptionAction = async (
    developerId: string,
    action: 'activate_premium' | 'downgrade_free' | 'extend_days'
  ) => {
    setBusyId(developerId);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await fetch(`/api/admin/subscriptions/${developerId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, days: Number(subscriptionDuration) || 30 }),
      });
      if (res.ok) {
        setStatusMsg('Developer subscription updated.');
        await refreshAdmin();
      } else {
        const out = (await res.json()) as { error?: string };
        setErrorMsg(out.error ?? 'Failed to update subscription');
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleFeaturedAction = async (
    placementId: string,
    action: 'approve' | 'reject' | 'remove' | 'extend_days'
  ) => {
    setBusyId(placementId);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await fetch(`/api/admin/featured/${placementId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, days: Number(featuredDuration) || 7 }),
      });
      if (res.ok) {
        setStatusMsg('Placement updated.');
        await refreshAdmin();
      } else {
        const out = (await res.json()) as { error?: string };
        setErrorMsg(out.error ?? 'Failed to update placement');
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleQrFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 350 * 1024) {
      setErrorMsg('Please choose a QR image under 350 KB (or paste an image URL).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setQrImageUrl(reader.result);
        setErrorMsg('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyId('settings');
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          upiId,
          qrImageUrl,
          paymentInstructions,
          premiumPrice: Number(premiumPrice),
          featuredPrice: Number(featuredPrice),
          promotionPrice: Number(promotionPrice),
          subscriptionDuration: Number(subscriptionDuration),
          featuredDuration: Number(featuredDuration),
        }),
      });
      const out = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(out.error ?? 'Could not save payment settings');
      } else {
        setStatusMsg('UPI & Pricing settings updated.');
        await refreshAdmin();
      }
    } finally {
      setBusyId(null);
    }
  };

  const filteredPayments =
    paymentFilter === 'all'
      ? data.payments
      : data.payments.filter((p) => p.status === paymentFilter);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono-label inline-flex items-center gap-1.5 rounded-full border border-[#252525]/20 bg-[#B9D9FF] px-3 py-1 text-[11px] font-semibold">
            <ShieldCheck className="h-3.5 w-3.5" /> ADMIN MONETIZATION CONSOLE
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#252525]">
            Subscriptions, UPI Verification &amp; Pricing
          </h1>
        </div>

        <button
          type="button"
          onClick={() => void refreshAdmin()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#252525]/20 bg-white px-3.5 py-2 text-xs font-bold hover:border-[#252525]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {/* KPI Metrics */}
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-7">
        {[
          { label: 'Premium Devs', value: data.metrics.totalPremiumDevelopers, bg: '#B9D9FF' },
          { label: 'Active Subs', value: data.metrics.activeSubscriptions, bg: '#B9E7B0' },
          { label: 'Pending UPI', value: data.metrics.pendingPayments, bg: '#FFE58A' },
          { label: 'Approved UPI', value: data.metrics.approvedPayments, bg: '#C8EF79' },
          { label: 'Revenue (INR)', value: formatINR(data.metrics.totalRecordedRevenue), bg: '#FFFFFF' },
          { label: 'Featured Reqs', value: data.metrics.featuredRequests, bg: '#FAFAF5' },
          { label: 'Promo Reqs', value: data.metrics.promotionRequests, bg: '#FAFAF5' },
        ].map((card) => (
          <div
            key={card.label}
            className="paper-card rounded-2xl p-4"
            style={{ backgroundColor: card.bg }}
          >
            <span className="text-[11px] font-semibold text-[#252525]/70">{card.label}</span>
            <p className="mt-1 text-xl font-extrabold text-[#252525]">{card.value}</p>
          </div>
        ))}
      </div>

      {statusMsg && (
        <div className="mt-5 rounded-xl border border-[#252525]/20 bg-[#B9E7B0]/50 px-4 py-2.5 text-xs font-semibold text-[#252525]">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="mt-5 rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      {/* Tabs */}
      <div className="mt-7 flex flex-wrap gap-2 border-b border-[#252525]/12 pb-3">
        {[
          { id: 'payments', label: `Payments (${data.payments.length})`, icon: IndianRupee },
          { id: 'subscriptions', label: `Subscriptions (${data.developers.length})`, icon: Users },
          { id: 'featured', label: `Featured & Promos (${data.featuredPlacements.length})`, icon: Sparkles },
          { id: 'settings', label: 'Pricing & UPI QR Settings', icon: Settings },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold transition-colors ${
                active
                  ? 'border-[#252525] bg-[#FFE58A] text-[#252525]'
                  : 'border-[#252525]/15 bg-white text-[#252525]/70 hover:text-[#252525]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        {tab === 'payments' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {(['all', 'pending', 'approved', 'rejected'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setPaymentFilter(f)}
                  className={`font-mono-label rounded-full border px-3 py-1 text-[11px] font-bold uppercase ${
                    paymentFilter === f
                      ? 'border-[#252525] bg-[#B9D9FF]'
                      : 'border-[#252525]/15 bg-white text-[#252525]/70'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            {filteredPayments.length === 0 ? (
              <div className="paper-card rounded-2xl bg-white p-8 text-center text-sm text-[#252525]/65">
                No payment requests match this filter.
              </div>
            ) : (
              filteredPayments.map((p) => (
                <div key={p.id} className="paper-card rounded-2xl bg-white p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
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
                        <span className="font-mono-label text-xs font-bold text-[#4788F5]">
                          {p.paymentType.replace('_', ' ')}
                        </span>
                        <span className="text-sm font-extrabold text-[#252525]">
                          {formatINR(p.amount)}
                        </span>
                      </div>

                      <p className="mt-2 text-sm font-bold text-[#252525]">
                        {p.developerName}{' '}
                        <span className="font-normal text-[#252525]/65">({p.developerEmail})</span>
                      </p>
                      <p className="mt-1 text-xs text-[#252525]/75">
                        UTR / Transaction Reference:{' '}
                        <strong className="font-mono-label text-[#252525]">
                          {p.transactionReference}
                        </strong>
                        {p.agentName ? ` · Agent: ${p.agentName}` : ''}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#252525]/55">
                        Submitted: {new Date(p.createdAt).toLocaleString('en-IN')}
                        {p.reviewedAt &&
                          ` · Reviewed ${new Date(p.reviewedAt).toLocaleString('en-IN')} by ${p.reviewedBy}`}
                      </p>
                      {p.rejectionReason && (
                        <p className="mt-1 text-xs text-red-700">
                          Rejection reason: {p.rejectionReason}
                        </p>
                      )}
                    </div>

                    {p.status === 'pending' && (
                      <div className="flex w-full flex-col gap-2 sm:w-72">
                        <input
                          type="text"
                          value={rejectionReasons[p.id] ?? ''}
                          onChange={(e) =>
                            setRejectionReasons((prev) => ({
                              ...prev,
                              [p.id]: e.target.value,
                            }))
                          }
                          placeholder="Optional rejection reason..."
                          className="rounded-lg border border-[#252525]/20 px-3 py-1.5 text-xs"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => handlePaymentAction(p.id, 'approve')}
                            className="inline-flex items-center justify-center gap-1 rounded-lg border-[1.5px] border-[#252525] bg-[#B9E7B0] px-3 py-2 text-xs font-bold text-[#252525]"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                          </button>
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => handlePaymentAction(p.id, 'reject')}
                            className="inline-flex items-center justify-center gap-1 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-bold text-red-700"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'subscriptions' && (
          <div className="space-y-3">
            {data.developers.map((dev) => (
              <div
                key={dev.developerId}
                className="paper-card flex flex-col justify-between gap-4 rounded-2xl bg-white p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`font-mono-label inline-flex items-center gap-1 rounded-full border border-[#252525]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        dev.isPremium ? 'bg-[#B9D9FF]' : 'bg-[#FAFAF5]'
                      }`}
                    >
                      {dev.isPremium && <Crown className="h-3 w-3" />}
                      {dev.plan}
                    </span>
                    <span className="font-mono-label text-[10px] font-semibold uppercase text-[#252525]/65">
                      {dev.status}
                    </span>
                    <span className="text-xs text-[#252525]/70">
                      · {dev.publishedAgents} / {dev.agentListingLimit} active agents
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-[#252525]">
                    {dev.name}{' '}
                    <span className="font-normal text-[#252525]/65">({dev.email})</span>
                  </p>
                  <p className="mt-0.5 text-xs text-[#252525]/60">
                    Start: {new Date(dev.startDate).toLocaleDateString('en-IN')}
                    {dev.expiryDate &&
                      ` · Expiry: ${new Date(dev.expiryDate).toLocaleDateString('en-IN')}`}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busyId === dev.developerId}
                    onClick={() => handleSubscriptionAction(dev.developerId, 'activate_premium')}
                    className="rounded-lg border-[1.5px] border-[#252525] bg-[#B9D9FF] px-3 py-1.5 text-xs font-bold"
                  >
                    Activate Premium
                  </button>
                  <button
                    type="button"
                    disabled={busyId === dev.developerId}
                    onClick={() => handleSubscriptionAction(dev.developerId, 'extend_days')}
                    className="rounded-lg border border-[#252525]/25 bg-[#FAFAF5] px-3 py-1.5 text-xs font-semibold"
                  >
                    Extend +{subscriptionDuration}d
                  </button>
                  <button
                    type="button"
                    disabled={busyId === dev.developerId}
                    onClick={() => handleSubscriptionAction(dev.developerId, 'downgrade_free')}
                    className="rounded-lg border border-[#252525]/20 bg-white px-3 py-1.5 text-xs font-semibold text-[#252525]/75"
                  >
                    Set Free
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'featured' && (
          <div className="space-y-3">
            {data.featuredPlacements.length === 0 ? (
              <div className="paper-card rounded-2xl bg-white p-8 text-center text-sm text-[#252525]/65">
                No featured or promotion requests yet.
              </div>
            ) : (
              data.featuredPlacements.map((f) => (
                <div
                  key={f.id}
                  className="paper-card flex flex-col justify-between gap-4 rounded-2xl bg-white p-5 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-label rounded-full border border-[#252525]/15 bg-[#FFE58A] px-2.5 py-0.5 text-[10px] font-bold uppercase">
                        {f.placementType}
                      </span>
                      <span className="font-mono-label rounded-full border border-[#252525]/15 bg-[#FAFAF5] px-2.5 py-0.5 text-[10px] font-bold uppercase">
                        {f.status}
                      </span>
                      {f.isPlanIncluded && (
                        <span className="text-[11px] font-semibold text-[#4788F5]">
                          Included in Premium
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-[#252525]">
                      <Link href={`/agents/${f.agentSlug}`} className="hover:text-[#4788F5]">
                        {f.agentName}
                      </Link>{' '}
                      <span className="font-normal text-[#252525]/65">
                        by {f.developerName}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-[#252525]/60">
                      {f.startDate && `Start: ${new Date(f.startDate).toLocaleDateString('en-IN')}`}
                      {f.expiryDate &&
                        ` · Expiry: ${new Date(f.expiryDate).toLocaleDateString('en-IN')}`}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busyId === f.id}
                      onClick={() => handleFeaturedAction(f.id, 'approve')}
                      className="rounded-lg border-[1.5px] border-[#252525] bg-[#B9E7B0] px-3 py-1.5 text-xs font-bold"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={busyId === f.id}
                      onClick={() => handleFeaturedAction(f.id, 'extend_days')}
                      className="rounded-lg border border-[#252525]/25 bg-[#FAFAF5] px-3 py-1.5 text-xs font-semibold"
                    >
                      +{featuredDuration}d
                    </button>
                    <button
                      type="button"
                      disabled={busyId === f.id}
                      onClick={() => handleFeaturedAction(f.id, 'remove')}
                      className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'settings' && (
          <form
            onSubmit={handleSaveSettings}
            className="paper-card-crisp space-y-5 rounded-3xl bg-white p-6 sm:p-8"
          >
            <h2 className="text-xl font-bold text-[#252525]">
              UPI &amp; Marketplace Pricing Configuration
            </h2>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#252525]">
                  UPI ID *
                </label>
                <input
                  type="text"
                  required
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourname@okaxis"
                  className="w-full rounded-xl border border-[#252525]/25 px-4 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#252525]">
                  UPI QR Image URL or Upload (max 350 KB)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={qrImageUrl}
                    onChange={(e) => setQrImageUrl(e.target.value)}
                    placeholder="https://... or /upi-qr.png"
                    className="flex-1 rounded-xl border border-[#252525]/25 px-3.5 py-2.5 text-sm"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#252525]/25 bg-[#FAFAF5] px-3 py-2 text-xs font-bold">
                    <Upload className="h-3.5 w-3.5" />
                    Upload
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleQrFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#252525]">
                Payment Instructions
              </label>
              <textarea
                rows={2}
                required
                value={paymentInstructions}
                onChange={(e) => setPaymentInstructions(e.target.value)}
                className="w-full rounded-xl border border-[#252525]/25 px-4 py-2.5 text-sm"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-5">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#252525]">
                  Premium Price (₹)
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={premiumPrice}
                  onChange={(e) => setPremiumPrice(e.target.value)}
                  className="w-full rounded-xl border border-[#252525]/25 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#252525]">
                  Featured Price (₹)
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={featuredPrice}
                  onChange={(e) => setFeaturedPrice(e.target.value)}
                  className="w-full rounded-xl border border-[#252525]/25 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#252525]">
                  Promotion Price (₹)
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={promotionPrice}
                  onChange={(e) => setPromotionPrice(e.target.value)}
                  className="w-full rounded-xl border border-[#252525]/25 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#252525]">
                  Sub Duration (days)
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={subscriptionDuration}
                  onChange={(e) => setSubscriptionDuration(e.target.value)}
                  className="w-full rounded-xl border border-[#252525]/25 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#252525]">
                  Featured Days
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={featuredDuration}
                  onChange={(e) => setFeaturedDuration(e.target.value)}
                  className="w-full rounded-xl border border-[#252525]/25 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busyId === 'settings'}
              className="rounded-xl border-[1.5px] border-[#252525] bg-[#4788F5] px-6 py-3 text-sm font-bold text-white shadow-[2px_2px_0px_#252525]"
            >
              {busyId === 'settings' ? 'Saving...' : 'Save Pricing & UPI Settings'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

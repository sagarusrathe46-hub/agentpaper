'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Save,
  Sparkles,
} from 'lucide-react';
import {
  ACCENT_COLORS,
  AVATAR_PRESETS,
  CATEGORIES,
  CONTACT_CHANNELS,
  type ContactInfo,
  EMPTY_CONTACT_INFO,
  PRICING_MODELS,
  type PricingModel,
} from '@/lib/constants';
import { BRAND } from '@/lib/brand';
import { formatINR } from '@/lib/currency';
import type { PublishingAllowance } from '@/lib/monetization';
import { AgentAvatar } from './AgentAvatar';
import { useAuth } from './AuthProvider';

const STEPS = [
  'Basic Info',
  'Capabilities',
  'Pricing',
  'Portfolio',
  'Contact',
  'Publish',
] as const;

export interface InitialAgentDraft {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  overview: string;
  problemsSolved: string;
  useCases: string[];
  category: string;
  avatarStyle: string;
  accentColor: string;
  capabilities: string[];
  tasksCompleted: string[];
  tools: string[];
  pricingModel: PricingModel;
  startingPrice: number | null;
  deliveryEstimate: string;
  availability: string;
  demoUrl: string;
  githubUrl: string;
  videoUrl: string;
  screenshots: string[];
  contactOverrides: Partial<ContactInfo>;
  status: 'draft' | 'published' | 'paused';
}

export function AgentWizardClient({
  existingAgent,
  allowance,
}: {
  existingAgent: InitialAgentDraft | null;
  allowance?: PublishingAllowance | null;
}) {
  const { user, setUser, switchRole } = useAuth();
  const router = useRouter();

  const [step, setStep] = useState(0);
  const [name, setName] = useState(existingAgent?.name ?? '');
  const [shortDescription, setShortDescription] = useState(
    existingAgent?.shortDescription ?? ''
  );
  const [category, setCategory] = useState<string>(
    existingAgent?.category ?? CATEGORIES[0]
  );
  const [avatarStyle, setAvatarStyle] = useState(
    existingAgent?.avatarStyle ?? 'bot-blue'
  );
  const [customAvatarUrl, setCustomAvatarUrl] = useState(
    existingAgent?.avatarStyle?.startsWith('http') ? existingAgent.avatarStyle : ''
  );
  const [accentColor, setAccentColor] = useState(
    existingAgent?.accentColor ?? 'soft-blue'
  );

  // Step 2
  const [overview, setOverview] = useState(existingAgent?.overview ?? '');
  const [problemsSolved, setProblemsSolved] = useState(
    existingAgent?.problemsSolved ?? ''
  );
  const [tasksCompletedRaw, setTasksCompletedRaw] = useState(
    existingAgent?.tasksCompleted.join('\n') ?? ''
  );
  const [capabilitiesRaw, setCapabilitiesRaw] = useState(
    existingAgent?.capabilities.join(', ') ?? ''
  );
  const [toolsRaw, setToolsRaw] = useState(existingAgent?.tools.join(', ') ?? '');
  const [useCasesRaw, setUseCasesRaw] = useState(
    existingAgent?.useCases.join('\n') ?? ''
  );

  // Step 3
  const [pricingModel, setPricingModel] = useState<PricingModel>(
    existingAgent?.pricingModel ?? 'fixed'
  );
  const [startingPriceRaw, setStartingPriceRaw] = useState(
    existingAgent?.startingPrice !== null && existingAgent?.startingPrice !== undefined
      ? String(existingAgent.startingPrice)
      : ''
  );
  const [deliveryEstimate, setDeliveryEstimate] = useState(
    existingAgent?.deliveryEstimate ?? '3-5 days'
  );
  const [availability, setAvailability] = useState<'available' | 'limited' | 'booked'>(
    (existingAgent?.availability as 'available' | 'limited' | 'booked') ?? 'available'
  );

  // Step 4
  const [demoUrl, setDemoUrl] = useState(existingAgent?.demoUrl ?? '');
  const [githubUrl, setGithubUrl] = useState(existingAgent?.githubUrl ?? '');
  const [videoUrl, setVideoUrl] = useState(existingAgent?.videoUrl ?? '');
  const [screenshotsRaw, setScreenshotsRaw] = useState(
    existingAgent?.screenshots.join('\n') ?? ''
  );

  // Step 5
  const initialContact: ContactInfo = {
    ...EMPTY_CONTACT_INFO,
    ...(user?.contactInfo ?? {}),
    ...(existingAgent?.contactOverrides ?? {}),
    publicVisibility: {
      ...EMPTY_CONTACT_INFO.publicVisibility,
      ...(user?.contactInfo?.publicVisibility ?? {}),
      ...(existingAgent?.contactOverrides?.publicVisibility ?? {}),
    },
  };
  const [contact, setContact] = useState<ContactInfo>(initialContact);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <div className="paper-card-crisp rounded-3xl bg-white p-8 text-center">
          <span className="font-mono-label inline-block rounded-full border border-[#252525]/20 bg-[#C8EF79] px-3 py-1 text-[11px] font-semibold">
            DEVELOPER STUDIO
          </span>
          <h1 className="mt-4 text-2xl font-extrabold text-[#252525]">
            Sign in to publish your AI agent
          </h1>
          <p className="mt-2 text-sm text-[#252525]/75">
            Publishing takes less than 3 minutes. Save drafts anytime and connect directly with clients.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/login?next=/list-agent"
              className="rounded-xl border-[1.5px] border-[#252525] bg-white px-5 py-2.5 text-sm font-bold"
            >
              Log in
            </Link>
            <Link
              href="/register?role=developer&next=/list-agent"
              className="rounded-xl border-[1.5px] border-[#252525] bg-[#4788F5] px-5 py-2.5 text-sm font-bold text-white shadow-[2px_2px_0px_#252525]"
            >
              Join as Developer
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const resolvedAvatar = customAvatarUrl.trim() || avatarStyle;

  const splitLines = (s: string) =>
    s
      .split('\n')
      .map((x) => x.trim())
      .filter(Boolean);
  const splitCommas = (s: string) =>
    s
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean);

  const saveAgent = async (targetStatus: 'draft' | 'published') => {
    setError('');
    setSaving(true);
    try {
      if (!user.roles.includes('developer')) {
        await switchRole('developer');
      }

      const payload = {
        name: name.trim() || 'Untitled Agent',
        shortDescription:
          shortDescription.trim() || 'Draft AI agent currently being configured.',
        overview:
          overview.trim() ||
          shortDescription.trim() ||
          'Agent overview will be completed before publishing.',
        problemsSolved: problemsSolved.trim(),
        useCases: splitLines(useCasesRaw),
        category,
        avatarStyle: resolvedAvatar,
        accentColor,
        capabilities: splitCommas(capabilitiesRaw),
        tasksCompleted: splitLines(tasksCompletedRaw),
        tools: splitCommas(toolsRaw),
        pricingModel,
        startingPrice:
          pricingModel === 'custom' || !startingPriceRaw.trim()
            ? null
            : Math.max(0, Math.round(Number(startingPriceRaw))),
        deliveryEstimate: deliveryEstimate.trim() || '3-5 days',
        availability,
        demoUrl: demoUrl.trim(),
        githubUrl: githubUrl.trim(),
        videoUrl: videoUrl.trim(),
        screenshots: splitLines(screenshotsRaw),
        contactOverrides: contact,
        status: targetStatus,
      };

      const url = existingAgent ? `/api/agents/${existingAgent.id}` : '/api/agents';
      const method = existingAgent ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        agent?: { slug: string; status: string };
        error?: string;
      };
      if (!res.ok || !data.agent) {
        setError(data.error ?? 'Could not save agent listing');
      } else {
        // Keep developer's profile contact info in sync with Step 5 contact preferences
        const hasAnyContact = CONTACT_CHANNELS.some((ch) => Boolean(contact[ch.key]?.trim()));
        if (hasAnyContact) {
          const profRes = await fetch('/api/profile', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contactInfo: contact }),
          });
          if (profRes.ok) {
            const profData = (await profRes.json()) as { user?: Parameters<typeof setUser>[0] };
            if (profData.user) setUser(profData.user);
          }
        }

        if (targetStatus === 'published') {
          router.push(`/agents/${data.agent.slug}`);
          router.refresh();
        } else {
          router.push('/dashboard');
          router.refresh();
        }
      }
    } catch {
      setError('Network error saving agent');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-mono-label inline-block rounded-full border border-[#252525]/20 bg-[#C8EF79] px-3 py-1 text-[11px] font-semibold">
            {existingAgent ? 'EDIT AGENT LISTING' : '6-STEP PUBLISHING FLOW'}
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#252525]">
            {existingAgent ? `Edit ${existingAgent.name}` : 'List Your AI Agent'}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => saveAgent('draft')}
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#252525]/25 bg-white px-4 py-2 text-xs font-bold text-[#252525] hover:border-[#252525] disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          Save as Draft
        </button>
      </div>

      {allowance && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#252525]/15 bg-white px-4 py-3 text-xs">
          <div>
            <span className="font-bold text-[#252525]">
              {allowance.isPremium ? 'Premium Plan' : 'Free Plan'}:
            </span>{' '}
            <span className="text-[#252525]/75">
              {allowance.publishedCount} of {allowance.limit} active agents published ({allowance.remaining} remaining)
            </span>
          </div>
          {!allowance.canPublishMore && existingAgent?.status !== 'published' && (
            <Link
              href="/dashboard/billing"
              className="rounded-lg border-[1.5px] border-[#252525] bg-[#FFE58A] px-3 py-1.5 font-bold text-[#252525]"
            >
              Limit Reached — Upgrade to Premium (₹199)
            </Link>
          )}
        </div>
      )}

      {/* Stepper */}
      <nav className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-6" aria-label="Listing steps">
        {STEPS.map((label, idx) => {
          const active = idx === step;
          const done = idx < step;
          return (
            <button
              key={label}
              type="button"
              onClick={() => setStep(idx)}
              className={`rounded-xl border px-2.5 py-2 text-left transition-colors ${
                active
                  ? 'border-[#252525] bg-[#FFE58A] font-bold text-[#252525]'
                  : done
                    ? 'border-[#252525]/25 bg-[#B9E7B0]/50 font-semibold text-[#252525]'
                    : 'border-[#252525]/15 bg-white text-[#252525]/60'
              }`}
            >
              <span className="font-mono-label block text-[10px]">0{idx + 1}</span>
              <span className="block truncate text-xs">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Form Card */}
      <div className="paper-card-crisp mt-6 rounded-3xl bg-white p-6 sm:p-8">
        {error && (
          <div className="mb-5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.16 }}
            className="space-y-5"
          >
            {step === 0 && (
              <>
                <h2 className="text-xl font-bold text-[#252525]">
                  Step 1: Basic information
                </h2>

                <div>
                  <label className="mb-1.5 block text-sm font-bold text-[#252525]">
                    Agent name *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. PaperTrail Scout"
                    className="w-full rounded-xl border border-[#252525]/25 px-4 py-3 text-sm focus:border-[#4788F5] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-bold text-[#252525]">
                    Short description *
                  </label>
                  <textarea
                    rows={2}
                    maxLength={220}
                    value={shortDescription}
                    onChange={(e) => setShortDescription(e.target.value)}
                    placeholder="One crisp sentence explaining what it delivers for clients..."
                    className="w-full rounded-xl border border-[#252525]/25 px-4 py-3 text-sm focus:border-[#4788F5] focus:outline-none"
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
                      className="w-full rounded-xl border border-[#252525]/25 bg-white px-4 py-3 text-sm focus:border-[#4788F5] focus:outline-none"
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
                      Card Accent Tint
                    </label>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {ACCENT_COLORS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setAccentColor(c.id)}
                          title={c.label}
                          className={`h-8 w-8 rounded-lg border-[1.5px] transition-transform ${
                            accentColor === c.id
                              ? 'scale-110 border-[#252525] ring-2 ring-[#4788F5]'
                              : 'border-[#252525]/25'
                          }`}
                          style={{ backgroundColor: c.bg }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-bold text-[#252525]">
                    Logo / Avatar
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    {AVATAR_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setAvatarStyle(preset.id);
                          setCustomAvatarUrl('');
                        }}
                        className={`flex items-center gap-2 rounded-xl border p-2 text-xs font-semibold ${
                          !customAvatarUrl && avatarStyle === preset.id
                            ? 'border-[#252525] bg-[#FFE58A]'
                            : 'border-[#252525]/15 bg-[#FAFAF5]'
                        }`}
                      >
                        <AgentAvatar style={preset.id} name={preset.label} size="sm" />
                        <span>{preset.label}</span>
                      </button>
                    ))}
                  </div>
                  <input
                    type="url"
                    value={customAvatarUrl}
                    onChange={(e) => setCustomAvatarUrl(e.target.value)}
                    placeholder="Or paste custom avatar image URL (https://...)"
                    className="mt-3 w-full rounded-xl border border-[#252525]/20 px-4 py-2.5 text-sm focus:border-[#4788F5] focus:outline-none"
                  />
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <h2 className="text-xl font-bold text-[#252525]">
                  Step 2: Capabilities
                </h2>

                <div>
                  <label className="mb-1.5 block text-sm font-bold text-[#252525]">
                    What does the agent do? *
                  </label>
                  <textarea
                    rows={4}
                    value={overview}
                    onChange={(e) => setOverview(e.target.value)}
                    placeholder="Walk clients through how your agent works from input to final output..."
                    className="w-full rounded-xl border border-[#252525]/25 px-4 py-3 text-sm focus:border-[#4788F5] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[#252525]">
                    Problems it solves
                  </label>
                  <textarea
                    rows={2}
                    value={problemsSolved}
                    onChange={(e) => setProblemsSolved(e.target.value)}
                    placeholder="What manual bottleneck does this remove?"
                    className="w-full rounded-xl border border-[#252525]/20 px-4 py-3 text-sm focus:border-[#4788F5] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-bold text-[#252525]">
                    What tasks can it complete? (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={tasksCompletedRaw}
                    onChange={(e) => setTasksCompletedRaw(e.target.value)}
                    placeholder="Compile competitor matrices&#10;Export weekly Notion briefs"
                    className="w-full rounded-xl border border-[#252525]/20 px-4 py-3 text-sm focus:border-[#4788F5] focus:outline-none"
                  />
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-bold text-[#252525]">
                      Key skills & capabilities (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={capabilitiesRaw}
                      onChange={(e) => setCapabilitiesRaw(e.target.value)}
                      placeholder="Source Verification, Notion Export, Web Scraping"
                      className="w-full rounded-xl border border-[#252525]/20 px-4 py-3 text-sm focus:border-[#4788F5] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-bold text-[#252525]">
                      Which tools does it use? (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={toolsRaw}
                      onChange={(e) => setToolsRaw(e.target.value)}
                      placeholder="Playwright, TypeScript, Notion API, Python"
                      className="w-full rounded-xl border border-[#252525]/20 px-4 py-3 text-sm focus:border-[#4788F5] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[#252525]">
                    Example use cases (one per line)
                  </label>
                  <textarea
                    rows={2}
                    value={useCasesRaw}
                    onChange={(e) => setUseCasesRaw(e.target.value)}
                    placeholder="Weekly competitor changelog monitor&#10;Pre-meeting customer research dossier"
                    className="w-full rounded-xl border border-[#252525]/20 px-4 py-3 text-sm focus:border-[#4788F5] focus:outline-none"
                  />
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <h2 className="text-xl font-bold text-[#252525]">
                  Step 3: Pricing & Availability
                </h2>
                <p className="text-xs text-[#252525]/70">
                  Prices shown here are indicative starting guides. You and the client negotiate and settle payment directly.
                </p>

                <div className="grid gap-3 sm:grid-cols-2">
                  {PRICING_MODELS.map((pm) => (
                    <button
                      key={pm.value}
                      type="button"
                      onClick={() => setPricingModel(pm.value)}
                      className={`rounded-2xl border p-4 text-left transition-colors ${
                        pricingModel === pm.value
                          ? 'border-[#252525] bg-[#FFE58A]/70'
                          : 'border-[#252525]/15 bg-[#FAFAF5]'
                      }`}
                    >
                      <p className="text-sm font-bold text-[#252525]">{pm.label}</p>
                      <p className="mt-1 text-xs text-[#252525]/70">{pm.hint}</p>
                    </button>
                  ))}
                </div>

                <div className="grid gap-5 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-sm font-bold text-[#252525]">
                      Starting price (INR ₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      disabled={pricingModel === 'custom'}
                      value={pricingModel === 'custom' ? '' : startingPriceRaw}
                      onChange={(e) => setStartingPriceRaw(e.target.value)}
                      placeholder={pricingModel === 'custom' ? 'Quote on inquiry' : '2999'}
                      className="w-full rounded-xl border border-[#252525]/25 px-4 py-3 text-sm disabled:bg-[#FAFAF5]"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-bold text-[#252525]">
                      Delivery estimate
                    </label>
                    <input
                      type="text"
                      value={deliveryEstimate}
                      onChange={(e) => setDeliveryEstimate(e.target.value)}
                      placeholder="3-5 days"
                      className="w-full rounded-xl border border-[#252525]/25 px-4 py-3 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-bold text-[#252525]">
                      Availability
                    </label>
                    <select
                      value={availability}
                      onChange={(e) =>
                        setAvailability(e.target.value as 'available' | 'limited' | 'booked')
                      }
                      className="w-full rounded-xl border border-[#252525]/25 bg-white px-4 py-3 text-sm"
                    >
                      <option value="available">Available</option>
                      <option value="limited">Limited Slots</option>
                      <option value="booked">Booked</option>
                    </select>
                  </div>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <h2 className="text-xl font-bold text-[#252525]">
                  Step 4: Portfolio & Proof
                </h2>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-[#252525]">
                      Demo URL
                    </label>
                    <input
                      type="url"
                      value={demoUrl}
                      onChange={(e) => setDemoUrl(e.target.value)}
                      placeholder="https://demo.youragent.dev"
                      className="w-full rounded-xl border border-[#252525]/20 px-4 py-3 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-[#252525]">
                      GitHub URL
                    </label>
                    <input
                      type="url"
                      value={githubUrl}
                      onChange={(e) => setGithubUrl(e.target.value)}
                      placeholder="https://github.com/you/agent"
                      className="w-full rounded-xl border border-[#252525]/20 px-4 py-3 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[#252525]">
                    Video demonstration URL
                  </label>
                  <input
                    type="url"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="https://loom.com/share/..."
                    className="w-full rounded-xl border border-[#252525]/20 px-4 py-3 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[#252525]">
                    Screenshot image URLs (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={screenshotsRaw}
                    onChange={(e) => setScreenshotsRaw(e.target.value)}
                    placeholder="https://example.com/screen-1.png"
                    className="w-full rounded-xl border border-[#252525]/20 px-4 py-3 text-sm"
                  />
                </div>
              </>
            )}

            {step === 4 && (
              <>
                <h2 className="text-xl font-bold text-[#252525]">
                  Step 5: Direct Contact Options
                </h2>
                <p className="text-xs text-[#252525]/75">
                  Choose which channels appear publicly on this agent’s page. Channels set to Private are never exposed.
                </p>

                <div className="space-y-3">
                  {CONTACT_CHANNELS.map((ch) => {
                    const value = contact[ch.key] ?? '';
                    const isPublic = contact.publicVisibility[ch.key] === true;
                    return (
                      <div
                        key={ch.key}
                        className="flex flex-col gap-2 rounded-xl border border-[#252525]/15 bg-[#FAFAF5] p-3.5 sm:flex-row sm:items-center"
                      >
                        <div className="sm:w-36">
                          <span className="text-xs font-bold text-[#252525]">{ch.label}</span>
                        </div>
                        <input
                          type="text"
                          value={value}
                          onChange={(e) =>
                            setContact((prev) => ({ ...prev, [ch.key]: e.target.value }))
                          }
                          placeholder={ch.placeholder}
                          className="flex-1 rounded-lg border border-[#252525]/20 bg-white px-3 py-2 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setContact((prev) => ({
                              ...prev,
                              publicVisibility: {
                                ...prev.publicVisibility,
                                [ch.key]: !prev.publicVisibility[ch.key],
                              },
                            }))
                          }
                          className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold sm:w-32 ${
                            isPublic
                              ? 'border-[#252525] bg-[#B9E7B0] text-[#252525]'
                              : 'border-[#252525]/20 bg-white text-[#252525]/65'
                          }`}
                        >
                          {isPublic ? (
                            <>
                              <Eye className="h-3.5 w-3.5" /> Public
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3.5 w-3.5" /> Private
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {step === 5 && (
              <>
                <h2 className="text-xl font-bold text-[#252525]">
                  Step 6: Review & Publish
                </h2>

                <div className="rounded-2xl border border-[#252525]/15 bg-[#FAFAF5] p-5 space-y-3">
                  <div className="flex items-center gap-3">
                    <AgentAvatar style={resolvedAvatar} name={name || 'Agent'} />
                    <div>
                      <span className="font-mono-label text-[10px] font-semibold uppercase text-[#4788F5]">
                        {category}
                      </span>
                      <h3 className="text-lg font-bold text-[#252525]">
                        {name || 'Untitled Agent'}
                      </h3>
                    </div>
                  </div>
                  <p className="text-sm text-[#252525]/80">
                    {shortDescription || 'No short description yet.'}
                  </p>
                  <div className="flex flex-wrap gap-2 text-xs text-[#252525]/70">
                    <span>Pricing: {pricingModel}</span>
                    {startingPriceRaw && (
                      <span>· From {formatINR(Number(startingPriceRaw))}</span>
                    )}
                    <span>· Delivery: {deliveryEstimate}</span>
                  </div>
                </div>

                <div className="rounded-xl border border-[#252525]/15 bg-[#FFE58A]/45 p-4 text-xs text-[#252525]/85">
                  {BRAND.directPaymentNotice}
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => saveAgent('draft')}
                    className="inline-flex items-center gap-2 rounded-xl border-[1.5px] border-[#252525]/30 bg-white px-5 py-3 text-sm font-bold text-[#252525] disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" />
                    Save as Draft
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => saveAgent('published')}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#252525] bg-[#4788F5] px-6 py-3 text-sm font-bold text-white shadow-[3px_3px_0px_#252525] disabled:opacity-60"
                  >
                    <Sparkles className="h-4 w-4" />
                    {saving ? 'Publishing...' : 'Publish Agent'}
                  </button>
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Bottom Wizard Navigation */}
        <div className="mt-8 flex items-center justify-between border-t border-[#252525]/10 pt-5">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#252525]/20 bg-white px-4 py-2 text-xs font-bold text-[#252525] disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Previous
          </button>

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
              className="inline-flex items-center gap-1.5 rounded-xl border-[1.5px] border-[#252525] bg-[#FFE58A] px-5 py-2 text-xs font-bold text-[#252525]"
            >
              Next: {STEPS[step + 1]}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#252525]/65">
              <CheckCircle2 className="h-4 w-4 text-[#4788F5]" /> Ready to publish
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

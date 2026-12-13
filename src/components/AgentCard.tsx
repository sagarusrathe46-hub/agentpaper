'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowUpRight, Bookmark, Crown, Star } from 'lucide-react';
import { formatAgentPrice } from '@/lib/currency';
import type { AgentListing } from '@/lib/marketplace';
import { ACCENT_COLORS } from '@/lib/constants';
import { AgentAvatar } from './AgentAvatar';
import { ContactDeveloperModal } from './ContactDeveloperModal';

const PRICING_LABELS: Record<string, string> = {
  fixed: 'Fixed Price',
  hourly: 'Hourly',
  subscription: 'Monthly',
  custom: 'Custom Quote',
};

const AVAILABILITY_BADGES: Record<string, { label: string; bg: string }> = {
  available: { label: 'Available', bg: '#B9E7B0' },
  limited: { label: 'Limited Slots', bg: '#FFE58A' },
  booked: { label: 'Booked', bg: '#FAFAF5' },
};

export function AgentCard({
  agent,
  initialSaved = false,
  onSaveToggle,
}: {
  agent: AgentListing;
  initialSaved?: boolean;
  onSaveToggle?: (agentId: string, saved: boolean) => void;
}) {
  const router = useRouter();
  const [contactOpen, setContactOpen] = useState(false);
  const [saved, setSaved] = useState(initialSaved);

  const accent =
    ACCENT_COLORS.find((a) => a.id === agent.accentColor) ?? ACCENT_COLORS[0];
  const avail =
    AVAILABILITY_BADGES[agent.availability] ?? AVAILABILITY_BADGES.available!;

  const priceDisplay = formatAgentPrice(agent.pricingModel, agent.startingPrice);

  const handleBookmark = async () => {
    const res = await fetch(`/api/agents/${agent.id}/save`, { method: 'POST' });
    if (res.ok) {
      const data = (await res.json()) as { saved: boolean };
      setSaved(data.saved);
      onSaveToggle?.(agent.id, data.saved);
    } else if (res.status === 401) {
      router.push('/login');
    }
  };

  return (
    <>
      <motion.article
        whileHover={{ y: -4 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className="paper-card group flex min-w-0 w-full flex-col justify-between overflow-hidden rounded-2xl p-4 transition-shadow hover:shadow-[0_14px_30px_-10px_rgba(37,37,37,0.12)] sm:p-5"
        style={{ backgroundColor: accent.tint }}
      >
        <div className="min-w-0">
          {/* Top bar */}
          <div className="flex min-w-0 items-start justify-between gap-2.5">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <AgentAvatar style={agent.avatarStyle} name={agent.name} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono-label rounded-md border border-[#252525]/15 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#252525]/80">
                    {agent.category}
                  </span>
                  {agent.featured && (
                    <span className="font-mono-label rounded-md border border-[#252525]/20 bg-[#FFE58A] px-1.5 py-0.5 text-[10px] font-semibold text-[#252525]">
                      Featured
                    </span>
                  )}
                  {agent.promoted && (
                    <span className="font-mono-label rounded-md border border-[#252525]/20 bg-[#C8EF79] px-1.5 py-0.5 text-[10px] font-semibold text-[#252525]">
                      Promoted
                    </span>
                  )}
                </div>
                <h3 className="mt-1 break-words text-lg font-bold tracking-tight text-[#252525]">
                  <Link href={`/agents/${agent.slug}`} className="hover:text-[#4788F5]">
                    {agent.name}
                  </Link>
                </h3>
                <p className="flex items-center gap-1 truncate text-xs text-[#252525]/65">
                  <span>
                    by <span className="font-medium text-[#252525]">{agent.developerName}</span>
                  </span>
                  {agent.developerIsPremium && (
                    <span
                      title="Premium Developer"
                      className="inline-flex items-center gap-0.5 rounded bg-[#B9D9FF] px-1.5 py-0.5 text-[9px] font-bold text-[#252525]"
                    >
                      <Crown className="h-2.5 w-2.5" /> PRO
                    </span>
                  )}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleBookmark}
              aria-label={saved ? 'Remove from saved agents' : 'Save agent'}
              className={`rounded-lg border p-1.5 transition-colors ${
                saved
                  ? 'border-[#252525] bg-[#FFE58A] text-[#252525]'
                  : 'border-[#252525]/15 bg-white text-[#252525]/55 hover:text-[#252525]'
              }`}
            >
              <Bookmark className="h-4 w-4" fill={saved ? 'currentColor' : 'none'} />
            </button>
          </div>

          {/* Description */}
          <p className="mt-3.5 line-clamp-3 text-sm leading-relaxed text-[#252525]/80">
            {agent.shortDescription}
          </p>

          {/* Capabilities */}
          {agent.capabilities.length > 0 && (
            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {agent.capabilities.slice(0, 3).map((cap) => (
                <span
                  key={cap}
                  className="rounded-md border border-[#252525]/12 bg-white/90 px-2 py-0.5 text-[11px] font-medium text-[#252525]/80"
                >
                  {cap}
                </span>
              ))}
            </div>
          )}

          {/* Tools */}
          {agent.tools.length > 0 && (
            <p className="font-mono-label mt-2.5 truncate text-[11px] text-[#252525]/55">
              Tools: {agent.tools.slice(0, 4).join(' · ')}
            </p>
          )}
        </div>

        {/* Bottom metadata & actions */}
        <div className="mt-5 border-t border-[#252525]/10 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <span className="font-semibold text-[#252525]">{priceDisplay}</span>
              <span className="ml-1.5 text-[#252525]/55">
                · {PRICING_LABELS[agent.pricingModel] ?? 'Custom'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {agent.reviewCount > 0 && agent.averageRating !== null && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#252525]/15 bg-white px-2 py-0.5 text-[11px] font-semibold">
                  <Star className="h-3 w-3 fill-[#FFE58A] text-[#252525]" />
                  {agent.averageRating} ({agent.reviewCount})
                </span>
              )}
              <span
                className="rounded-full border border-[#252525]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#252525]"
                style={{ backgroundColor: avail.bg }}
              >
                {avail.label}
              </span>
            </div>
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setContactOpen(true)}
              className="min-w-0 rounded-lg border-[1.5px] border-[#252525]/25 bg-white px-2.5 py-2 text-[11px] font-semibold text-[#252525] transition-colors hover:border-[#252525] hover:bg-[#FAFAF5] sm:px-3 sm:text-xs"
            >
              Contact Developer
            </button>
            <Link
              href={`/agents/${agent.slug}`}
              className="inline-flex min-w-0 items-center justify-center gap-1 rounded-lg border-[1.5px] border-[#252525] bg-[#4788F5] px-2.5 py-2 text-[11px] font-semibold text-white shadow-[2px_2px_0px_#252525] transition-transform hover:-translate-y-0.5 sm:px-3 sm:text-xs"
            >
              View Agent
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
            </Link>
          </div>
        </div>
      </motion.article>

      <ContactDeveloperModal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        agentId={agent.id}
        agentName={agent.name}
        developerName={agent.developerName}
        publicContacts={agent.publicContacts}
      />
    </>
  );
}

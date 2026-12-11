'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, FileText, Handshake, ShieldCheck, Sparkles } from 'lucide-react';
import { BRAND } from '@/lib/brand';
import { CATEGORIES } from '@/lib/constants';
import type { AgentListing } from '@/lib/marketplace';
import { AgentCard } from './AgentCard';

interface HomepageSectionsProps {
  stats: {
    agentsCount: number;
    developersCount: number;
    tasksCount: number;
    categoriesCount: number;
    includesDemoData: boolean;
  };
  featuredAgents: AgentListing[];
}

export function HomepageSections({ stats, featuredAgents }: HomepageSectionsProps) {
  const [hoveredCat, setHoveredCat] = useState<string | null>(null);

  const metricCards = [
    {
      label: 'AI Agents Listed',
      value: stats.agentsCount,
      accent: '#B9D9FF',
      note: 'Demo preview catalog',
    },
    {
      label: 'Independent Developers',
      value: stats.developersCount,
      accent: '#B9E7B0',
      note: 'Demo builder profiles',
    },
    {
      label: 'Tasks Posted',
      value: stats.tasksCount,
      accent: '#FFE58A',
      note: 'Demo open briefs',
    },
    {
      label: 'Categories Available',
      value: stats.categoriesCount,
      accent: '#C8EF79',
      note: 'Across workflows',
    },
  ];

  return (
    <>
      {/* Trust Indicators (clearly marked as demo data) */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono-label text-[11px] font-semibold uppercase tracking-wider text-[#252525]/60">
            Marketplace Snapshot
          </span>
          <span className="font-mono-label rounded-full border border-[#252525]/20 bg-[#FFE58A]/70 px-3 py-0.5 text-[11px] font-semibold text-[#252525]">
            Demo Preview Metrics — Live local database counts
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {metricCards.map((item, idx) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.35, delay: idx * 0.06 }}
              className="paper-card rounded-2xl p-5"
            >
              <div className="flex items-center justify-between">
                <span
                  className="h-3 w-3 rounded-full border border-[#252525]/30"
                  style={{ backgroundColor: item.accent }}
                />
                <span className="font-mono-label text-[10px] text-[#252525]/50">DEMO</span>
              </div>
              <p className="mt-3 text-3xl font-extrabold tracking-tight text-[#252525]">
                {item.value}
              </p>
              <p className="mt-1 text-sm font-semibold text-[#252525]">{item.label}</p>
              <p className="mt-0.5 text-xs text-[#252525]/55">{item.note}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Editorial Statement + Category Pills */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-50px' }}
          className="paper-card-crisp relative overflow-hidden rounded-3xl bg-[#FFFFFF] p-7 sm:p-10"
        >
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6">
              <span className="font-mono-label inline-block rounded-full border border-[#252525]/20 bg-[#B9D9FF] px-3 py-1 text-[11px] font-semibold">
                THE INDEPENDENT AGENT STUDIO
              </span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#252525] sm:text-4xl">
                {BRAND.altHeadline}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#252525]/75">
                {BRAND.supportingText}
              </p>
            </div>

            <div className="lg:col-span-6">
              <p className="font-mono-label mb-3 text-[11px] font-semibold uppercase tracking-wider text-[#252525]/60">
                Browse by Category
              </p>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => {
                  const isHovered = hoveredCat === cat;
                  return (
                    <Link
                      key={cat}
                      href={`/agents?category=${encodeURIComponent(cat)}`}
                      onMouseEnter={() => setHoveredCat(cat)}
                      onMouseLeave={() => setHoveredCat(null)}
                      className="relative rounded-full border border-[#252525]/20 bg-[#FAFAF5] px-3.5 py-1.5 text-xs font-semibold text-[#252525] transition-colors"
                    >
                      {isHovered && (
                        <motion.span
                          layoutId="home-category-pill"
                          transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                          className="absolute inset-0 rounded-full bg-[#FFE58A]"
                        />
                      )}
                      <span className="relative z-10">{cat}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Featured Agents */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-mono-label text-xs font-semibold uppercase tracking-wider text-[#4788F5]">
              Curated Showcase
            </span>
            <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-[#252525]">
              Featured AI Agents
            </h2>
          </div>
          <Link
            href="/agents"
            className="inline-flex items-center gap-1.5 rounded-xl border-[1.5px] border-[#252525] bg-white px-4 py-2 text-xs font-bold text-[#252525] shadow-[2px_2px_0px_#252525] transition-transform hover:-translate-y-0.5"
          >
            Explore all agents
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-7 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {featuredAgents.slice(0, 6).map((agent) => (
            <AgentCard key={agent.id} agent={agent} />
          ))}
        </div>
      </section>

      {/* How It Works & Zero-Middleman Pledge */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="text-center">
          <span className="font-mono-label inline-block rounded-full border border-[#252525]/20 bg-[#C8EF79] px-3 py-1 text-[11px] font-semibold">
            HOW AGENTPAPER WORKS
          </span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#252525] sm:text-4xl">
            Simple as posting a note. Direct as a handshake.
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#252525]/75 sm:text-base">
            No complicated AI jargon, no escrow lock-ins, and zero marketplace commissions.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="paper-card rounded-2xl bg-[#FFFFFF] p-6"
          >
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border-[1.5px] border-[#252525] bg-[#B9D9FF] shadow-[2px_2px_0px_#252525]">
              <FileText className="h-5 w-5 text-[#252525]" />
            </div>
            <p className="font-mono-label mt-4 text-xs font-semibold text-[#4788F5]">STEP 01</p>
            <h3 className="mt-1 text-lg font-bold text-[#252525]">
              Post a task or browse agents
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#252525]/75">
              Describe what you need done in plain English, or filter ready-built agents by category, tools, and pricing model.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.08 }}
            className="paper-card rounded-2xl bg-[#FFFFFF] p-6"
          >
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border-[1.5px] border-[#252525] bg-[#FFE58A] shadow-[2px_2px_0px_#252525]">
              <Sparkles className="h-5 w-5 text-[#252525]" />
            </div>
            <p className="font-mono-label mt-4 text-xs font-semibold text-[#4788F5]">STEP 02</p>
            <h3 className="mt-1 text-lg font-bold text-[#252525]">
              Compare proposals & capabilities
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#252525]/75">
              Independent developers send tailored proposals or share live agent demos, delivery estimates, and public contact links.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.16 }}
            className="paper-card rounded-2xl bg-[#FFFFFF] p-6"
          >
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border-[1.5px] border-[#252525] bg-[#B9E7B0] shadow-[2px_2px_0px_#252525]">
              <Handshake className="h-5 w-5 text-[#252525]" />
            </div>
            <p className="font-mono-label mt-4 text-xs font-semibold text-[#4788F5]">STEP 03</p>
            <h3 className="mt-1 text-lg font-bold text-[#252525]">
              Connect & pay directly
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#252525]/75">
              Reach out on Email, WhatsApp, Telegram, or Discord. Agree on scope and settle payment directly—AgentPaper stays out of your wallet.
            </p>
          </motion.div>
        </div>

        {/* Payment transparency box */}
        <div
          id="payments"
          className="mt-8 rounded-2xl border-[1.5px] border-[#252525] bg-[#FFE58A]/45 p-6 sm:p-8"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#252525]">
                <ShieldCheck className="h-4 w-4 text-[#4788F5]" />
                How Payments Work
              </div>
              <p className="mt-2 text-base font-semibold leading-relaxed text-[#252525]">
                {BRAND.directPaymentNotice}
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-2 text-xs font-semibold text-[#252525]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#4788F5]" /> No platform cut
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#4788F5]" /> No escrow holds
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#4788F5]" /> Direct agreements
              </span>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

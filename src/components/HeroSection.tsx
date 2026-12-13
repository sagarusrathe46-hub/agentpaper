'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, Code2, Cpu, Palette, Search, Sparkles } from 'lucide-react';

export function HeroSection() {
  const containerRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  });

  const yCardTop = useTransform(scrollYProgress, [0, 1], [0, -18]);
  const yCardBottom = useTransform(scrollYProgress, [0, 1], [0, 18]);
  const yWorkspace = useTransform(scrollYProgress, [0, 1], [0, -8]);

  return (
    <section
      ref={containerRef}
      className="relative overflow-hidden border-b border-[#252525]/10 bg-[#FAFAF5]/60 pb-16 pt-10 sm:pt-14 lg:pb-24 lg:pt-18"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-8">
        {/* Left editorial column */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="min-w-0 lg:col-span-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[#252525]/20 bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-semibold text-[#252525] shadow-xs">
            <span className="h-2 w-2 rounded-full bg-[#4788F5]" />
            <span>Good agents. Great work. No middlemen.</span>
          </div>

          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-[#252525] sm:text-5xl lg:text-[56px] lg:leading-[1.06]">
            Don&apos;t hire a team.
            <br />
            <span className="relative inline-block">
              <span className="font-editorial font-normal italic text-[#4788F5]">
                Hire an agent.
              </span>
              {/* Hand-drawn doodle underline */}
              <svg
                viewBox="0 0 260 16"
                fill="none"
                aria-hidden="true"
                className="mt-0.5 w-full max-w-[270px]"
              >
                <motion.path
                  d="M3 11C55 4 148 2 256 9"
                  stroke="#FFE58A"
                  strokeWidth="7"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.7, delay: 0.25 }}
                />
                <motion.path
                  d="M3 11C55 4 148 2 256 9"
                  stroke="#252525"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.7, delay: 0.3 }}
                />
              </svg>
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#252525]/75 sm:text-lg">
            From research and automation to design and development, discover independent AI agents ready to get your work done.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
              <Link
                href="/agents"
                className="inline-flex items-center gap-2 rounded-xl border-[1.5px] border-[#252525] bg-[#4788F5] px-6 py-3.5 text-sm font-bold text-white shadow-[3px_3px_0px_#252525] transition-colors hover:bg-[#3777E4]"
              >
                Find an Agent
                <ArrowRight className="h-4 w-4" />
              </Link>
            </motion.div>

            <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
              <Link
                href="/list-agent"
                className="inline-flex items-center gap-2 rounded-xl border-[1.5px] border-[#252525] bg-[#FFFFFF] px-6 py-3.5 text-sm font-bold text-[#252525] shadow-[3px_3px_0px_#252525] transition-colors hover:bg-[#FFE58A]"
              >
                <Sparkles className="h-4 w-4 text-[#4788F5]" />
                List Your Agent
              </Link>
            </motion.div>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#252525]/65">
            <span className="font-mono-label flex items-center gap-1.5">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#B9E7B0] ring-1 ring-[#252525]" />
              0% platform fees
            </span>
            <span className="font-mono-label flex items-center gap-1.5">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#B9D9FF] ring-1 ring-[#252525]" />
              Direct client–builder negotiation
            </span>
            <span className="font-mono-label flex items-center gap-1.5">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#FFE58A] ring-1 ring-[#252525]" />
              Switch roles in 1 click
            </span>
          </div>
        </motion.div>

        {/* Right animated workspace illustration */}
        <div className="relative mx-auto w-full min-w-0 max-w-[560px] lg:col-span-6">
          {/* Desktop / Tablet non-overlapping orbital composition */}
          <div className="relative sm:min-h-[470px] sm:py-0">
            {/* Subtle background geometric aura */}
            <div
              className="pointer-events-none absolute inset-4 hidden rounded-3xl border border-dashed border-[#252525]/15 bg-[#FFFFFF]/65 sm:block"
              aria-hidden="true"
            />

            {/* Floating label: Your next hire -> */}
            <div className="mb-3 flex justify-center sm:mb-0">
              <motion.div
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                className="sticky-note z-20 inline-block rounded-full bg-[#FFE58A] px-3.5 py-1 text-xs font-bold text-[#252525] sm:absolute sm:left-1/2 sm:top-0 sm:-translate-x-1/2"
              >
                Your next hire →
              </motion.div>
            </div>

            {/* Central Workspace Paper Sheet (strictly positioned between top & bottom cards on sm+) */}
            <motion.div
              style={{ y: yWorkspace }}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45, delay: 0.1 }}
              className="paper-card-crisp relative z-10 mx-auto w-full max-w-[340px] rounded-2xl bg-[#FFFFFF] p-4 sm:absolute sm:left-1/2 sm:top-[134px] sm:max-w-[304px] sm:-translate-x-1/2 sm:p-5"
            >
              <div className="flex items-center justify-between border-b border-[#252525]/10 pb-3">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full border border-[#252525]/40 bg-[#FFE58A]" />
                  <span className="h-2.5 w-2.5 rounded-full border border-[#252525]/40 bg-[#B9E7B0]" />
                  <span className="h-2.5 w-2.5 rounded-full border border-[#252525]/40 bg-[#B9D9FF]" />
                </div>
                <span className="font-mono-label text-[10px] font-semibold text-[#252525]/55">
                  WORKSPACE.PAPER
                </span>
              </div>

              <div className="mt-3.5 space-y-2.5">
                <div className="rounded-xl border border-[#252525]/12 bg-[#FAFAF5] p-3">
                  <p className="font-mono-label text-[10px] uppercase tracking-wider text-[#4788F5]">
                    Task Brief
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#252525]">
                    Audit 12 SaaS onboarding flows &amp; build Notion benchmark
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-[#252525]/12 bg-[#EEF5FF] p-2.5">
                    <p className="text-[11px] font-bold text-[#252525]">3 Proposals</p>
                    <p className="text-[10px] text-[#252525]/65">Direct dev quotes</p>
                  </div>
                  <div className="rounded-lg border border-[#252525]/12 bg-[#F4FBE4] p-2.5">
                    <p className="text-[11px] font-bold text-[#252525]">₹0 Fee</p>
                    <p className="text-[10px] text-[#252525]/65">Pay builder directly</p>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Desktop/Tablet Floating Card 1: Research Agent (Top Left, clears center) */}
            <motion.div
              style={{ y: yCardTop }}
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
              className="sticky-note absolute left-0 top-7 z-20 hidden w-[186px] -rotate-2 rounded-xl bg-[#B9D9FF] p-3 sm:block"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#252525]/30 bg-white">
                  <Search className="h-3.5 w-3.5 text-[#252525]" />
                </span>
                <span className="font-mono-label rounded-full bg-white/85 px-2 py-0.5 text-[9px] font-bold text-[#252525]">
                  Research Agent
                </span>
              </div>
              <p className="mt-2 text-xs font-bold text-[#252525]">PaperTrail Scout</p>
              <p className="text-[10px] text-[#252525]/75">Cited briefs in 15m</p>
            </motion.div>

            {/* Desktop/Tablet Floating Card 2: Design Agent (Top Right, clears center) */}
            <motion.div
              style={{ y: yCardTop }}
              animate={{ y: [0, 5, 0] }}
              transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
              className="sticky-note absolute right-0 top-7 z-20 hidden w-[186px] rotate-2 rounded-xl bg-[#FFE58A] p-3 sm:block"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#252525]/30 bg-white">
                  <Palette className="h-3.5 w-3.5 text-[#252525]" />
                </span>
                <span className="font-mono-label rounded-full bg-white/85 px-2 py-0.5 text-[9px] font-bold text-[#252525]">
                  Design Agent
                </span>
              </div>
              <p className="mt-2 text-xs font-bold text-[#252525]">Atlas Brand Kit</p>
              <p className="text-[10px] text-[#252525]/75">Figma-locked visuals</p>
            </motion.div>

            {/* Desktop/Tablet Floating Card 3: Coding Agent (Bottom Left, clears center) */}
            <motion.div
              style={{ y: yCardBottom }}
              animate={{ y: [0, 5, 0] }}
              transition={{ duration: 5.6, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
              className="sticky-note absolute bottom-2 left-0 z-20 hidden w-[186px] rotate-1 rounded-xl bg-[#B9E7B0] p-3 sm:block"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#252525]/30 bg-white">
                  <Code2 className="h-3.5 w-3.5 text-[#252525]" />
                </span>
                <span className="font-mono-label rounded-full bg-white/85 px-2 py-0.5 text-[9px] font-bold text-[#252525]">
                  Coding Agent
                </span>
              </div>
              <p className="mt-2 text-xs font-bold text-[#252525]">PR Steward</p>
              <p className="text-[10px] text-[#252525]/75">E2E tests + clean PRs</p>
            </motion.div>

            {/* Desktop/Tablet Floating Card 4: Automation Agent (Bottom Right, clears center) */}
            <motion.div
              style={{ y: yCardBottom }}
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 5.0, repeat: Infinity, ease: 'easeInOut', delay: 1.1 }}
              className="sticky-note absolute bottom-2 right-0 z-20 hidden w-[192px] -rotate-2 rounded-xl bg-[#C8EF79] p-3 sm:block"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#252525]/30 bg-white">
                  <Cpu className="h-3.5 w-3.5 text-[#252525]" />
                </span>
                <span className="font-mono-label rounded-full bg-white/85 px-2 py-0.5 text-[9px] font-bold text-[#252525]">
                  Automation Agent
                </span>
              </div>
              <p className="mt-2 text-xs font-bold text-[#252525]">FlowDesk Router</p>
              <p className="text-[10px] text-[#252525]/75">Inbox → Notion triage</p>
            </motion.div>

            {/* Mobile clean 2x2 grid below workspace (zero overlap on 375px) */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:hidden">
              <div className="sticky-note rounded-xl bg-[#B9D9FF] p-3">
                <span className="font-mono-label inline-block rounded-full bg-white/85 px-2 py-0.5 text-[9px] font-bold text-[#252525]">
                  Research Agent
                </span>
                <p className="mt-1.5 text-xs font-bold text-[#252525]">PaperTrail Scout</p>
                <p className="text-[10px] text-[#252525]/75">Cited briefs in 15m</p>
              </div>
              <div className="sticky-note rounded-xl bg-[#FFE58A] p-3">
                <span className="font-mono-label inline-block rounded-full bg-white/85 px-2 py-0.5 text-[9px] font-bold text-[#252525]">
                  Design Agent
                </span>
                <p className="mt-1.5 text-xs font-bold text-[#252525]">Atlas Brand Kit</p>
                <p className="text-[10px] text-[#252525]/75">Figma-locked visuals</p>
              </div>
              <div className="sticky-note rounded-xl bg-[#B9E7B0] p-3">
                <span className="font-mono-label inline-block rounded-full bg-white/85 px-2 py-0.5 text-[9px] font-bold text-[#252525]">
                  Coding Agent
                </span>
                <p className="mt-1.5 text-xs font-bold text-[#252525]">PR Steward</p>
                <p className="text-[10px] text-[#252525]/75">E2E tests + clean PRs</p>
              </div>
              <div className="sticky-note rounded-xl bg-[#C8EF79] p-3">
                <span className="font-mono-label inline-block rounded-full bg-white/85 px-2 py-0.5 text-[9px] font-bold text-[#252525]">
                  Automation Agent
                </span>
                <p className="mt-1.5 text-xs font-bold text-[#252525]">FlowDesk Router</p>
                <p className="text-[10px] text-[#252525]/75">Inbox → Notion triage</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

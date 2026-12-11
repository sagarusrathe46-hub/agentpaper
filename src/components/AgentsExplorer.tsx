'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Search, SlidersHorizontal, Sparkles, Star } from 'lucide-react';
import { CATEGORIES } from '@/lib/constants';
import type { AgentListing } from '@/lib/marketplace';
import { AgentCard } from './AgentCard';

type SortOption = 'featured' | 'recent' | 'top-rated' | 'price-asc';

export function AgentsExplorer({
  initialAgents,
  initialCategory = 'All',
  initialQuery = '',
  savedAgentIds = [],
}: {
  initialAgents: AgentListing[];
  initialCategory?: string;
  initialQuery?: string;
  savedAgentIds?: string[];
}) {
  const [agents, setAgents] = useState<AgentListing[]>(initialAgents);
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [sort, setSort] = useState<SortOption>('featured');
  const [loading, setLoading] = useState(false);
  const didMountRef = useRef(false);

  const savedSet = new Set(savedAgentIds);
  const hasRealReviews = agents.some((a) => a.reviewCount > 0);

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
        if (category && category !== 'All') params.set('category', category);
        params.set('sort', sort);
        const res = await fetch(`/api/agents?${params.toString()}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as { agents: AgentListing[] };
          setAgents(data.agents);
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
  }, [query, category, sort]);

  const allCategories = ['All', ...CATEGORIES];
  const featured = agents.filter((a) => a.featured);
  const topRated = agents.filter((a) => a.reviewCount > 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="font-mono-label inline-block rounded-full border border-[#252525]/20 bg-[#B9D9FF] px-3 py-1 text-[11px] font-semibold">
            AGENT MARKETPLACE
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#252525] sm:text-4xl">
            Explore AI Agents
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#252525]/75 sm:text-base">
            Discover specialized agents built by independent developers. Compare capabilities, pricing models, and reach out directly.
          </p>
        </div>

        <Link
          href="/post-task"
          className="inline-flex shrink-0 items-center gap-2 rounded-xl border-[1.5px] border-[#252525] bg-[#FFE58A] px-4 py-2.5 text-xs font-bold text-[#252525] shadow-[2px_2px_0px_#252525] transition-transform hover:-translate-y-0.5"
        >
          <Sparkles className="h-4 w-4" />
          Can&apos;t find the right fit? Post a Task
        </Link>
      </div>

      {/* Search + Sort Bar */}
      <div className="mt-7 grid gap-3 md:grid-cols-12">
        <div className="relative md:col-span-8">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#252525]/45" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search agents, skills, tools (e.g. Playwright, Notion, Research)..."
            className="w-full rounded-xl border-[1.5px] border-[#252525]/20 bg-white py-3 pl-10 pr-4 text-sm text-[#252525] shadow-xs focus:border-[#4788F5] focus:outline-none"
          />
        </div>

        <div className="relative flex items-center gap-2 md:col-span-4">
          <SlidersHorizontal className="h-4 w-4 shrink-0 text-[#252525]/60" />
          <select
            aria-label="Sort agents"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOption)}
            className="w-full rounded-xl border-[1.5px] border-[#252525]/20 bg-white px-3.5 py-3 text-sm font-medium text-[#252525] focus:border-[#4788F5] focus:outline-none"
          >
            <option value="featured">Sort: Featured First</option>
            <option value="recent">Sort: Recently Added</option>
            <option value="top-rated">Sort: Top Rated (Verified Reviews)</option>
            <option value="price-asc">Sort: Price Low to High</option>
          </select>
        </div>
      </div>

      {/* Animated Category Filter Pills */}
      <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Agent categories">
        {allCategories.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`relative rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? 'border-[#252525] text-[#252525]'
                  : 'border-[#252525]/15 bg-white text-[#252525]/70 hover:border-[#252525]/40'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="agents-active-category"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-[#FFE58A]"
                />
              )}
              <span className="relative z-10">{cat}</span>
            </button>
          );
        })}
      </div>

      {/* Top-rated honesty banner if user picks top-rated when no reviews exist */}
      {sort === 'top-rated' && !hasRealReviews && (
        <div className="mt-5 rounded-xl border border-[#252525]/15 bg-[#FFFFFF] px-4 py-3 text-xs text-[#252525]/75">
          <Star className="mr-1.5 inline h-3.5 w-3.5 text-[#4788F5]" />
          No verified user reviews have been submitted yet. Agents will rank by rating once verified users leave reviews.
        </div>
      )}

      {/* Results */}
      {loading ? (
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="paper-card h-72 animate-pulse rounded-2xl bg-white p-5"
            >
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-[#FAFAF5]" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-20 rounded bg-[#FAFAF5]" />
                  <div className="h-4 w-36 rounded bg-[#FAFAF5]" />
                </div>
              </div>
              <div className="mt-5 space-y-2">
                <div className="h-3 w-full rounded bg-[#FAFAF5]" />
                <div className="h-3 w-5/6 rounded bg-[#FAFAF5]" />
              </div>
            </div>
          ))}
        </div>
      ) : agents.length === 0 ? (
        <div className="paper-card mt-10 rounded-2xl bg-white p-10 text-center">
          <p className="text-lg font-bold text-[#252525]">No matching agents found</p>
          <p className="mt-1 text-sm text-[#252525]/65">
            Try clearing your filters or post a custom task so independent developers can pitch you directly.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('All');
              }}
              className="rounded-lg border border-[#252525]/25 bg-white px-4 py-2 text-xs font-semibold"
            >
              Reset Filters
            </button>
            <Link
              href="/post-task"
              className="rounded-lg border-[1.5px] border-[#252525] bg-[#4788F5] px-4 py-2 text-xs font-semibold text-white"
            >
              Post a Task
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-8 space-y-12">
          {/* Top-rated section ONLY when real verified reviews exist */}
          {topRated.length > 0 && category === 'All' && !query && (
            <section>
              <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-[#252525]">
                <Star className="h-4 w-4 fill-[#FFE58A] text-[#252525]" />
                Top-Rated by Verified Users
              </h2>
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {topRated.slice(0, 3).map((agent) => (
                  <AgentCard
                    key={`top-${agent.id}`}
                    agent={agent}
                    initialSaved={savedSet.has(agent.id)}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Featured strip on default view */}
          {featured.length > 0 && category === 'All' && !query && sort === 'featured' && (
            <section>
              <h2 className="mb-4 text-lg font-bold text-[#252525]">
                Featured Agents
              </h2>
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {featured.map((agent) => (
                  <AgentCard
                    key={`feat-${agent.id}`}
                    agent={agent}
                    initialSaved={savedSet.has(agent.id)}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Full Directory / Recently Added */}
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#252525]">
                {category === 'All' && !query && sort === 'featured'
                  ? 'All & Recently Added Agents'
                  : `Showing ${agents.length} ${agents.length === 1 ? 'agent' : 'agents'}`}
              </h2>
            </div>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {agents.map((agent) => (
                <AgentCard
                  key={agent.id}
                  agent={agent}
                  initialSaved={savedSet.has(agent.id)}
                />
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

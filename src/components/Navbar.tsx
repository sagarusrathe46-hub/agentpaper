'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeftRight, LayoutDashboard, LogOut, Menu, Plus, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useAuth } from './AuthProvider';
import { PaperBrandMark } from './PaperBrandMark';

const NAV_LINKS = [
  { href: '/agents', label: 'Explore Agents' },
  { href: '/work', label: 'Find Work' },
  { href: '/#how-it-works', label: 'How It Works' },
];

export function Navbar() {
  const pathname = usePathname();
  const { user, switchRole, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [switching, setSwitching] = useState(false);

  const handleToggleRole = async () => {
    if (!user || switching) return;
    setSwitching(true);
    const next = user.activeRole === 'developer' ? 'client' : 'developer';
    await switchRole(next);
    setSwitching(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#252525]/12 bg-[#FAFAF5]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Left: Logo */}
        <PaperBrandMark />

        {/* Centre: Primary navigation */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {NAV_LINKS.map((link) => {
            const active =
              link.href !== '/#how-it-works' && pathname?.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#FFE58A]/70 text-[#252525]'
                    : 'text-[#252525]/75 hover:bg-[#FFFFFF] hover:text-[#252525]'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Actions */}
        <div className="hidden items-center gap-2.5 lg:flex">
          {!user ? (
            <>
              <Link
                href="/login"
                className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-[#252525]/80 transition-colors hover:bg-white hover:text-[#252525]"
              >
                Log in
              </Link>
              <Link
                href="/register?role=developer"
                className="whitespace-nowrap rounded-lg border-[1.5px] border-[#252525]/25 bg-white px-3.5 py-2 text-sm font-semibold text-[#252525] transition-all hover:-translate-y-0.5 hover:border-[#252525]"
              >
                Join as Developer
              </Link>
              <Link
                href="/post-task"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border-[1.5px] border-[#252525] bg-[#4788F5] px-4 py-2 text-sm font-semibold text-white shadow-[2px_2px_0px_#252525] transition-all hover:-translate-y-0.5 active:translate-y-0"
              >
                <Plus className="h-4 w-4" />
                Post a Task
              </Link>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleToggleRole}
                disabled={switching}
                title="Switch between Client & Developer view without changing accounts"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border-[1.5px] border-[#252525]/20 bg-white px-3 py-1.5 text-xs font-semibold text-[#252525] transition-colors hover:border-[#252525]"
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    user.activeRole === 'developer' ? 'bg-[#4788F5]' : 'bg-[#C8EF79]'
                  }`}
                />
                <span>{user.activeRole === 'developer' ? 'Developer Mode' : 'Client Mode'}</span>
                <ArrowLeftRight className="h-3 w-3 text-[#252525]/50" />
              </button>

              <Link
                href="/dashboard"
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border-[1.5px] px-3 py-2 text-sm font-semibold transition-colors ${
                  pathname?.startsWith('/dashboard')
                    ? 'border-[#252525] bg-[#FFE58A] text-[#252525]'
                    : 'border-[#252525]/20 bg-white text-[#252525] hover:border-[#252525]'
                }`}
              >
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </Link>

              {user.isAdmin && (
                <Link
                  href="/admin"
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border-[1.5px] px-3 py-2 text-sm font-semibold transition-colors ${
                    pathname?.startsWith('/admin')
                      ? 'border-[#252525] bg-[#FFE58A] text-[#252525]'
                      : 'border-[#252525]/20 bg-white text-[#252525] hover:border-[#252525]'
                  }`}
                >
                  <ShieldCheck className="h-4 w-4 text-[#4788F5]" />
                  Admin
                </Link>
              )}

              {user.activeRole === 'developer' ? (
                <Link
                  href="/list-agent"
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border-[1.5px] border-[#252525] bg-[#C8EF79] px-3.5 py-2 text-sm font-semibold text-[#252525] shadow-[2px_2px_0px_#252525] transition-transform hover:-translate-y-0.5"
                >
                  <Sparkles className="h-4 w-4" />
                  List Agent
                </Link>
              ) : (
                <Link
                  href="/post-task"
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border-[1.5px] border-[#252525] bg-[#4788F5] px-3.5 py-2 text-sm font-semibold text-white shadow-[2px_2px_0px_#252525] transition-transform hover:-translate-y-0.5"
                >
                  <Plus className="h-4 w-4" />
                  Post a Task
                </Link>
              )}

              <button
                type="button"
                onClick={logout}
                aria-label="Log out"
                title="Log out"
                className="rounded-lg p-2 text-[#252525]/60 transition-colors hover:bg-white hover:text-[#252525]"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          )}
        </div>

        {/* Mobile / Tablet menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#252525]/20 bg-white text-[#252525] lg:hidden"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile / Tablet drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-t border-[#252525]/10 bg-[#FFFFFF] lg:hidden"
          >
            <div className="space-y-2 px-4 py-4">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[#252525] hover:bg-[#FAFAF5]"
                >
                  {link.label}
                </Link>
              ))}
              <div className="my-2 border-t border-[#252525]/10 pt-3 flex flex-col gap-2">
                {!user ? (
                  <>
                    <Link
                      href="/login"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-lg border border-[#252525]/20 px-3 py-2.5 text-center text-sm font-semibold text-[#252525]"
                    >
                      Log in
                    </Link>
                    <Link
                      href="/register?role=developer"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-lg border border-[#252525]/20 bg-[#FFE58A] px-3 py-2.5 text-center text-sm font-semibold text-[#252525]"
                    >
                      Join as Developer
                    </Link>
                    <Link
                      href="/post-task"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-lg border-[1.5px] border-[#252525] bg-[#4788F5] px-3 py-2.5 text-center text-sm font-semibold text-white"
                    >
                      Post a Task
                    </Link>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleToggleRole}
                      className="flex items-center justify-between rounded-lg border border-[#252525]/20 bg-[#FAFAF5] px-3 py-2.5 text-sm font-semibold text-[#252525]"
                    >
                      <span>
                        Mode: {user.activeRole === 'developer' ? 'Developer' : 'Client'}
                      </span>
                      <span className="text-xs text-[#4788F5]">Switch</span>
                    </button>
                    <Link
                      href="/dashboard"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-lg border border-[#252525]/20 bg-[#FFE58A] px-3 py-2.5 text-center text-sm font-semibold text-[#252525]"
                    >
                      Dashboard
                    </Link>
                    {user.isAdmin && (
                      <Link
                        href="/admin"
                        onClick={() => setMobileOpen(false)}
                        className="rounded-lg border border-[#252525]/20 bg-[#B9D9FF] px-3 py-2.5 text-center text-sm font-semibold text-[#252525]"
                      >
                        Admin Panel
                      </Link>
                    )}
                    <Link
                      href="/post-task"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-lg border-[1.5px] border-[#252525] bg-[#4788F5] px-3 py-2.5 text-center text-sm font-semibold text-white"
                    >
                      Post a Task
                    </Link>
                    <Link
                      href="/list-agent"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-lg border border-[#252525] bg-[#C8EF79] px-3 py-2.5 text-center text-sm font-semibold text-[#252525]"
                    >
                      List Your Agent
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        void logout();
                      }}
                      className="rounded-lg px-3 py-2 text-sm font-medium text-[#252525]/70 hover:bg-[#FAFAF5]"
                    >
                      Log out
                    </button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

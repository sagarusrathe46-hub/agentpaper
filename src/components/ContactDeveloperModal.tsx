'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, ExternalLink, MessageSquare, ShieldCheck, X } from 'lucide-react';
import { BRAND } from '@/lib/brand';
import type { PublicContactChannel } from '@/lib/privacy';
import { useAuth } from './AuthProvider';

interface ContactDeveloperModalProps {
  open: boolean;
  onClose: () => void;
  agentId: string;
  agentName: string;
  developerName: string;
  publicContacts: PublicContactChannel[];
}

export function ContactDeveloperModal({
  open,
  onClose,
  agentId,
  agentName,
  developerName,
  publicContacts,
}: ContactDeveloperModalProps) {
  const { user } = useAuth();
  const [subject, setSubject] = useState(`Interested in ${agentName}`);
  const [message, setMessage] = useState('');
  const [clientContact, setClientContact] = useState(user?.email ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentId,
          subject,
          message,
          clientContact,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Could not send inquiry');
      } else {
        setSent(true);
      }
    } catch {
      setError('Network error while sending inquiry');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#252525]/35 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Contact ${developerName}`}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            className="paper-card-crisp relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl p-6"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close contact dialog"
              className="absolute right-4 top-4 rounded-lg border border-[#252525]/15 p-1.5 text-[#252525]/70 hover:bg-[#FAFAF5] hover:text-[#252525]"
            >
              <X className="h-4 w-4" />
            </button>

            <span className="font-mono-label inline-block rounded-full border border-[#252525]/20 bg-[#FFE58A] px-2.5 py-0.5 text-[11px] font-semibold">
              DIRECT CONNECTION
            </span>
            <h2 className="mt-2 text-xl font-bold text-[#252525]">
              Contact {developerName}
            </h2>
            <p className="mt-1 text-sm text-[#252525]/70">
              Regarding <span className="font-semibold text-[#252525]">{agentName}</span>
            </p>

            {/* Consented Public Contact Options */}
            <div className="mt-5 rounded-xl border border-[#252525]/15 bg-[#FAFAF5] p-4">
              <p className="font-mono-label mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#252525]/65">
                Public Contact Channels
              </p>
              {publicContacts.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {publicContacts.map((ch) =>
                    ch.href ? (
                      <a
                        key={ch.key}
                        href={ch.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#252525]/20 bg-white px-3 py-1.5 text-xs font-semibold text-[#252525] transition-colors hover:border-[#4788F5] hover:text-[#4788F5]"
                      >
                        <span>{ch.label}:</span>
                        <span className="font-normal">{ch.value}</span>
                        <ExternalLink className="h-3 w-3 opacity-60" />
                      </a>
                    ) : (
                      <span
                        key={ch.key}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#252525]/20 bg-white px-3 py-1.5 text-xs font-semibold text-[#252525]"
                      >
                        <span>{ch.label}:</span>
                        <span className="font-normal">{ch.value}</span>
                      </span>
                    )
                  )}
                </div>
              ) : (
                <p className="text-xs text-[#252525]/65">
                  This developer keeps direct handles private. Send a message below and they’ll reply using your contact details.
                </p>
              )}
            </div>

            {/* Platform Inquiry Form */}
            <div className="mt-5">
              {sent ? (
                <div className="rounded-xl border border-[#252525]/20 bg-[#B9E7B0]/45 p-5 text-center">
                  <CheckCircle2 className="mx-auto h-8 w-8 text-[#252525]" />
                  <h3 className="mt-2 font-bold text-[#252525]">Inquiry sent!</h3>
                  <p className="mt-1 text-sm text-[#252525]/75">
                    {developerName} can now review your inquiry in their dashboard and reach out directly.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-4 rounded-lg border-[1.5px] border-[#252525] bg-white px-4 py-2 text-xs font-semibold"
                  >
                    Done
                  </button>
                </div>
              ) : !user ? (
                <div className="rounded-xl border border-[#252525]/15 bg-[#B9D9FF]/30 p-4">
                  <p className="text-sm font-medium text-[#252525]">
                    Want to send a tracked inquiry through AgentPaper?
                  </p>
                  <p className="mt-1 text-xs text-[#252525]/70">
                    Sign in to track inquiry status in your dashboard—or use the developer’s public contact links above.
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Link
                      href="/login"
                      className="rounded-lg border-[1.5px] border-[#252525] bg-[#4788F5] px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      Log in to Send Inquiry
                    </Link>
                    <Link
                      href="/register"
                      className="rounded-lg border border-[#252525]/25 bg-white px-3.5 py-2 text-xs font-semibold text-[#252525]"
                    >
                      Create Account
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#252525]">
                    <MessageSquare className="h-4 w-4 text-[#4788F5]" />
                    <span>Or send a direct AgentPaper inquiry</span>
                  </div>

                  {error && (
                    <p className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700">
                      {error}
                    </p>
                  )}

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#252525]/80">
                      Subject
                    </label>
                    <input
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full rounded-lg border border-[#252525]/25 bg-white px-3 py-2 text-sm text-[#252525] focus:border-[#4788F5] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#252525]/80">
                      What do you need help with?
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Briefly describe your workflow, timeline, or questions..."
                      className="w-full rounded-lg border border-[#252525]/25 bg-white px-3 py-2 text-sm text-[#252525] focus:border-[#4788F5] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#252525]/80">
                      How should the developer reply to you?
                    </label>
                    <input
                      type="text"
                      required
                      value={clientContact}
                      onChange={(e) => setClientContact(e.target.value)}
                      placeholder="Email, Telegram, Discord, or WhatsApp..."
                      className="w-full rounded-lg border border-[#252525]/25 bg-white px-3 py-2 text-sm text-[#252525] focus:border-[#4788F5] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-lg border-[1.5px] border-[#252525] bg-[#4788F5] px-4 py-2.5 text-sm font-semibold text-white shadow-[2px_2px_0px_#252525] transition-transform hover:-translate-y-0.5 disabled:opacity-60"
                  >
                    {submitting ? 'Sending...' : 'Send Inquiry'}
                  </button>
                </form>
              )}
            </div>

            <div className="mt-5 flex items-start gap-2 rounded-xl border border-[#252525]/12 bg-[#FAFAF5] p-3 text-[11px] leading-relaxed text-[#252525]/70">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#4788F5]" />
              <p>{BRAND.directPaymentNotice}</p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

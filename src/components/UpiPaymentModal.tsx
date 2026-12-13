'use client';

import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, CheckCircle2, Clock, Copy, QrCode, ShieldCheck, X } from 'lucide-react';
import { formatINR } from '@/lib/currency';
import type { PaymentType, PlatformPaymentSettings } from '@/lib/monetization';

interface UpiPaymentModalProps {
  open: boolean;
  onClose: () => void;
  paymentType: PaymentType;
  amount: number;
  title: string;
  subtitle: string;
  agentId?: string | null;
  settings: PlatformPaymentSettings;
  onSubmitted: () => void;
}

/** Deterministic decorative QR matrix fallback when admin hasn't uploaded a QR image yet */
function FallbackUpiQrSvg({ seedText }: { seedText: string }) {
  const cells = useMemo(() => {
    const size = 21;
    const grid: boolean[] = [];
    let hash = 2166136261;
    for (let i = 0; i < seedText.length; i++) {
      hash ^= seedText.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const inFinderTopLeft = r < 7 && c < 7;
        const inFinderTopRight = r < 7 && c >= size - 7;
        const inFinderBottomLeft = r >= size - 7 && c < 7;
        if (inFinderTopLeft || inFinderTopRight || inFinderBottomLeft) {
          const lr = r < 7 ? r : r - (size - 7);
          const lc = c < 7 ? c : c - (size - 7);
          const border = lr === 0 || lr === 6 || lc === 0 || lc === 6;
          const inner = lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4;
          grid.push(border || inner);
        } else {
          hash ^= (r * 31 + c * 17) & 0xff;
          hash = Math.imul(hash, 16777619);
          grid.push((hash >>> 24) % 2 === 0);
        }
      }
    }
    return grid;
  }, [seedText]);

  return (
    <svg
      viewBox="0 0 21 21"
      className="h-40 w-40 rounded-lg border border-[#252525]/20 bg-white p-2"
      role="img"
      aria-label="UPI QR Code"
    >
      {cells.map((filled, idx) => {
        if (!filled) return null;
        const x = idx % 21;
        const y = Math.floor(idx / 21);
        return <rect key={idx} x={x} y={y} width="1" height="1" fill="#252525" />;
      })}
    </svg>
  );
}

export function UpiPaymentModal({
  open,
  onClose,
  paymentType,
  amount,
  title,
  subtitle,
  agentId = null,
  settings,
  onSubmitted,
}: UpiPaymentModalProps) {
  const [txRef, setTxRef] = useState('');
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const upiUri = `upi://pay?pa=${encodeURIComponent(settings.upiId)}&pn=AgentPaper&am=${amount}&cu=INR`;

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(settings.upiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentType,
          transactionReference: txRef,
          agentId,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Could not submit payment confirmation');
      } else {
        setSubmitted(true);
        setTxRef('');
        onSubmitted();
      }
    } catch {
      setError('Network error while submitting payment confirmation');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setSubmitted(false);
    setError('');
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#252525]/40 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            className="paper-card-crisp relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6"
          >
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close payment modal"
              className="absolute right-4 top-4 rounded-lg border border-[#252525]/15 p-1.5 text-[#252525]/70 hover:bg-[#FAFAF5]"
            >
              <X className="h-4 w-4" />
            </button>

            <span className="font-mono-label inline-flex items-center gap-1.5 rounded-full border border-[#252525]/20 bg-[#FFE58A] px-2.5 py-0.5 text-[10px] font-semibold">
              <QrCode className="h-3 w-3" /> UPI QR MANUAL PAYMENT
            </span>
            <h2 className="mt-2 text-xl font-extrabold text-[#252525]">{title}</h2>
            <p className="mt-0.5 text-xs text-[#252525]/70">{subtitle}</p>

            {submitted ? (
              <div className="mt-5 rounded-2xl border border-[#252525]/20 bg-[#B9E7B0]/45 p-6 text-center">
                <Clock className="mx-auto h-9 w-9 text-[#252525]" />
                <h3 className="mt-2 text-lg font-bold text-[#252525]">
                  Submitted — Pending Admin Verification
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#252525]/80">
                  Your payment confirmation is recorded as <strong>PENDING</strong>. Your plan or placement activates only after an administrator verifies receipt of {formatINR(amount)}.
                </p>
                <button
                  type="button"
                  onClick={handleClose}
                  className="mt-4 rounded-xl border-[1.5px] border-[#252525] bg-white px-5 py-2 text-xs font-bold text-[#252525]"
                >
                  Back to Billing
                </button>
              </div>
            ) : (
              <>
                {/* Amount + QR + UPI ID */}
                <div className="mt-4 rounded-2xl border border-[#252525]/15 bg-[#FAFAF5] p-4">
                  <div className="flex items-center justify-between border-b border-[#252525]/10 pb-3">
                    <span className="text-xs font-semibold text-[#252525]/70">
                      Amount Payable
                    </span>
                    <span className="text-2xl font-extrabold text-[#252525]">
                      {formatINR(amount)}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-col items-center text-center">
                    {settings.qrImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={settings.qrImageUrl}
                        alt="AgentPaper UPI QR Code"
                        className="h-44 w-44 rounded-xl border border-[#252525]/20 bg-white object-contain p-2"
                      />
                    ) : (
                      <div className="flex flex-col items-center">
                        <FallbackUpiQrSvg seedText={upiUri} />
                        <span className="mt-1.5 text-[10px] text-[#252525]/60">
                          Preview QR for {settings.upiId} (upload custom QR in Admin Settings)
                        </span>
                      </div>
                    )}

                    <div className="mt-3 flex w-full items-center justify-between gap-2 rounded-xl border border-[#252525]/20 bg-white px-3 py-2">
                      <div className="min-w-0 text-left">
                        <span className="font-mono-label block text-[9px] uppercase text-[#252525]/55">
                          UPI ID
                        </span>
                        <span className="block truncate text-sm font-bold text-[#252525]">
                          {settings.upiId}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyUpi}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#252525]/25 bg-[#FFE58A] px-3 py-1.5 text-xs font-bold text-[#252525]"
                      >
                        {copied ? (
                          <>
                            <Check className="h-3.5 w-3.5" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" /> Copy UPI ID
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-[#252525]/75">
                    {settings.paymentInstructions}
                  </p>
                </div>

                {/* Submission Form */}
                <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                  {error && (
                    <p className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700">
                      {error}
                    </p>
                  )}

                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#252525]">
                      UPI Transaction Reference / UTR Number *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={6}
                      maxLength={64}
                      value={txRef}
                      onChange={(e) => setTxRef(e.target.value)}
                      placeholder="e.g. 431982019482"
                      className="w-full rounded-xl border border-[#252525]/25 bg-white px-3.5 py-2.5 text-sm focus:border-[#4788F5] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#252525] bg-[#4788F5] px-5 py-3 text-sm font-bold text-white shadow-[2px_2px_0px_#252525] disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {submitting ? 'Submitting...' : 'Submit Payment Confirmation'}
                  </button>
                </form>

                <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#252525]/12 bg-[#FAFAF5] p-3 text-[11px] text-[#252525]/70">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#4788F5]" />
                  <p>
                    Submitting a reference does not activate Premium or Featured status automatically. An admin verifies your payment manually before activation.
                  </p>
                </div>
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

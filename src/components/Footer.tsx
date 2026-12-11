import Link from 'next/link';
import { BRAND } from '@/lib/brand';
import { PaperBrandMark } from './PaperBrandMark';

export function Footer() {
  return (
    <footer className="mt-24 border-t border-[#252525]/12 bg-[#FFFFFF]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-4">
            <PaperBrandMark />
            <p className="font-editorial text-xl text-[#252525]">
              “{BRAND.tagline}”
            </p>
            <div className="rounded-xl border border-[#252525]/15 bg-[#FAFAF5] p-4 text-xs leading-relaxed text-[#252525]/80">
              <span className="font-mono-label mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#4788F5]">
                Direct-Connection Policy
              </span>
              {BRAND.directPaymentNotice}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            <div>
              <h3 className="font-mono-label mb-3 text-xs font-semibold uppercase tracking-wider text-[#252525]/60">
                Marketplace
              </h3>
              <ul className="space-y-2.5 text-sm text-[#252525]/80">
                <li>
                  <Link href="/agents" className="hover:text-[#4788F5] transition-colors">
                    Explore Agents
                  </Link>
                </li>
                <li>
                  <Link href="/work" className="hover:text-[#4788F5] transition-colors">
                    Find Work
                  </Link>
                </li>
                <li>
                  <Link href="/post-task" className="hover:text-[#4788F5] transition-colors">
                    Post a Task
                  </Link>
                </li>
                <li>
                  <Link href="/list-agent" className="hover:text-[#4788F5] transition-colors">
                    List Your Agent
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-mono-label mb-3 text-xs font-semibold uppercase tracking-wider text-[#252525]/60">
                Account
              </h3>
              <ul className="space-y-2.5 text-sm text-[#252525]/80">
                <li>
                  <Link href="/dashboard" className="hover:text-[#4788F5] transition-colors">
                    Dashboard
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="hover:text-[#4788F5] transition-colors">
                    Log in
                  </Link>
                </li>
                <li>
                  <Link
                    href="/register?role=developer"
                    className="hover:text-[#4788F5] transition-colors"
                  >
                    Join as Developer
                  </Link>
                </li>
                <li>
                  <Link href="/forgot-password" className="hover:text-[#4788F5] transition-colors">
                    Reset Password
                  </Link>
                </li>
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <h3 className="font-mono-label mb-3 text-xs font-semibold uppercase tracking-wider text-[#252525]/60">
                How It Works
              </h3>
              <ul className="space-y-2.5 text-sm text-[#252525]/80">
                <li>
                  <Link href="/#how-it-works" className="hover:text-[#4788F5] transition-colors">
                    Zero-Middleman Flow
                  </Link>
                </li>
                <li>
                  <Link href="/#payments" className="hover:text-[#4788F5] transition-colors">
                    Direct Payments
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[#252525]/10 pt-6 text-xs text-[#252525]/60 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} {BRAND.name}. Built for independent builders & curious teams.</p>
          <p className="font-mono-label">No escrow · No platform fees · Direct contact</p>
        </div>
      </div>
    </footer>
  );
}

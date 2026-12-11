import Link from 'next/link';
import { BRAND } from '@/lib/brand';

export function PaperBrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href="/"
      className="group inline-flex items-center gap-2.5 text-[#252525] focus:outline-none"
    >
      <span className="relative flex h-9 w-9 items-center justify-center rounded-lg border-[1.5px] border-[#252525] bg-[#FFE58A] shadow-[2px_2px_0px_#252525] transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:rotate-[-3deg]">
        {/* Folded corner paper + playful eyes doodle */}
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="text-[#252525]"
        >
          <path
            d="M5 4.5C5 3.67 5.67 3 6.5 3H14.5L19 7.5V19.5C19 20.33 18.33 21 17.5 21H6.5C5.67 21 5 20.33 5 19.5V4.5Z"
            fill="#FFFFFF"
            stroke="#252525"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M14.5 3V7.5H19"
            stroke="#252525"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="9.5" cy="12.5" r="1.2" fill="#252525" />
          <circle cx="14.5" cy="12.5" r="1.2" fill="#252525" />
          <path
            d="M9.8 16C10.5 16.9 13.5 16.9 14.2 16"
            stroke="#4788F5"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-[18px] font-bold tracking-tight text-[#252525]">
          {BRAND.name}
        </span>
        {!compact && (
          <span className="font-mono-label mt-0.5 text-[9.5px] tracking-wider text-[#252525]/60">
            NO MIDDLEMEN
          </span>
        )}
      </span>
    </Link>
  );
}

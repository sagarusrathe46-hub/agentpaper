import { sanitizeExternalUrl } from '@/lib/privacy';

const PRESET_MAP: Record<
  string,
  { bg: string; accent: string; eyeColor: string; badge: string }
> = {
  'bot-blue': { bg: '#B9D9FF', accent: '#4788F5', eyeColor: '#252525', badge: '✦' },
  'bot-green': { bg: '#B9E7B0', accent: '#252525', eyeColor: '#252525', badge: '⚙' },
  'bot-lime': { bg: '#C8EF79', accent: '#4788F5', eyeColor: '#252525', badge: '⚡' },
  'bot-yellow': { bg: '#FFE58A', accent: '#252525', eyeColor: '#252525', badge: '✎' },
  'bot-electric': { bg: '#4788F5', accent: '#FFE58A', eyeColor: '#FFFFFF', badge: '◎' },
  'bot-paper': { bg: '#FAFAF5', accent: '#B9D9FF', eyeColor: '#252525', badge: '❐' },
};

export function AgentAvatar({
  style,
  name,
  size = 'md',
}: {
  style: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const safeUrl =
    style.startsWith('http://') || style.startsWith('https://')
      ? sanitizeExternalUrl(style)
      : '';

  const dims =
    size === 'sm'
      ? 'h-10 w-10 rounded-lg'
      : size === 'lg'
        ? 'h-16 w-16 rounded-2xl'
        : 'h-12 w-12 rounded-xl';

  if (safeUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={safeUrl}
        alt={`${name} avatar`}
        className={`${dims} border-[1.5px] border-[#252525]/20 bg-white object-cover`}
      />
    );
  }

  const preset = PRESET_MAP[style] ?? PRESET_MAP['bot-blue']!;
  const isDarkBg = style === 'bot-electric';

  return (
    <div
      className={`${dims} relative flex shrink-0 items-center justify-center border-[1.5px] border-[#252525] shadow-[2px_2px_0px_#252525]`}
      style={{ backgroundColor: preset.bg }}
      aria-hidden="true"
    >
      <svg width="26" height="26" viewBox="0 0 28 28" fill="none">
        <rect
          x="5"
          y="7"
          width="18"
          height="15"
          rx="4"
          fill={isDarkBg ? '#252525' : '#FFFFFF'}
          stroke={isDarkBg ? '#FFFFFF' : '#252525'}
          strokeWidth="1.7"
        />
        <path
          d="M14 4V7"
          stroke={isDarkBg ? '#FFFFFF' : '#252525'}
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <circle cx="14" cy="3.5" r="1.5" fill={preset.accent} />
        <circle cx="10.5" cy="13.5" r="1.4" fill={preset.eyeColor} />
        <circle cx="17.5" cy="13.5" r="1.4" fill={preset.eyeColor} />
        <path
          d="M10.5 17.5C11.7 18.7 16.3 18.7 17.5 17.5"
          stroke={isDarkBg ? '#FFE58A' : '#4788F5'}
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

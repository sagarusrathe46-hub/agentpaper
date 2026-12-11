import {
  CONTACT_CHANNELS,
  type ContactChannelKey,
  type ContactInfo,
  type ContactVisibility,
  EMPTY_CONTACT_INFO,
} from './constants';

export interface PublicContactChannel {
  key: ContactChannelKey;
  label: string;
  value: string;
  href: string | null;
}

export function sanitizeExternalUrl(rawUrl: string | undefined | null): string {
  if (!rawUrl) return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function parseJsonArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    return [];
  }
}

export function parseJsonObject<T extends Record<string, unknown>>(
  raw: string | null | undefined,
  fallback: T
): T {
  if (!raw) return fallback;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as T;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function parseContactInfo(raw: string | null | undefined): ContactInfo {
  const baseVisibility: ContactVisibility = { ...EMPTY_CONTACT_INFO.publicVisibility };
  if (!raw) {
    return { ...EMPTY_CONTACT_INFO, publicVisibility: baseVisibility };
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ...EMPTY_CONTACT_INFO, publicVisibility: baseVisibility };
    }
    const obj = parsed as Record<string, unknown>;
    const rawVis =
      obj.publicVisibility && typeof obj.publicVisibility === 'object'
        ? (obj.publicVisibility as Record<string, unknown>)
        : {};

    for (const ch of CONTACT_CHANNELS) {
      baseVisibility[ch.key] = rawVis[ch.key] === true;
    }

    return {
      email: typeof obj.email === 'string' ? obj.email : '',
      whatsapp: typeof obj.whatsapp === 'string' ? obj.whatsapp : '',
      telegram: typeof obj.telegram === 'string' ? obj.telegram : '',
      discord: typeof obj.discord === 'string' ? obj.discord : '',
      linkedin: typeof obj.linkedin === 'string' ? obj.linkedin : '',
      website: typeof obj.website === 'string' ? obj.website : '',
      github: typeof obj.github === 'string' ? obj.github : '',
      publicVisibility: baseVisibility,
    };
  } catch {
    return { ...EMPTY_CONTACT_INFO, publicVisibility: baseVisibility };
  }
}

function buildContactHref(key: ContactChannelKey, value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  switch (key) {
    case 'email':
      return `mailto:${v}`;
    case 'whatsapp': {
      if (v.startsWith('http://') || v.startsWith('https://')) {
        return sanitizeExternalUrl(v) || null;
      }
      const digits = v.replace(/[^\d]/g, '');
      return digits ? `https://wa.me/${digits}` : null;
    }
    case 'telegram': {
      if (v.startsWith('http://') || v.startsWith('https://')) {
        return sanitizeExternalUrl(v) || null;
      }
      const handle = v.replace(/^@/, '');
      return handle ? `https://t.me/${encodeURIComponent(handle)}` : null;
    }
    case 'discord':
      return v.startsWith('http://') || v.startsWith('https://')
        ? sanitizeExternalUrl(v) || null
        : null;
    case 'linkedin':
    case 'website':
    case 'github':
      return sanitizeExternalUrl(v.startsWith('http') ? v : `https://${v}`) || null;
  }
}

export function getPublicContactChannels(
  developerContactRaw: string | null | undefined,
  agentOverrideRaw?: string | null | undefined
): PublicContactChannel[] {
  const devContact = parseContactInfo(developerContactRaw);
  const overrideContact = agentOverrideRaw ? parseContactInfo(agentOverrideRaw) : null;

  const hasOverrideValues =
    overrideContact &&
    CONTACT_CHANNELS.some((ch) => {
      const val = overrideContact[ch.key];
      return typeof val === 'string' && val.trim().length > 0;
    });

  const source = hasOverrideValues && overrideContact ? overrideContact : devContact;

  const visible: PublicContactChannel[] = [];
  for (const ch of CONTACT_CHANNELS) {
    const isPublic = source.publicVisibility[ch.key] === true;
    const rawVal = source[ch.key];
    const value = typeof rawVal === 'string' ? rawVal.trim() : '';
    if (isPublic && value.length > 0) {
      visible.push({
        key: ch.key,
        label: ch.label,
        value,
        href: buildContactHref(ch.key, value),
      });
    }
  }
  return visible;
}

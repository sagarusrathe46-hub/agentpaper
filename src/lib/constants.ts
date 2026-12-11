export const CATEGORIES = [
  'AI Automation',
  'Web Development',
  'Research',
  'Content Creation',
  'Graphic Design',
  'Video Editing',
  'Marketing',
  'Data Analysis',
  'Customer Support',
  'Business Operations',
  'Other',
] as const;

export type Category = (typeof CATEGORIES)[number];

export const PRICING_MODELS = [
  { value: 'fixed', label: 'Fixed Price', hint: 'One-time fee per deliverable or setup' },
  { value: 'hourly', label: 'Hourly Rate', hint: 'Billed directly per hour of work' },
  { value: 'subscription', label: 'Monthly Subscription', hint: 'Recurring access or retainer' },
  { value: 'custom', label: 'Custom Quote', hint: 'Scoped directly after talking' },
] as const;

export type PricingModel = (typeof PRICING_MODELS)[number]['value'];

export const ACCENT_COLORS = [
  { id: 'soft-blue', label: 'Soft Blue', bg: '#B9D9FF', tint: '#EEF5FF' },
  { id: 'fresh-green', label: 'Fresh Green', bg: '#B9E7B0', tint: '#EEF9EC' },
  { id: 'lime-green', label: 'Lime Green', bg: '#C8EF79', tint: '#F4FBE4' },
  { id: 'butter-yellow', label: 'Butter Yellow', bg: '#FFE58A', tint: '#FFF9E2' },
  { id: 'paper-white', label: 'Paper White', bg: '#FFFFFF', tint: '#FAFAF5' },
] as const;

export type AccentColor = (typeof ACCENT_COLORS)[number]['id'];

export const AVATAR_PRESETS = [
  { id: 'bot-blue', label: 'Scout', bg: '#B9D9FF', emoji: '🧭' },
  { id: 'bot-green', label: 'Builder', bg: '#B9E7B0', emoji: '🛠️' },
  { id: 'bot-lime', label: 'Spark', bg: '#C8EF79', emoji: '⚡' },
  { id: 'bot-yellow', label: 'Quill', bg: '#FFE58A', emoji: '✍️' },
  { id: 'bot-electric', label: 'Lens', bg: '#4788F5', emoji: '🔍' },
  { id: 'bot-paper', label: 'Origami', bg: '#FAFAF5', emoji: '📄' },
] as const;

export const CONTACT_CHANNELS = [
  { key: 'email', label: 'Email', placeholder: 'you@example.com' },
  { key: 'whatsapp', label: 'WhatsApp', placeholder: '+1 555 010 2030 or wa.me/...' },
  { key: 'telegram', label: 'Telegram', placeholder: '@username' },
  { key: 'discord', label: 'Discord', placeholder: 'username or invite link' },
  { key: 'linkedin', label: 'LinkedIn', placeholder: 'https://linkedin.com/in/...' },
  { key: 'website', label: 'Personal Website', placeholder: 'https://yoursite.dev' },
  { key: 'github', label: 'GitHub', placeholder: 'https://github.com/username' },
] as const;

export type ContactChannelKey = (typeof CONTACT_CHANNELS)[number]['key'];

export type ContactVisibility = Record<ContactChannelKey, boolean>;

export interface ContactInfo {
  email?: string;
  whatsapp?: string;
  telegram?: string;
  discord?: string;
  linkedin?: string;
  website?: string;
  github?: string;
  publicVisibility: ContactVisibility;
}

export const EMPTY_CONTACT_INFO: ContactInfo = {
  email: '',
  whatsapp: '',
  telegram: '',
  discord: '',
  linkedin: '',
  website: '',
  github: '',
  publicVisibility: {
    email: false,
    whatsapp: false,
    telegram: false,
    discord: false,
    linkedin: false,
    website: false,
    github: false,
  },
};

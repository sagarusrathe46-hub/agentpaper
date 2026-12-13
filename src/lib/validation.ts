import { z } from 'zod';
import { ACCENT_COLORS, CATEGORIES, PRICING_MODELS } from './constants';

const categoryValues = CATEGORIES as unknown as [string, ...string[]];
const pricingValues = PRICING_MODELS.map((p) => p.value) as [string, ...string[]];
const accentValues = ACCENT_COLORS.map((a) => a.id) as [string, ...string[]];

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  initialRole: z.enum(['client', 'developer']).default('client'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Invalid email').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(10, 'Invalid reset token'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export const contactInfoSchema = z.object({
  email: z.string().trim().max(160).optional().default(''),
  whatsapp: z.string().trim().max(160).optional().default(''),
  telegram: z.string().trim().max(160).optional().default(''),
  discord: z.string().trim().max(160).optional().default(''),
  linkedin: z.string().trim().max(240).optional().default(''),
  website: z.string().trim().max(240).optional().default(''),
  github: z.string().trim().max(240).optional().default(''),
  publicVisibility: z
    .object({
      email: z.boolean().optional().default(false),
      whatsapp: z.boolean().optional().default(false),
      telegram: z.boolean().optional().default(false),
      discord: z.boolean().optional().default(false),
      linkedin: z.boolean().optional().default(false),
      website: z.boolean().optional().default(false),
      github: z.boolean().optional().default(false),
    })
    .optional(),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  avatarUrl: z.string().trim().max(500).optional(),
  bio: z.string().trim().max(1200).optional(),
  skills: z.array(z.string().trim().min(1).max(60)).max(25).optional(),
  portfolioLinks: z.array(z.string().trim().max(300)).max(10).optional(),
  socialLinks: z
    .object({
      x: z.string().trim().max(240).optional(),
      linkedin: z.string().trim().max(240).optional(),
      github: z.string().trim().max(240).optional(),
      website: z.string().trim().max(240).optional(),
    })
    .optional(),
  availability: z.enum(['available', 'limited', 'unavailable']).optional(),
  contactInfo: contactInfoSchema.optional(),
});

export const agentPayloadSchema = z.object({
  name: z.string().trim().min(2, 'Agent name must be at least 2 characters').max(100),
  shortDescription: z.string().trim().min(10, 'Short description must be at least 10 characters').max(220),
  overview: z.string().trim().min(20, 'Overview must be at least 20 characters').max(4000),
  problemsSolved: z.string().trim().max(2000).optional().default(''),
  useCases: z.array(z.string().trim().min(1).max(200)).max(10).optional().default([]),
  category: z.enum(categoryValues),
  avatarStyle: z.string().trim().max(300).optional().default('bot-blue'),
  accentColor: z.enum(accentValues).optional().default('soft-blue'),
  capabilities: z.array(z.string().trim().min(1).max(100)).max(20).optional().default([]),
  tasksCompleted: z.array(z.string().trim().min(1).max(160)).max(15).optional().default([]),
  tools: z.array(z.string().trim().min(1).max(60)).max(20).optional().default([]),
  pricingModel: z.enum(pricingValues),
  startingPrice: z.number().int().min(0).max(1000000).nullable().optional().default(null),
  deliveryEstimate: z.string().trim().max(80).optional().default('3-5 days'),
  availability: z.enum(['available', 'limited', 'booked']).optional().default('available'),
  demoUrl: z.string().trim().max(300).optional().default(''),
  githubUrl: z.string().trim().max(300).optional().default(''),
  videoUrl: z.string().trim().max(300).optional().default(''),
  screenshots: z.array(z.string().trim().max(300)).max(8).optional().default([]),
  contactOverrides: contactInfoSchema.optional(),
  status: z.enum(['draft', 'published', 'paused']).optional().default('published'),
});

export const agentUpdateSchema = z.object({
  name: z.string().trim().min(2, 'Agent name must be at least 2 characters').max(100).optional(),
  shortDescription: z.string().trim().min(10, 'Short description must be at least 10 characters').max(220).optional(),
  overview: z.string().trim().min(20, 'Overview must be at least 20 characters').max(4000).optional(),
  problemsSolved: z.string().trim().max(2000).optional(),
  useCases: z.array(z.string().trim().min(1).max(200)).max(10).optional(),
  category: z.enum(categoryValues).optional(),
  avatarStyle: z.string().trim().max(300).optional(),
  accentColor: z.enum(accentValues).optional(),
  capabilities: z.array(z.string().trim().min(1).max(100)).max(20).optional(),
  tasksCompleted: z.array(z.string().trim().min(1).max(160)).max(15).optional(),
  tools: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  pricingModel: z.enum(pricingValues).optional(),
  startingPrice: z.number().int().min(0).max(1000000).nullable().optional(),
  deliveryEstimate: z.string().trim().max(80).optional(),
  availability: z.enum(['available', 'limited', 'booked']).optional(),
  demoUrl: z.string().trim().max(300).optional(),
  githubUrl: z.string().trim().max(300).optional(),
  videoUrl: z.string().trim().max(300).optional(),
  screenshots: z.array(z.string().trim().max(300)).max(8).optional(),
  contactOverrides: contactInfoSchema.optional(),
  status: z.enum(['draft', 'published', 'paused']).optional(),
});

export const taskPayloadSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(140),
  description: z.string().trim().min(15, 'Please describe what needs to be done').max(4000),
  category: z.enum(categoryValues),
  expectedDeliverables: z.string().trim().min(5, 'Describe expected deliverables').max(2000),
  budgetRange: z.string().trim().max(100).optional().default(''),
  desiredDeadline: z.string().trim().max(100).optional().default(''),
  requiredSkills: z.array(z.string().trim().min(1).max(60)).max(20).optional().default([]),
  referenceLinks: z.array(z.string().trim().max(300)).max(10).optional().default([]),
  contactPreference: z.enum(['Platform Inquiry', 'Email', 'WhatsApp', 'Telegram', 'Discord']),
  contactHandle: z.string().trim().max(180).optional().default(''),
});

export const taskUpdateSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(140).optional(),
  description: z.string().trim().min(15, 'Please describe what needs to be done').max(4000).optional(),
  category: z.enum(categoryValues).optional(),
  expectedDeliverables: z.string().trim().min(5, 'Describe expected deliverables').max(2000).optional(),
  budgetRange: z.string().trim().max(100).optional(),
  desiredDeadline: z.string().trim().max(100).optional(),
  requiredSkills: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  referenceLinks: z.array(z.string().trim().max(300)).max(10).optional(),
  contactPreference: z.enum(['Platform Inquiry', 'Email', 'WhatsApp', 'Telegram', 'Discord']).optional(),
  contactHandle: z.string().trim().max(180).optional(),
  status: z.enum(['open', 'in_review', 'closed']).optional(),
});

export const proposalPayloadSchema = z.object({
  taskId: z.string().trim().min(1),
  agentId: z.string().trim().nullable().optional().default(null),
  proposedSolution: z.string().trim().min(15, 'Proposed solution must be at least 15 characters').max(3000),
  estimatedDelivery: z.string().trim().min(2, 'Provide estimated delivery time').max(100),
  proposedPrice: z.string().trim().min(1, 'Provide proposed price or quote').max(100),
  contactDetails: z.string().trim().min(3, 'Provide your contact details').max(240),
});

export const inquiryPayloadSchema = z.object({
  agentId: z.string().trim().min(1),
  subject: z.string().trim().min(3, 'Subject is required').max(140),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(3000),
  clientContact: z.string().trim().min(3, 'Provide a way for the developer to reply').max(200),
});

export const reviewPayloadSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(5, 'Review comment must be at least 5 characters').max(1500),
});

export const upiPaymentSubmissionSchema = z.object({
  paymentType: z.enum(['premium_subscription', 'featured_agent', 'agent_promotion']),
  transactionReference: z
    .string()
    .trim()
    .min(6, 'Enter a valid UPI transaction reference / UTR (at least 6 characters)')
    .max(64),
  agentId: z.string().trim().nullable().optional(),
});

export const adminPaymentReviewSchema = z.object({
  action: z.enum(['approve', 'reject']),
  rejectionReason: z.string().trim().max(300).optional(),
});

export const adminSubscriptionUpdateSchema = z.object({
  action: z.enum(['activate_premium', 'downgrade_free', 'extend_days']),
  days: z.number().int().min(1).max(365).optional(),
});

export const adminFeaturedUpdateSchema = z.object({
  action: z.enum(['approve', 'reject', 'remove', 'extend_days']),
  days: z.number().int().min(1).max(90).optional(),
});

export const adminSettingsUpdateSchema = z.object({
  upiId: z.string().trim().min(3, 'Enter a valid UPI ID').max(120),
  qrImageUrl: z.string().trim().max(500000).optional().default(''),
  paymentInstructions: z.string().trim().min(10).max(1500),
  premiumPrice: z.number().int().min(1).max(100000),
  featuredPrice: z.number().int().min(1).max(100000),
  promotionPrice: z.number().int().min(1).max(100000),
  subscriptionDuration: z.number().int().min(1).max(365),
  featuredDuration: z.number().int().min(1).max(90),
});

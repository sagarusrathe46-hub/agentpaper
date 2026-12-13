import crypto from 'node:crypto';
import { DEFAULT_CURRENCY } from './currency';
import { getDb, type DbExecutor } from './db';

export type PlanTier = 'free' | 'premium';
export type SubscriptionStatus = 'active' | 'expired';
export type PaymentType = 'premium_subscription' | 'featured_agent' | 'agent_promotion';
export type PaymentStatus = 'pending' | 'approved' | 'rejected';
export type PlacementType = 'featured' | 'promotion';
export type FeaturedStatus = 'pending' | 'active' | 'expired' | 'rejected' | 'removed';

export const FREE_AGENT_LIMIT = 3;
export const PREMIUM_AGENT_LIMIT = 30;

export interface PlatformPaymentSettings {
  upiId: string;
  qrImageUrl: string;
  paymentInstructions: string;
  premiumPrice: number;
  featuredPrice: number;
  promotionPrice: number;
  subscriptionDuration: number;
  featuredDuration: number;
  updatedAt: string;
}

export interface DeveloperSubscription {
  developerId: string;
  plan: PlanTier;
  status: SubscriptionStatus;
  startDate: string;
  expiryDate: string | null;
  agentListingLimit: number;
  createdAt: string;
  updatedAt: string;
}

export interface PublishingAllowance {
  plan: PlanTier;
  status: SubscriptionStatus;
  isPremium: boolean;
  limit: number;
  publishedCount: number;
  draftOrPausedCount: number;
  remaining: number;
  canPublishMore: boolean;
  exceedsFreeLimit: boolean;
  startDate: string;
  expiryDate: string | null;
  includedFeaturedAvailable: boolean;
}

export interface PaymentRequestRecord {
  id: string;
  developerId: string;
  developerName?: string;
  developerEmail?: string;
  agentId: string | null;
  agentName?: string | null;
  paymentType: PaymentType;
  amount: number;
  currency: string;
  transactionReference: string;
  status: PaymentStatus;
  createdAt: string;
  reviewedAt: string | null;
  reviewedBy: string | null;
  rejectionReason: string;
}

export interface FeaturedAgentRecord {
  id: string;
  developerId: string;
  developerName?: string;
  agentId: string;
  agentName?: string;
  agentSlug?: string;
  placementType: PlacementType;
  status: FeaturedStatus;
  startDate: string | null;
  expiryDate: string | null;
  paymentRequestId: string | null;
  isPlanIncluded: boolean;
  createdAt: string;
}

export interface ExpirySweepResult {
  downgradedSubscriptions: number;
  expiredPlacements: number;
  ranAt: string;
}

async function readSettingsFromExecutor(db: DbExecutor): Promise<PlatformPaymentSettings> {
  const row = await db.get<Record<string, unknown>>(
    'SELECT * FROM platform_payment_settings WHERE id = 1'
  );

  if (!row) {
    const now = new Date().toISOString();
    return {
      upiId: 'agentpaper@upi',
      qrImageUrl: '',
      paymentInstructions:
        'Scan the UPI QR code or copy the UPI ID, pay the exact amount in INR, and enter your UTR / transaction reference.',
      premiumPrice: 199,
      featuredPrice: 49,
      promotionPrice: 99,
      subscriptionDuration: 30,
      featuredDuration: 7,
      updatedAt: now,
    };
  }

  return {
    upiId: String(row.upi_id),
    qrImageUrl: String(row.qr_image_url || ''),
    paymentInstructions: String(row.payment_instructions || ''),
    premiumPrice: Number(row.premium_price ?? 199),
    featuredPrice: Number(row.featured_price ?? 49),
    promotionPrice: Number(row.promotion_price ?? 99),
    subscriptionDuration: Number(row.subscription_duration ?? 30),
    featuredDuration: Number(row.featured_duration ?? 7),
    updatedAt: String(row.updated_at),
  };
}

export async function getPlatformPaymentSettings(): Promise<PlatformPaymentSettings> {
  const db = await getDb();
  return readSettingsFromExecutor(db);
}

export async function updatePlatformPaymentSettings(
  input: Partial<Omit<PlatformPaymentSettings, 'updatedAt'>>
): Promise<PlatformPaymentSettings> {
  const db = await getDb();
  const current = await readSettingsFromExecutor(db);
  const now = new Date().toISOString();

  const next: PlatformPaymentSettings = {
    upiId: input.upiId !== undefined ? input.upiId : current.upiId,
    qrImageUrl: input.qrImageUrl !== undefined ? input.qrImageUrl : current.qrImageUrl,
    paymentInstructions:
      input.paymentInstructions !== undefined
        ? input.paymentInstructions
        : current.paymentInstructions,
    premiumPrice: input.premiumPrice !== undefined ? input.premiumPrice : current.premiumPrice,
    featuredPrice: input.featuredPrice !== undefined ? input.featuredPrice : current.featuredPrice,
    promotionPrice:
      input.promotionPrice !== undefined ? input.promotionPrice : current.promotionPrice,
    subscriptionDuration:
      input.subscriptionDuration !== undefined
        ? input.subscriptionDuration
        : current.subscriptionDuration,
    featuredDuration:
      input.featuredDuration !== undefined ? input.featuredDuration : current.featuredDuration,
    updatedAt: now,
  };

  await db.run(
    `UPDATE platform_payment_settings SET
      upi_id = ?,
      qr_image_url = ?,
      payment_instructions = ?,
      premium_price = ?,
      featured_price = ?,
      promotion_price = ?,
      subscription_duration = ?,
      featured_duration = ?,
      updated_at = ?
     WHERE id = 1`,
    next.upiId,
    next.qrImageUrl,
    next.paymentInstructions,
    next.premiumPrice,
    next.featuredPrice,
    next.promotionPrice,
    next.subscriptionDuration,
    next.featuredDuration,
    now
  );

  return next;
}

async function syncAgentPlacementFlagsWithExecutor(
  db: DbExecutor,
  agentId: string,
  nowIso: string
): Promise<void> {
  const activeFeatured = await db.get(
    `SELECT 1 FROM featured_agents
     WHERE agent_id = ? AND placement_type = 'featured'
       AND status = 'active'
       AND (expiry_date IS NULL OR expiry_date > ?)`,
    agentId,
    nowIso
  );

  const activePromoted = await db.get(
    `SELECT 1 FROM featured_agents
     WHERE agent_id = ? AND placement_type = 'promotion'
       AND status = 'active'
       AND (expiry_date IS NULL OR expiry_date > ?)`,
    agentId,
    nowIso
  );

  await db.run(
    'UPDATE agents SET featured = ?, promoted = ?, updated_at = ? WHERE id = ?',
    activeFeatured ? 1 : 0,
    activePromoted ? 1 : 0,
    nowIso,
    agentId
  );
}

export async function syncAgentPlacementFlags(agentId: string, nowIso?: string): Promise<void> {
  const db = await getDb();
  await syncAgentPlacementFlagsWithExecutor(db, agentId, nowIso ?? new Date().toISOString());
}

export async function runExpirySweep(referenceNow?: Date): Promise<ExpirySweepResult> {
  const db = await getDb();
  const nowIso = (referenceNow ?? new Date()).toISOString();

  return db.transaction(async (tx) => {
    // 1. Downgrade expired Premium subscriptions back to Free (preserve existing agents & payments)
    const subResult = await tx.run(
      `UPDATE developer_subscriptions
       SET plan = 'free',
           status = 'expired',
           agent_listing_limit = ?,
           updated_at = ?
       WHERE plan = 'premium'
         AND status = 'active'
         AND expiry_date IS NOT NULL
         AND expiry_date <= ?`,
      FREE_AGENT_LIMIT,
      nowIso,
      nowIso
    );

    // 2. Expire active featured & promotion placements whose expiry_date passed
    const expiredPlacementsRows = await tx.all<{
      id: string;
      agent_id: string;
      placement_type: string;
    }>(
      `SELECT id, agent_id, placement_type
       FROM featured_agents
       WHERE status = 'active'
         AND expiry_date IS NOT NULL
         AND expiry_date <= ?`,
      nowIso
    );

    if (expiredPlacementsRows.length > 0) {
      await tx.run(
        `UPDATE featured_agents
         SET status = 'expired'
         WHERE status = 'active'
           AND expiry_date IS NOT NULL
           AND expiry_date <= ?`,
        nowIso
      );

      const affectedAgentIds = Array.from(
        new Set(expiredPlacementsRows.map((r) => r.agent_id))
      );
      for (const agentId of affectedAgentIds) {
        await syncAgentPlacementFlagsWithExecutor(tx, agentId, nowIso);
      }
    }

    return {
      downgradedSubscriptions: Number(subResult.rowsAffected ?? 0),
      expiredPlacements: expiredPlacementsRows.length,
      ranAt: nowIso,
    };
  });
}

async function ensureSubscriptionWithExecutor(
  db: DbExecutor,
  developerId: string
): Promise<DeveloperSubscription> {
  const existing = await db.get<Record<string, unknown>>(
    'SELECT * FROM developer_subscriptions WHERE developer_id = ?',
    developerId
  );

  if (!existing) {
    const now = new Date().toISOString();
    await db.run(
      `INSERT OR IGNORE INTO developer_subscriptions (
        developer_id, plan, status, start_date, expiry_date, agent_listing_limit, created_at, updated_at
      ) VALUES (?, 'free', 'active', ?, NULL, ?, ?, ?)`,
      developerId,
      now,
      FREE_AGENT_LIMIT,
      now,
      now
    );

    const inserted = await db.get<Record<string, unknown>>(
      'SELECT * FROM developer_subscriptions WHERE developer_id = ?',
      developerId
    );
    if (inserted) {
      return {
        developerId: String(inserted.developer_id),
        plan: inserted.plan === 'premium' ? 'premium' : 'free',
        status: inserted.status === 'expired' ? 'expired' : 'active',
        startDate: String(inserted.start_date),
        expiryDate: inserted.expiry_date ? String(inserted.expiry_date) : null,
        agentListingLimit: Number(inserted.agent_listing_limit ?? FREE_AGENT_LIMIT),
        createdAt: String(inserted.created_at),
        updatedAt: String(inserted.updated_at),
      };
    }

    return {
      developerId,
      plan: 'free',
      status: 'active',
      startDate: now,
      expiryDate: null,
      agentListingLimit: FREE_AGENT_LIMIT,
      createdAt: now,
      updatedAt: now,
    };
  }

  return {
    developerId: String(existing.developer_id),
    plan: existing.plan === 'premium' ? 'premium' : 'free',
    status: existing.status === 'expired' ? 'expired' : 'active',
    startDate: String(existing.start_date),
    expiryDate: existing.expiry_date ? String(existing.expiry_date) : null,
    agentListingLimit: Number(existing.agent_listing_limit ?? FREE_AGENT_LIMIT),
    createdAt: String(existing.created_at),
    updatedAt: String(existing.updated_at),
  };
}

export async function ensureDeveloperSubscription(
  developerId: string
): Promise<DeveloperSubscription> {
  const db = await getDb();
  return ensureSubscriptionWithExecutor(db, developerId);
}

export async function getDeveloperSubscription(
  developerId: string
): Promise<DeveloperSubscription> {
  await runExpirySweep();
  return ensureDeveloperSubscription(developerId);
}

export function isSubscriptionActivePremium(sub: DeveloperSubscription): boolean {
  if (sub.plan !== 'premium' || sub.status !== 'active') return false;
  if (!sub.expiryDate) return false;
  return new Date(sub.expiryDate).getTime() > Date.now();
}

export async function getDeveloperPublishingAllowance(
  developerId: string,
  excludeAgentId?: string
): Promise<PublishingAllowance> {
  const sub = await getDeveloperSubscription(developerId);
  const db = await getDb();

  const publishedRow = excludeAgentId
    ? await db.get<{ c: number }>(
        "SELECT COUNT(*) as c FROM agents WHERE developer_id = ? AND status = 'published' AND id != ?",
        developerId,
        excludeAgentId
      )
    : await db.get<{ c: number }>(
        "SELECT COUNT(*) as c FROM agents WHERE developer_id = ? AND status = 'published'",
        developerId
      );

  const otherRow = await db.get<{ c: number }>(
    "SELECT COUNT(*) as c FROM agents WHERE developer_id = ? AND status != 'published'",
    developerId
  );

  const isPremium = isSubscriptionActivePremium(sub);
  const limit = isPremium ? sub.agentListingLimit : FREE_AGENT_LIMIT;
  const publishedCount = Number(publishedRow?.c ?? 0);
  const remaining = Math.max(0, limit - publishedCount);

  let includedFeaturedAvailable = false;
  if (isPremium) {
    const usedThisCycle = await db.get(
      `SELECT 1 FROM featured_agents
       WHERE developer_id = ? AND is_plan_included = 1
         AND created_at >= ?
         AND status IN ('active', 'expired')`,
      developerId,
      sub.startDate
    );
    includedFeaturedAvailable = !usedThisCycle;
  }

  return {
    plan: isPremium ? 'premium' : 'free',
    status: sub.status,
    isPremium,
    limit,
    publishedCount,
    draftOrPausedCount: Number(otherRow?.c ?? 0),
    remaining,
    canPublishMore: publishedCount < limit,
    exceedsFreeLimit: !isPremium && publishedCount > FREE_AGENT_LIMIT,
    startDate: sub.startDate,
    expiryDate: sub.expiryDate,
    includedFeaturedAvailable,
  };
}

export async function submitUpiPaymentRequest(params: {
  developerId: string;
  paymentType: PaymentType;
  transactionReference: string;
  agentId?: string | null;
}): Promise<
  { ok: true; payment: PaymentRequestRecord } | { ok: false; error: string; status: number }
> {
  const db = await getDb();
  await ensureDeveloperSubscription(params.developerId);
  const settings = await readSettingsFromExecutor(db);

  const txRef = params.transactionReference.trim();
  if (txRef.length < 6 || txRef.length > 64) {
    return {
      ok: false,
      error: 'Please enter a valid UPI transaction reference / UTR (6-64 characters).',
      status: 400,
    };
  }

  let validatedAgentId: string | null = null;
  if (params.paymentType === 'featured_agent' || params.paymentType === 'agent_promotion') {
    if (!params.agentId) {
      return { ok: false, error: 'Please select one of your published agents.', status: 400 };
    }
    const agent = await db.get<{ id: string; developer_id: string; status: string }>(
      'SELECT id, developer_id, status FROM agents WHERE id = ?',
      params.agentId
    );

    if (!agent || agent.developer_id !== params.developerId) {
      return { ok: false, error: 'Selected agent was not found in your account.', status: 404 };
    }
    if (agent.status !== 'published') {
      return {
        ok: false,
        error: 'Only published agents can receive Featured Placement or Promotion.',
        status: 400,
      };
    }

    const placementType: PlacementType =
      params.paymentType === 'featured_agent' ? 'featured' : 'promotion';

    const dup = await db.get(
      `SELECT id FROM featured_agents
       WHERE agent_id = ? AND placement_type = ? AND status = 'pending'`,
      agent.id,
      placementType
    );
    if (dup) {
      return {
        ok: false,
        error: `A pending ${placementType} request already exists for this agent.`,
        status: 409,
      };
    }

    validatedAgentId = agent.id;
  } else {
    const dupSub = await db.get(
      `SELECT id FROM payment_requests
       WHERE developer_id = ? AND payment_type = 'premium_subscription' AND status = 'pending'`,
      params.developerId
    );
    if (dupSub) {
      return {
        ok: false,
        error: 'You already have a pending Premium upgrade payment awaiting admin approval.',
        status: 409,
      };
    }
  }

  const amount =
    params.paymentType === 'premium_subscription'
      ? settings.premiumPrice
      : params.paymentType === 'featured_agent'
        ? settings.featuredPrice
        : settings.promotionPrice;

  const paymentId = `pay_${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  await db.transaction(async (tx) => {
    await tx.run(
      `INSERT INTO payment_requests (
        id, developer_id, agent_id, payment_type, amount, currency,
        transaction_reference, status, created_at, reviewed_at, reviewed_by, rejection_reason
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, NULL, NULL, '')`,
      paymentId,
      params.developerId,
      validatedAgentId,
      params.paymentType,
      amount,
      DEFAULT_CURRENCY,
      txRef,
      now
    );

    if (validatedAgentId) {
      const placementType: PlacementType =
        params.paymentType === 'featured_agent' ? 'featured' : 'promotion';
      await tx.run(
        `INSERT INTO featured_agents (
          id, developer_id, agent_id, placement_type, status,
          start_date, expiry_date, payment_request_id, is_plan_included, created_at
        ) VALUES (?, ?, ?, ?, 'pending', NULL, NULL, ?, 0, ?)`,
        `feat_${crypto.randomUUID()}`,
        params.developerId,
        validatedAgentId,
        placementType,
        paymentId,
        now
      );
    }
  });

  return {
    ok: true,
    payment: {
      id: paymentId,
      developerId: params.developerId,
      agentId: validatedAgentId,
      paymentType: params.paymentType,
      amount,
      currency: DEFAULT_CURRENCY,
      transactionReference: txRef,
      status: 'pending',
      createdAt: now,
      reviewedAt: null,
      reviewedBy: null,
      rejectionReason: '',
    },
  };
}

export async function claimIncludedPremiumFeatured(
  developerId: string,
  agentId: string
): Promise<{ ok: true; placementId: string } | { ok: false; error: string; status: number }> {
  const allowance = await getDeveloperPublishingAllowance(developerId);
  if (!allowance.isPremium) {
    return { ok: false, error: 'Active Premium subscription required.', status: 403 };
  }
  if (!allowance.includedFeaturedAvailable) {
    return {
      ok: false,
      error: 'You have already used your included Featured Placement for this 30-day cycle.',
      status: 409,
    };
  }

  const db = await getDb();
  const agent = await db.get<{ id: string; developer_id: string; status: string }>(
    "SELECT id, developer_id, status FROM agents WHERE id = ? AND status = 'published'",
    agentId
  );

  if (!agent || agent.developer_id !== developerId) {
    return { ok: false, error: 'Published agent not found in your account.', status: 404 };
  }

  const settings = await readSettingsFromExecutor(db);
  const now = new Date();
  const startIso = now.toISOString();
  const expiryIso = new Date(
    now.getTime() + settings.featuredDuration * 24 * 60 * 60 * 1000
  ).toISOString();

  const placementId = `feat_${crypto.randomUUID()}`;
  await db.transaction(async (tx) => {
    await tx.run(
      `INSERT INTO featured_agents (
        id, developer_id, agent_id, placement_type, status,
        start_date, expiry_date, payment_request_id, is_plan_included, created_at
      ) VALUES (?, ?, ?, 'featured', 'active', ?, ?, NULL, 1, ?)`,
      placementId,
      developerId,
      agent.id,
      startIso,
      expiryIso,
      startIso
    );
    await syncAgentPlacementFlagsWithExecutor(tx, agent.id, startIso);
  });

  return { ok: true, placementId };
}

export async function adminReviewPaymentRequest(params: {
  paymentId: string;
  adminId: string;
  action: 'approve' | 'reject';
  rejectionReason?: string;
}): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
  const db = await getDb();
  const settings = await readSettingsFromExecutor(db);

  return db.transaction(async (tx) => {
    const reqRow = await tx.get<Record<string, unknown>>(
      'SELECT * FROM payment_requests WHERE id = ?',
      params.paymentId
    );

    if (!reqRow) {
      return { ok: false, error: 'Payment request not found.', status: 404 };
    }
    if (reqRow.status !== 'pending') {
      return {
        ok: false,
        error: `Payment request has already been ${String(reqRow.status)}.`,
        status: 409,
      };
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const developerId = String(reqRow.developer_id);
    const paymentType = String(reqRow.payment_type) as PaymentType;

    if (params.action === 'reject') {
      const reason = (params.rejectionReason ?? '').trim() || 'Payment could not be verified.';
      await tx.run(
        `UPDATE payment_requests
         SET status = 'rejected', reviewed_at = ?, reviewed_by = ?, rejection_reason = ?
         WHERE id = ?`,
        nowIso,
        params.adminId,
        reason,
        params.paymentId
      );
      await tx.run(
        `UPDATE featured_agents SET status = 'rejected' WHERE payment_request_id = ?`,
        params.paymentId
      );
      return { ok: true };
    }

    await tx.run(
      `UPDATE payment_requests
       SET status = 'approved', reviewed_at = ?, reviewed_by = ?, rejection_reason = ''
       WHERE id = ?`,
      nowIso,
      params.adminId,
      params.paymentId
    );

    if (paymentType === 'premium_subscription') {
      const currentSub = await ensureSubscriptionWithExecutor(tx, developerId);
      const baseTime =
        isSubscriptionActivePremium(currentSub) && currentSub.expiryDate
          ? new Date(currentSub.expiryDate).getTime()
          : now.getTime();
      const startIso = isSubscriptionActivePremium(currentSub) ? currentSub.startDate : nowIso;
      const newExpiryIso = new Date(
        baseTime + settings.subscriptionDuration * 24 * 60 * 60 * 1000
      ).toISOString();

      await tx.run(
        `UPDATE developer_subscriptions
         SET plan = 'premium',
             status = 'active',
             start_date = ?,
             expiry_date = ?,
             agent_listing_limit = ?,
             updated_at = ?
         WHERE developer_id = ?`,
        startIso,
        newExpiryIso,
        PREMIUM_AGENT_LIMIT,
        nowIso,
        developerId
      );
    } else {
      const expiryIso = new Date(
        now.getTime() + settings.featuredDuration * 24 * 60 * 60 * 1000
      ).toISOString();

      await tx.run(
        `UPDATE featured_agents
         SET status = 'active', start_date = ?, expiry_date = ?
         WHERE payment_request_id = ?`,
        nowIso,
        expiryIso,
        params.paymentId
      );

      if (reqRow.agent_id) {
        await syncAgentPlacementFlagsWithExecutor(tx, String(reqRow.agent_id), nowIso);
      }
    }

    return { ok: true };
  });
}

export async function adminUpdateSubscription(params: {
  developerId: string;
  action: 'activate_premium' | 'downgrade_free' | 'extend_days';
  days?: number;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const db = await getDb();
  const userExists = await db.get('SELECT id FROM users WHERE id = ?', params.developerId);
  if (!userExists) {
    return { ok: false, error: 'Developer account not found.' };
  }

  const sub = await ensureDeveloperSubscription(params.developerId);
  const settings = await readSettingsFromExecutor(db);
  const now = new Date();
  const nowIso = now.toISOString();

  if (params.action === 'downgrade_free') {
    await db.run(
      `UPDATE developer_subscriptions
       SET plan = 'free', status = 'active', expiry_date = NULL, agent_listing_limit = ?, updated_at = ?
       WHERE developer_id = ?`,
      FREE_AGENT_LIMIT,
      nowIso,
      params.developerId
    );
    return { ok: true };
  }

  const daysToAdd = Math.max(1, Math.min(365, params.days ?? settings.subscriptionDuration));
  const baseMs =
    params.action === 'extend_days' && sub.expiryDate && new Date(sub.expiryDate) > now
      ? new Date(sub.expiryDate).getTime()
      : now.getTime();
  const expiryIso = new Date(baseMs + daysToAdd * 24 * 60 * 60 * 1000).toISOString();
  const startIso =
    params.action === 'extend_days' && isSubscriptionActivePremium(sub) ? sub.startDate : nowIso;

  await db.run(
    `UPDATE developer_subscriptions
     SET plan = 'premium', status = 'active', start_date = ?, expiry_date = ?, agent_listing_limit = ?, updated_at = ?
     WHERE developer_id = ?`,
    startIso,
    expiryIso,
    PREMIUM_AGENT_LIMIT,
    nowIso,
    params.developerId
  );

  return { ok: true };
}

export async function adminUpdateFeaturedPlacement(params: {
  placementId: string;
  action: 'approve' | 'reject' | 'remove' | 'extend_days';
  days?: number;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const db = await getDb();
  const settings = await readSettingsFromExecutor(db);

  return db.transaction(async (tx) => {
    const row = await tx.get<Record<string, unknown>>(
      'SELECT * FROM featured_agents WHERE id = ?',
      params.placementId
    );

    if (!row) {
      return { ok: false, error: 'Featured placement request not found.' };
    }

    const now = new Date();
    const nowIso = now.toISOString();

    if (params.action === 'approve' || params.action === 'extend_days') {
      const daysToAdd = Math.max(1, Math.min(90, params.days ?? settings.featuredDuration));
      const currentExpiry = row.expiry_date ? new Date(String(row.expiry_date)) : null;
      const baseMs =
        currentExpiry && currentExpiry > now ? currentExpiry.getTime() : now.getTime();
      const expiryIso = new Date(baseMs + daysToAdd * 24 * 60 * 60 * 1000).toISOString();
      const startIso = row.start_date ? String(row.start_date) : nowIso;

      await tx.run(
        `UPDATE featured_agents SET status = 'active', start_date = ?, expiry_date = ? WHERE id = ?`,
        startIso,
        expiryIso,
        params.placementId
      );
    } else {
      const nextStatus = params.action === 'reject' ? 'rejected' : 'removed';
      await tx.run(
        'UPDATE featured_agents SET status = ? WHERE id = ?',
        nextStatus,
        params.placementId
      );
    }

    await syncAgentPlacementFlagsWithExecutor(tx, String(row.agent_id), nowIso);
    return { ok: true };
  });
}

export async function listDeveloperPayments(
  developerId: string
): Promise<PaymentRequestRecord[]> {
  const db = await getDb();
  const rows = await db.all<Record<string, unknown>>(
    `SELECT pr.*, a.name AS agent_name
     FROM payment_requests pr
     LEFT JOIN agents a ON a.id = pr.agent_id
     WHERE pr.developer_id = ?
     ORDER BY pr.created_at DESC`,
    developerId
  );

  return rows.map((r) => ({
    id: String(r.id),
    developerId: String(r.developer_id),
    agentId: r.agent_id ? String(r.agent_id) : null,
    agentName: r.agent_name ? String(r.agent_name) : null,
    paymentType: String(r.payment_type) as PaymentType,
    amount: Number(r.amount),
    currency: String(r.currency),
    transactionReference: String(r.transaction_reference),
    status: String(r.status) as PaymentStatus,
    createdAt: String(r.created_at),
    reviewedAt: r.reviewed_at ? String(r.reviewed_at) : null,
    reviewedBy: r.reviewed_by ? String(r.reviewed_by) : null,
    rejectionReason: String(r.rejection_reason || ''),
  }));
}

export async function listDeveloperFeaturedPlacements(
  developerId: string
): Promise<FeaturedAgentRecord[]> {
  await runExpirySweep();
  const db = await getDb();
  const rows = await db.all<Record<string, unknown>>(
    `SELECT fa.*, a.name AS agent_name, a.slug AS agent_slug
     FROM featured_agents fa
     JOIN agents a ON a.id = fa.agent_id
     WHERE fa.developer_id = ?
     ORDER BY fa.created_at DESC`,
    developerId
  );

  return rows.map((r) => ({
    id: String(r.id),
    developerId: String(r.developer_id),
    agentId: String(r.agent_id),
    agentName: String(r.agent_name),
    agentSlug: String(r.agent_slug),
    placementType: (r.placement_type === 'promotion' ? 'promotion' : 'featured') as PlacementType,
    status: String(r.status) as FeaturedStatus,
    startDate: r.start_date ? String(r.start_date) : null,
    expiryDate: r.expiry_date ? String(r.expiry_date) : null,
    paymentRequestId: r.payment_request_id ? String(r.payment_request_id) : null,
    isPlanIncluded: Number(r.is_plan_included) === 1,
    createdAt: String(r.created_at),
  }));
}

export async function getDeveloperAnalytics(developerId: string, isPremium: boolean) {
  const db = await getDb();
  const statsRow = await db.get<{
    total_agents: number;
    published_agents: number | null;
    total_views: number;
  }>(
    `SELECT
      COUNT(a.id) AS total_agents,
      SUM(CASE WHEN a.status = 'published' THEN 1 ELSE 0 END) AS published_agents,
      COALESCE(SUM(a.views_count), 0) AS total_views
     FROM agents a
     WHERE a.developer_id = ?`,
    developerId
  );

  const inqRow = await db.get<{ c: number }>(
    'SELECT COUNT(*) as c FROM inquiries WHERE developer_id = ?',
    developerId
  );

  const propRow = await db.get<{ c: number }>(
    'SELECT COUNT(*) as c FROM proposals WHERE developer_id = ?',
    developerId
  );

  const basic = {
    totalAgents: Number(statsRow?.total_agents ?? 0),
    publishedAgents: Number(statsRow?.published_agents ?? 0),
    totalInquiries: Number(inqRow?.c ?? 0),
    totalProposals: Number(propRow?.c ?? 0),
  };

  if (!isPremium) {
    return {
      ...basic,
      advancedUnlocked: false as const,
    };
  }

  const perAgent = await db.all<Record<string, unknown>>(
    `SELECT a.id, a.name, a.slug, a.views_count, a.featured, a.promoted,
            COUNT(DISTINCT i.id) AS inquiry_count,
            COUNT(DISTINCT r.id) AS review_count
     FROM agents a
     LEFT JOIN inquiries i ON i.agent_id = a.id
     LEFT JOIN reviews r ON r.agent_id = a.id
     WHERE a.developer_id = ?
     GROUP BY a.id
     ORDER BY a.views_count DESC, inquiry_count DESC`,
    developerId
  );

  const totalViews = Number(statsRow?.total_views ?? 0);
  const conversionPct =
    totalViews > 0 ? Math.round((basic.totalInquiries / totalViews) * 1000) / 10 : 0;

  return {
    ...basic,
    advancedUnlocked: true as const,
    totalViews,
    conversionRatePct: conversionPct,
    perAgent: perAgent.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      slug: String(r.slug),
      viewsCount: Number(r.views_count ?? 0),
      inquiryCount: Number(r.inquiry_count ?? 0),
      reviewCount: Number(r.review_count ?? 0),
      featured: Number(r.featured) === 1,
      promoted: Number(r.promoted) === 1,
    })),
  };
}

export async function getAdminDashboardData() {
  await runExpirySweep();
  const db = await getDb();
  const settings = await readSettingsFromExecutor(db);

  const devRows = await db.all<Record<string, unknown>>(
    `SELECT u.id, u.name, u.email, u.created_at,
            ds.plan, ds.status AS sub_status, ds.start_date, ds.expiry_date, ds.agent_listing_limit,
            SUM(CASE WHEN a.status = 'published' THEN 1 ELSE 0 END) AS published_agents,
            COUNT(a.id) AS total_agents
     FROM users u
     LEFT JOIN developer_subscriptions ds ON ds.developer_id = u.id
     LEFT JOIN agents a ON a.developer_id = u.id
     WHERE u.roles_json LIKE '%developer%'
     GROUP BY u.id
     ORDER BY u.created_at DESC`
  );

  const developers = devRows.map((r) => {
    const plan: PlanTier = r.plan === 'premium' ? 'premium' : 'free';
    const subStatus: SubscriptionStatus = r.sub_status === 'expired' ? 'expired' : 'active';
    const isPremium =
      plan === 'premium' &&
      subStatus === 'active' &&
      Boolean(r.expiry_date) &&
      new Date(String(r.expiry_date)).getTime() > Date.now();

    return {
      developerId: String(r.id),
      name: String(r.name),
      email: String(r.email),
      plan,
      status: subStatus,
      isPremium,
      startDate: r.start_date ? String(r.start_date) : String(r.created_at),
      expiryDate: r.expiry_date ? String(r.expiry_date) : null,
      agentListingLimit: Number(r.agent_listing_limit ?? FREE_AGENT_LIMIT),
      publishedAgents: Number(r.published_agents ?? 0),
      totalAgents: Number(r.total_agents ?? 0),
    };
  });

  const paymentRows = await db.all<Record<string, unknown>>(
    `SELECT pr.*, u.name AS developer_name, u.email AS developer_email, a.name AS agent_name
     FROM payment_requests pr
     JOIN users u ON u.id = pr.developer_id
     LEFT JOIN agents a ON a.id = pr.agent_id
     ORDER BY CASE WHEN pr.status = 'pending' THEN 0 ELSE 1 END, pr.created_at DESC`
  );

  const payments: PaymentRequestRecord[] = paymentRows.map((r) => ({
    id: String(r.id),
    developerId: String(r.developer_id),
    developerName: String(r.developer_name),
    developerEmail: String(r.developer_email),
    agentId: r.agent_id ? String(r.agent_id) : null,
    agentName: r.agent_name ? String(r.agent_name) : null,
    paymentType: String(r.payment_type) as PaymentType,
    amount: Number(r.amount),
    currency: String(r.currency),
    transactionReference: String(r.transaction_reference),
    status: String(r.status) as PaymentStatus,
    createdAt: String(r.created_at),
    reviewedAt: r.reviewed_at ? String(r.reviewed_at) : null,
    reviewedBy: r.reviewed_by ? String(r.reviewed_by) : null,
    rejectionReason: String(r.rejection_reason || ''),
  }));

  const featuredRows = await db.all<Record<string, unknown>>(
    `SELECT fa.*, u.name AS developer_name, a.name AS agent_name, a.slug AS agent_slug
     FROM featured_agents fa
     JOIN users u ON u.id = fa.developer_id
     JOIN agents a ON a.id = fa.agent_id
     ORDER BY CASE WHEN fa.status = 'pending' THEN 0 ELSE 1 END, fa.created_at DESC`
  );

  const featuredPlacements: FeaturedAgentRecord[] = featuredRows.map((r) => ({
    id: String(r.id),
    developerId: String(r.developer_id),
    developerName: String(r.developer_name),
    agentId: String(r.agent_id),
    agentName: String(r.agent_name),
    agentSlug: String(r.agent_slug),
    placementType: (r.placement_type === 'promotion' ? 'promotion' : 'featured') as PlacementType,
    status: String(r.status) as FeaturedStatus,
    startDate: r.start_date ? String(r.start_date) : null,
    expiryDate: r.expiry_date ? String(r.expiry_date) : null,
    paymentRequestId: r.payment_request_id ? String(r.payment_request_id) : null,
    isPlanIncluded: Number(r.is_plan_included) === 1,
    createdAt: String(r.created_at),
  }));

  const approvedPayments = payments.filter((p) => p.status === 'approved');
  const totalRecordedRevenue = approvedPayments.reduce((sum, p) => sum + p.amount, 0);

  return {
    metrics: {
      totalDevelopers: developers.length,
      totalPremiumDevelopers: developers.filter((d) => d.isPremium).length,
      activeSubscriptions: developers.filter((d) => d.status === 'active').length,
      pendingPayments: payments.filter((p) => p.status === 'pending').length,
      approvedPayments: approvedPayments.length,
      totalRecordedRevenue,
      featuredRequests: featuredPlacements.filter((f) => f.placementType === 'featured').length,
      promotionRequests: featuredPlacements.filter((f) => f.placementType === 'promotion').length,
    },
    developers,
    payments,
    featuredPlacements,
    settings,
  };
}

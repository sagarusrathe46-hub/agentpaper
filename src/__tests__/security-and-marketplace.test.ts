import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Mock next/headers cookies() so route handlers can be tested directly in Vitest
let mockCookieStore: Record<string, string> = {};

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) =>
      mockCookieStore[name] ? { name, value: mockCookieStore[name] } : undefined,
  }),
}));

import { checkDbConnection, getDb, resetDbForTests } from '@/lib/db';
import { SCHEMA_DDL } from '@/lib/schema.mjs';
import { createSqliteBackup } from '../../scripts/backup-sqlite.mjs';
import { migrateSqliteToTarget } from '../../scripts/migrate-sqlite-to-turso.mjs';
import { resetSeedFlagForTests } from '@/lib/seed';
import { getPublicContactChannels, sanitizeExternalUrl } from '@/lib/privacy';
import { getAgentDetail, listPublishedAgents } from '@/lib/marketplace';
import {
  consumePasswordResetToken,
  createPasswordResetToken,
  createSessionForUser,
  hashToken,
  SESSION_COOKIE_NAME,
} from '@/lib/auth';

import { POST as registerPost } from '@/app/api/auth/register/route';
import { POST as switchRolePost } from '@/app/api/auth/switch-role/route';
import { GET as agentsGet, POST as agentsPost } from '@/app/api/agents/route';
import {
  PATCH as agentPatch,
  DELETE as agentDelete,
} from '@/app/api/agents/[id]/route';
import { POST as reviewPost } from '@/app/api/agents/[id]/reviews/route';
import { POST as tasksPost } from '@/app/api/tasks/route';
import { POST as proposalsPost } from '@/app/api/proposals/route';
import { GET as dashboardGet } from '@/app/api/dashboard/route';
import { POST as paymentsPost } from '@/app/api/payments/route';
import { GET as subscriptionGet, POST as subscriptionPost } from '@/app/api/subscription/route';
import { GET as adminOverviewGet } from '@/app/api/admin/overview/route';
import { PATCH as adminPaymentPatch } from '@/app/api/admin/payments/[id]/route';
import { PATCH as adminSettingsPatch } from '@/app/api/admin/settings/route';
import { formatAgentPrice, formatINR } from '@/lib/currency';
import {
  getDeveloperAnalytics,
  getDeveloperPublishingAllowance,
  listDeveloperPayments,
  runExpirySweep,
} from '@/lib/monetization';

function jsonReq(url: string, method: string, body?: unknown) {
  return new Request(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

function setSessionCookieFromResponse(res: Response) {
  const setCookie = res.headers.get('set-cookie');
  if (!setCookie) return;
  const match = setCookie.match(new RegExp(`${SESSION_COOKIE_NAME}=([^;]+)`));
  if (match && match[1]) {
    mockCookieStore[SESSION_COOKIE_NAME] = match[1];
  }
}

describe('AgentPaper libSQL/Turso database, security & monetization workflows', () => {
  beforeEach(async () => {
    process.env.AGENTPAPER_DB_PATH = ':memory:';
    delete process.env.TURSO_DATABASE_URL;
    delete process.env.TURSO_AUTH_TOKEN;
    delete process.env.VERCEL;
    mockCookieStore = {};
    await resetDbForTests();
    resetSeedFlagForTests();
  });

  afterEach(async () => {
    delete process.env.VERCEL;
    delete process.env.TURSO_DATABASE_URL;
    delete process.env.TURSO_AUTH_TOKEN;
    await resetDbForTests();
    resetSeedFlagForTests();
  });

  it('verifies libSQL database connectivity and blocks ephemeral /tmp fallback in Vercel production', async () => {
    const conn = await checkDbConnection();
    expect(conn).toEqual({ ok: true });

    const db = await getDb();
    const migrations = await db.all<{ version: number; name: string }>(
      'SELECT version, name FROM schema_migrations'
    );
    expect(migrations.length).toBeGreaterThanOrEqual(1);
    expect(migrations[0]?.version).toBe(1);

    // Simulate Vercel runtime without TURSO_DATABASE_URL: must refuse ephemeral /tmp storage
    await resetDbForTests();
    process.env.VERCEL = '1';
    const prodCheck = await checkDbConnection();
    expect(prodCheck.ok).toBe(false);
    if (!prodCheck.ok) {
      expect(prodCheck.error).toContain('TURSO_DATABASE_URL is required in production');
    }
  });

  it('sanitizes unsafe URLs and never leaks private contact channels without consent', async () => {
    expect(sanitizeExternalUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>')).toBe('');
    expect(sanitizeExternalUrl('https://agentpaper.example/demo')).toBe(
      'https://agentpaper.example/demo'
    );

    const contacts = getPublicContactChannels(
      JSON.stringify({
        email: 'public@dev.example',
        whatsapp: '+1-555-SECRET',
        telegram: '@private_tg',
        publicVisibility: {
          email: true,
          whatsapp: false,
          telegram: false,
        },
      })
    );

    expect(contacts).toHaveLength(1);
    expect(contacts[0]?.key).toBe('email');
    expect(JSON.stringify(contacts)).not.toContain('SECRET');
    expect(JSON.stringify(contacts)).not.toContain('private_tg');

    // Verify seeded demo developer Maya Lin hides private WhatsApp
    const detail = await getAgentDetail('papertrail-research-scout');
    expect(detail).not.toBeNull();
    expect(detail?.developer.publicContacts.some((c) => c.key === 'whatsapp')).toBe(false);
    expect(detail?.agent.reviewCount).toBe(0);
    expect(detail?.agent.averageRating).toBeNull();
  });

  it('blocks SQL injection payloads in agent search', async () => {
    const payloads = [
      "'; DROP TABLE agents; --",
      "' OR '1'='1",
      "' UNION SELECT password_hash FROM users --",
    ];

    for (const payload of payloads) {
      const res = await agentsGet(
        new Request(`http://localhost/api/agents?q=${encodeURIComponent(payload)}`)
      );
      expect(res.status).toBe(200);
      const data = (await res.json()) as { agents: unknown[] };
      expect(data.agents).toEqual([]);
    }

    // Confirm seeded agents table is intact
    const published = await listPublishedAgents();
    expect(published.length).toBeGreaterThanOrEqual(8);
  });

  it('enforces auth, role checks, ownership, and direct proposal/review flows', async () => {
    // 1. Unauthenticated access blocked
    expect((await agentsPost(jsonReq('http://localhost/api/agents', 'POST', {}))).status).toBe(401);
    expect((await tasksPost(jsonReq('http://localhost/api/tasks', 'POST', {}))).status).toBe(401);
    expect((await dashboardGet()).status).toBe(401);

    // 2. Register as Client
    const regClient = await registerPost(
      jsonReq('http://localhost/api/auth/register', 'POST', {
        name: 'Client Sam',
        email: 'sam@client.example',
        password: 'StrongPassword123!',
        initialRole: 'client',
      })
    );
    expect(regClient.status).toBe(201);
    setSessionCookieFromResponse(regClient);

    // Client cannot list an agent without developer capability (403)
    const forbiddenAgent = await agentsPost(
      jsonReq('http://localhost/api/agents', 'POST', {
        name: 'Unauthorized Bot',
        shortDescription: 'Should fail role check on server.',
        overview: 'This must be rejected with 403 because user only has client role.',
        category: 'AI Automation',
        pricingModel: 'fixed',
        startingPrice: 100,
      })
    );
    expect(forbiddenAgent.status).toBe(403);

    // Client posts a task
    const createTask = await tasksPost(
      jsonReq('http://localhost/api/tasks', 'POST', {
        title: 'Automate weekly changelog digest',
        description: 'Summarize merged GitHub PRs into a readable Notion page.',
        category: 'AI Automation',
        expectedDeliverables: 'Working script and Notion integration setup',
        budgetRange: '₹5,000',
        contactPreference: 'Platform Inquiry',
      })
    );
    expect(createTask.status).toBe(201);
    const taskJson = (await createTask.json()) as { task: { id: string } };
    const taskId = taskJson.task.id;

    // Same user switches to developer role without creating a second account
    const switchRes = await switchRolePost(
      jsonReq('http://localhost/api/auth/switch-role', 'POST', { role: 'developer' })
    );
    expect(switchRes.status).toBe(200);

    // Now listing an agent succeeds with full details!
    const createAgent = await agentsPost(
      jsonReq('http://localhost/api/agents', 'POST', {
        name: 'DigestBot Pro',
        shortDescription: 'Turns PRs into clean release notes automatically.',
        overview: 'Reads merged PR titles and descriptions and posts formatted changelogs.',
        problemsSolved: 'Saves 4 hours per release cycle.',
        useCases: ['Weekly changelog', 'Release summary'],
        capabilities: ['PR Parsing', 'Markdown Export'],
        tasksCompleted: ['Compiled 50 release digests'],
        tools: ['GitHub API', 'TypeScript'],
        category: 'AI Automation',
        pricingModel: 'fixed',
        startingPrice: 2500,
        deliveryEstimate: '2-4 days',
        demoUrl: 'https://digestbot.example/demo',
        status: 'published',
      })
    );
    expect(createAgent.status).toBe(201);
    const createdAgent = (await createAgent.json()) as { agent: { id: string } };

    // Pause and re-publish as owner: must NOT wipe capabilities, tools, pricing, or portfolio links!
    const pauseOwn = await agentPatch(
      jsonReq(`http://localhost/api/agents/${createdAgent.agent.id}`, 'PATCH', {
        status: 'paused',
      }),
      { params: Promise.resolve({ id: createdAgent.agent.id }) }
    );
    expect(pauseOwn.status).toBe(200);

    const republishOwn = await agentPatch(
      jsonReq(`http://localhost/api/agents/${createdAgent.agent.id}`, 'PATCH', {
        status: 'published',
      }),
      { params: Promise.resolve({ id: createdAgent.agent.id }) }
    );
    expect(republishOwn.status).toBe(200);
    const afterToggle = await getAgentDetail(createdAgent.agent.id);
    expect(afterToggle?.agent.capabilities).toEqual(['PR Parsing', 'Markdown Export']);
    expect(afterToggle?.agent.tools).toEqual(['GitHub API', 'TypeScript']);
    expect(afterToggle?.agent.startingPrice).toBe(2500);
    expect(afterToggle?.agent.deliveryEstimate).toBe('2-4 days');
    expect(afterToggle?.agent.demoUrl).toBe('https://digestbot.example/demo');

    // Register a second developer to test cross-user ownership & proposals
    mockCookieStore = {};
    const regDev2 = await registerPost(
      jsonReq('http://localhost/api/auth/register', 'POST', {
        name: 'Dev Jordan',
        email: 'jordan@dev.example',
        password: 'AnotherPassword123!',
        initialRole: 'developer',
      })
    );
    expect(regDev2.status).toBe(201);
    setSessionCookieFromResponse(regDev2);

    // Dev2 cannot edit or delete Sam's agent (403)
    const patchOthers = await agentPatch(
      jsonReq(`http://localhost/api/agents/${createdAgent.agent.id}`, 'PATCH', {
        name: 'Hijacked',
      }),
      { params: Promise.resolve({ id: createdAgent.agent.id }) }
    );
    expect(patchOthers.status).toBe(403);

    const deleteOthers = await agentDelete(
      jsonReq(`http://localhost/api/agents/${createdAgent.agent.id}`, 'DELETE'),
      { params: Promise.resolve({ id: createdAgent.agent.id }) }
    );
    expect(deleteOthers.status).toBe(403);

    // Dev2 can submit a proposal on Sam's task and review Sam's agent
    const propRes = await proposalsPost(
      jsonReq('http://localhost/api/proposals', 'POST', {
        taskId,
        proposedSolution: 'I can wire up a GitHub webhook to Notion in 3 days.',
        estimatedDelivery: '3 days',
        proposedPrice: '₹6,500 fixed',
        contactDetails: '@jordan_dev on Telegram',
      })
    );
    expect(propRes.status).toBe(201);

    const revRes = await reviewPost(
      jsonReq(`http://localhost/api/agents/${createdAgent.agent.id}/reviews`, 'POST', {
        rating: 5,
        comment: 'Clear communication and clean workflow.',
      }),
      { params: Promise.resolve({ id: createdAgent.agent.id }) }
    );
    expect(revRes.status).toBe(201);

    const updatedDetail = await getAgentDetail(createdAgent.agent.id);
    expect(updatedDetail?.agent.reviewCount).toBe(1);
    expect(updatedDetail?.agent.averageRating).toBe(5);
  });

  it('hashes session and password reset tokens and revokes sessions on reset', async () => {
    const db = await getDb();
    const userId = `usr_${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    await db.run(
      `INSERT INTO users (id, email, password_hash, name, created_at, updated_at)
       VALUES (?, 'reset@example.com', 'oldhash', 'Reset User', ?, ?)`,
      userId,
      now,
      now
    );

    const session = await createSessionForUser(userId);
    const dbSession = await db.get<{ id: string }>(
      'SELECT id FROM sessions WHERE user_id = ?',
      userId
    );
    expect(dbSession?.id).toBe(hashToken(session.rawToken));
    expect(dbSession?.id).not.toBe(session.rawToken);

    const reset = await createPasswordResetToken(userId);
    const consumed = await consumePasswordResetToken(reset.rawToken, 'BrandNewPass99!');
    expect(consumed).toBe(true);

    // Reuse of same reset token must fail
    const reused = await consumePasswordResetToken(reset.rawToken, 'BrandNewPass99!');
    expect(reused).toBe(false);

    // Active sessions were invalidated
    const remainingSessions = await db.get<{ c: number }>(
      'SELECT COUNT(*) as c FROM sessions WHERE user_id = ?',
      userId
    );
    expect(Number(remainingSessions?.c ?? 0)).toBe(0);
  });

  it('formats INR using en-IN locale and enforces subscriptions, UPI approvals, featured listings, admin checks & expiry', async () => {
    expect(formatINR(199)).toBe('₹199');
    expect(formatINR(1999)).toBe('₹1,999');
    expect(formatINR(10000)).toBe('₹10,000');
    expect(formatAgentPrice('fixed', 4999)).toBe('From ₹4,999');
    expect(formatAgentPrice('hourly', 1499)).toBe('From ₹1,499/hr');
    expect(formatAgentPrice('custom', null)).toBe('Custom quote');

    process.env.ADMIN_EMAILS = 'admin@agentpaper.in';

    // 1. Register new developer -> automatic Free plan (limit 3)
    const regDev = await registerPost(
      jsonReq('http://localhost/api/auth/register', 'POST', {
        name: 'Aarav Dev',
        email: 'aarav@dev.in',
        password: 'StrongPassword123!',
        initialRole: 'developer',
      })
    );
    expect(regDev.status).toBe(201);
    const devBody = (await regDev.json()) as { user: { id: string; isAdmin: boolean } };
    expect(devBody.user.isAdmin).toBe(false);
    setSessionCookieFromResponse(regDev);

    const subRes = await subscriptionGet();
    expect(subRes.status).toBe(200);
    const subJson = (await subRes.json()) as {
      subscription: { plan: string; limit: number; remaining: number };
    };
    expect(subJson.subscription.plan).toBe('free');
    expect(subJson.subscription.limit).toBe(3);

    // 2. Publish 3 agents on Free plan, 4th published fails with 403, draft succeeds
    const createdIds: string[] = [];
    for (let i = 1; i <= 3; i++) {
      const r = await agentsPost(
        jsonReq('http://localhost/api/agents', 'POST', {
          name: `India Agent ${i}`,
          shortDescription: `Automated research helper number ${i} for Indian founders.`,
          overview: `Full overview for automated research helper number ${i} in INR marketplace.`,
          category: 'Research',
          pricingModel: 'fixed',
          startingPrice: 1999 * i,
          status: 'published',
        })
      );
      expect(r.status).toBe(201);
      const j = (await r.json()) as { agent: { id: string } };
      createdIds.push(j.agent.id);
    }

    const fourthBlocked = await agentsPost(
      jsonReq('http://localhost/api/agents', 'POST', {
        name: 'India Agent 4',
        shortDescription: 'Should be blocked by Free 3-agent limit.',
        overview: 'Should be blocked by Free 3-agent limit on server.',
        category: 'Research',
        pricingModel: 'fixed',
        startingPrice: 2999,
        status: 'published',
      })
    );
    expect(fourthBlocked.status).toBe(403);

    const fourthDraft = await agentsPost(
      jsonReq('http://localhost/api/agents', 'POST', {
        name: 'India Agent 4 Draft',
        shortDescription: 'Drafts should always be allowed.',
        overview: 'Drafts do not count toward active publishing limit.',
        category: 'Research',
        pricingModel: 'fixed',
        startingPrice: 2999,
        status: 'draft',
      })
    );
    expect(fourthDraft.status).toBe(201);
    const draftId = ((await fourthDraft.json()) as { agent: { id: string } }).agent.id;

    // 3. Submit UPI payment for Premium (₹199) -> must remain PENDING and NOT activate Premium
    const payRes = await paymentsPost(
      jsonReq('http://localhost/api/payments', 'POST', {
        paymentType: 'premium_subscription',
        transactionReference: 'UTR432198765432',
      })
    );
    expect(payRes.status).toBe(201);
    const payJson = (await payRes.json()) as {
      payment: { id: string; amount: number; currency: string; status: string };
    };
    expect(payJson.payment.amount).toBe(199);
    expect(payJson.payment.currency).toBe('INR');
    expect(payJson.payment.status).toBe('pending');
    expect((await getDeveloperPublishingAllowance(devBody.user.id)).isPremium).toBe(false);

    // 4. Submit Featured Agent payment request (₹49) -> must remain PENDING
    const featPayRes = await paymentsPost(
      jsonReq('http://localhost/api/payments', 'POST', {
        paymentType: 'featured_agent',
        agentId: createdIds[0],
        transactionReference: 'UTR999988887777',
      })
    );
    expect(featPayRes.status).toBe(201);
    const featPayId = ((await featPayRes.json()) as { payment: { id: string } }).payment.id;

    // 5. Non-admin developer cannot access admin routes or self-approve
    expect((await adminOverviewGet()).status).toBe(403);
    expect(
      (
        await adminPaymentPatch(
          jsonReq(`http://localhost/api/admin/payments/${payJson.payment.id}`, 'PATCH', {
            action: 'approve',
          }),
          { params: Promise.resolve({ id: payJson.payment.id }) }
        )
      ).status
    ).toBe(403);
    expect(
      (
        await adminSettingsPatch(
          jsonReq('http://localhost/api/admin/settings', 'PATCH', {
            upiId: 'hacker@upi',
            qrImageUrl: '',
            paymentInstructions: 'Send money to me',
            premiumPrice: 1,
            featuredPrice: 1,
            promotionPrice: 1,
            subscriptionDuration: 30,
            featuredDuration: 7,
          })
        )
      ).status
    ).toBe(403);

    // 6. Register Admin user (via ADMIN_EMAILS) and approve Premium & Featured payments
    mockCookieStore = {};
    const regAdmin = await registerPost(
      jsonReq('http://localhost/api/auth/register', 'POST', {
        name: 'Marketplace Admin',
        email: 'admin@agentpaper.in',
        password: 'AdminPassword123!',
        initialRole: 'client',
      })
    );
    expect(regAdmin.status).toBe(201);
    setSessionCookieFromResponse(regAdmin);

    expect((await adminOverviewGet()).status).toBe(200);
    const approveSub = await adminPaymentPatch(
      jsonReq(`http://localhost/api/admin/payments/${payJson.payment.id}`, 'PATCH', {
        action: 'approve',
      }),
      { params: Promise.resolve({ id: payJson.payment.id }) }
    );
    expect(approveSub.status).toBe(200);

    const approveFeat = await adminPaymentPatch(
      jsonReq(`http://localhost/api/admin/payments/${featPayId}`, 'PATCH', {
        action: 'approve',
      }),
      { params: Promise.resolve({ id: featPayId }) }
    );
    expect(approveFeat.status).toBe(200);

    // Switch back to developer session
    mockCookieStore = {};
    const devSession = await createSessionForUser(devBody.user.id);
    mockCookieStore[SESSION_COOKIE_NAME] = devSession.rawToken;

    const upgradedAllowance = await getDeveloperPublishingAllowance(devBody.user.id);
    expect(upgradedAllowance.isPremium).toBe(true);
    expect(upgradedAllowance.limit).toBe(30);
    expect((await getDeveloperAnalytics(devBody.user.id, true)).advancedUnlocked).toBe(true);
    expect((await getAgentDetail(createdIds[0]!))?.agent.featured).toBe(true);

    // Developer can also claim their 1 included Premium featured placement on agent #2 without paying ₹49
    const claimRes = await subscriptionPost(
      jsonReq('http://localhost/api/subscription', 'POST', {
        action: 'claim_included_featured',
        agentId: createdIds[1],
      })
    );
    expect(claimRes.status).toBe(201);

    // Now developer can publish the 4th agent (4 active agents total on Premium)
    const publish4th = await agentPatch(
      jsonReq(`http://localhost/api/agents/${draftId}`, 'PATCH', { status: 'published' }),
      { params: Promise.resolve({ id: draftId }) }
    );
    expect(publish4th.status).toBe(200);

    // 7. Simulate expiry of subscription + featured placement -> automatic downgrade & expiry sweep
    const db = await getDb();
    const pastIso = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    await db.run(
      'UPDATE developer_subscriptions SET expiry_date = ? WHERE developer_id = ?',
      pastIso,
      devBody.user.id
    );
    await db.run(
      'UPDATE featured_agents SET expiry_date = ? WHERE developer_id = ?',
      pastIso,
      devBody.user.id
    );

    const sweep1 = await runExpirySweep();
    expect(sweep1.downgradedSubscriptions).toBe(1);
    expect(sweep1.expiredPlacements).toBe(2);

    // Idempotent second run changes nothing
    const sweep2 = await runExpirySweep();
    expect(sweep2.downgradedSubscriptions).toBe(0);
    expect(sweep2.expiredPlacements).toBe(0);

    // Verify downgraded state: existing 4 published agents preserved, 5th blocked, Featured removed, history kept
    const postExpiryAllowance = await getDeveloperPublishingAllowance(devBody.user.id);
    expect(postExpiryAllowance.isPremium).toBe(false);
    expect(postExpiryAllowance.plan).toBe('free');
    expect(postExpiryAllowance.limit).toBe(3);
    expect(postExpiryAllowance.publishedCount).toBe(4);
    expect(postExpiryAllowance.canPublishMore).toBe(false);
    expect((await getAgentDetail(createdIds[0]!))?.agent.featured).toBe(false);
    expect(await listDeveloperPayments(devBody.user.id)).toHaveLength(2);

    const fifthBlocked = await agentsPost(
      jsonReq('http://localhost/api/agents', 'POST', {
        name: 'India Agent 5',
        shortDescription: 'Blocked after downgrade when over Free limit.',
        overview: 'Must be rejected because existing published count is 4 > 3.',
        category: 'Research',
        pricingModel: 'fixed',
        startingPrice: 1999,
        status: 'published',
      })
    );
    expect(fifthBlocked.status).toBe(403);

    delete process.env.ADMIN_EMAILS;
  });

  it('creates a SQLite snapshot backup and migrates data idempotently with exact integrity checks', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agentpaper-mig-'));
    try {
      const sourcePath = path.join(tmpDir, 'source.db');
      const targetPath = path.join(tmpDir, 'target.db');
      const backupDir = path.join(tmpDir, 'backups');

      const sqlite = new DatabaseSync(sourcePath);
      sqlite.exec(SCHEMA_DDL);
      const now = '2026-12-13T10:00:00.000Z';

      sqlite
        .prepare(
          `INSERT INTO users (id, email, password_hash, name, roles_json, active_role, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run('u-1', 'dev1@example.com', 'hash', 'Dev One', '["developer"]', 'developer', now, now);

      sqlite
        .prepare(
          `INSERT INTO agents (
            id, slug, developer_id, name, short_description, overview, category,
            pricing_model, starting_price, currency, delivery_estimate, status,
            featured, promoted, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          'a-1',
          'migrated-agent',
          'u-1',
          'Migrated Agent',
          'Short desc',
          'Overview',
          'AI Automation',
          'fixed',
          499,
          'INR',
          '2 days',
          'published',
          1,
          0,
          now,
          now
        );

      sqlite
        .prepare(
          `INSERT INTO developer_subscriptions (
            developer_id, plan, status, start_date, expiry_date, agent_listing_limit, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run('u-1', 'premium', 'active', now, '2027-01-12T10:00:00.000Z', 30, now, now);

      sqlite
        .prepare(
          `INSERT INTO payment_requests (
            id, developer_id, agent_id, payment_type, amount, currency, transaction_reference, status, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run('pay-1', 'u-1', 'a-1', 'featured_agent', 49, 'INR', 'UTR123456789', 'approved', now);

      sqlite
        .prepare(
          `INSERT INTO featured_agents (
            id, developer_id, agent_id, placement_type, status, start_date, expiry_date, payment_request_id, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run('feat-1', 'u-1', 'a-1', 'featured', 'active', now, '2026-12-20T10:00:00.000Z', 'pay-1', now);

      sqlite.close();

      const backup = createSqliteBackup(sourcePath, backupDir);
      expect(fs.existsSync(backup.destPath)).toBe(true);
      expect(backup.sizeBytes).toBeGreaterThan(0);

      const firstRun = await migrateSqliteToTarget({
        source: sourcePath,
        targetUrl: `file:${targetPath}`,
        backupDir,
      });

      expect(firstRun.sourceExists).toBe(true);
      expect(firstRun.backup).not.toBeNull();
      expect(firstRun.summary.find((s) => s.table === 'users')?.inserted).toBe(1);
      expect(firstRun.summary.find((s) => s.table === 'payment_requests')?.inserted).toBe(1);
      expect(firstRun.integrity).toMatchObject({
        users: { sourceCount: 1, targetCount: 1 },
        agents: { sourceCount: 1, targetCount: 1 },
        developer_subscriptions: { sourceCount: 1, targetCount: 1 },
        payment_requests: { sourceCount: 1, targetCount: 1 },
        featured_agents: { sourceCount: 1, targetCount: 1 },
        paymentAmountSumINR: { sourceSum: 49, targetSum: 49 },
      });

      const secondRun = await migrateSqliteToTarget({
        source: sourcePath,
        targetUrl: `file:${targetPath}`,
        skipBackup: true,
      });

      expect(secondRun.summary.every((s) => s.inserted === 0)).toBe(true);
      expect(secondRun.integrity).toMatchObject({
        users: { sourceCount: 1, targetCount: 1 },
        agents: { sourceCount: 1, targetCount: 1 },
        developer_subscriptions: { sourceCount: 1, targetCount: 1 },
        payment_requests: { sourceCount: 1, targetCount: 1 },
        featured_agents: { sourceCount: 1, targetCount: 1 },
        paymentAmountSumINR: { sourceSum: 49, targetSum: 49 },
      });
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});

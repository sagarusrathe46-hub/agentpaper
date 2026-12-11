import crypto from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Mock next/headers cookies() so route handlers can be tested directly in Vitest
let mockCookieStore: Record<string, string> = {};

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) =>
      mockCookieStore[name] ? { name, value: mockCookieStore[name] } : undefined,
  }),
}));

import { resetDbForTests, getDb } from '@/lib/db';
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

describe('AgentPaper security, privacy & marketplace workflows', () => {
  beforeEach(() => {
    process.env.AGENTPAPER_DB_PATH = ':memory:';
    mockCookieStore = {};
    resetDbForTests();
    resetSeedFlagForTests();
  });

  afterEach(() => {
    resetDbForTests();
    resetSeedFlagForTests();
  });

  it('sanitizes unsafe URLs and never leaks private contact channels without consent', () => {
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
    const detail = getAgentDetail('papertrail-research-scout');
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
    expect(listPublishedAgents().length).toBeGreaterThanOrEqual(8);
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
        budgetRange: '$300',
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
        startingPrice: 250,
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
    const afterToggle = getAgentDetail(createdAgent.agent.id);
    expect(afterToggle?.agent.capabilities).toEqual(['PR Parsing', 'Markdown Export']);
    expect(afterToggle?.agent.tools).toEqual(['GitHub API', 'TypeScript']);
    expect(afterToggle?.agent.startingPrice).toBe(250);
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
        proposedPrice: '$280 fixed',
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

    const updatedDetail = getAgentDetail(createdAgent.agent.id);
    expect(updatedDetail?.agent.reviewCount).toBe(1);
    expect(updatedDetail?.agent.averageRating).toBe(5);
  });

  it('hashes session and password reset tokens and revokes sessions on reset', async () => {
    getDb();
    const userId = `usr_${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    getDb()
      .prepare(
        `INSERT INTO users (id, email, password_hash, name, created_at, updated_at)
         VALUES (?, 'reset@example.com', 'oldhash', 'Reset User', ?, ?)`
      )
      .run(userId, now, now);

    const session = createSessionForUser(userId);
    const dbSession = getDb()
      .prepare('SELECT id FROM sessions WHERE user_id = ?')
      .get(userId) as { id: string };
    expect(dbSession.id).toBe(hashToken(session.rawToken));
    expect(dbSession.id).not.toBe(session.rawToken);

    const reset = createPasswordResetToken(userId);
    const consumed = await consumePasswordResetToken(reset.rawToken, 'BrandNewPass99!');
    expect(consumed).toBe(true);

    // Reuse of same reset token must fail
    const reused = await consumePasswordResetToken(reset.rawToken, 'BrandNewPass99!');
    expect(reused).toBe(false);

    // Active sessions were invalidated
    const remainingSessions = getDb()
      .prepare('SELECT COUNT(*) as c FROM sessions WHERE user_id = ?')
      .get(userId) as { c: number };
    expect(remainingSessions.c).toBe(0);
  });
});

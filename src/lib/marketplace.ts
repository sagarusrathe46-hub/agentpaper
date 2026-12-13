import crypto from 'node:crypto';
import { CATEGORIES, type PricingModel } from './constants';
import { getDb } from './db';
import { runExpirySweep } from './monetization';
import {
  getPublicContactChannels,
  parseJsonArray,
  parseJsonObject,
  type PublicContactChannel,
  sanitizeExternalUrl,
} from './privacy';
import { ensureSeedData } from './seed';

export interface PublicDeveloperSummary {
  id: string;
  name: string;
  avatarUrl: string;
  bio: string;
  skills: string[];
  portfolioLinks: string[];
  availability: string;
  isPremium: boolean;
  publicContacts: PublicContactChannel[];
}

export interface AgentListing {
  id: string;
  slug: string;
  developerId: string;
  developerName: string;
  developerAvailability: string;
  developerIsPremium: boolean;
  name: string;
  shortDescription: string;
  overview: string;
  problemsSolved: string;
  useCases: string[];
  category: string;
  avatarStyle: string;
  accentColor: string;
  capabilities: string[];
  tasksCompleted: string[];
  tools: string[];
  pricingModel: PricingModel;
  startingPrice: number | null;
  currency: string;
  deliveryEstimate: string;
  availability: string;
  demoUrl: string;
  githubUrl: string;
  videoUrl: string;
  screenshots: string[];
  status: 'draft' | 'published' | 'paused';
  featured: boolean;
  promoted: boolean;
  viewsCount: number;
  isDemo: boolean;
  reviewCount: number;
  averageRating: number | null;
  publicContacts: PublicContactChannel[];
  createdAt: string;
  updatedAt: string;
}

export interface AgentReview {
  id: string;
  agentId: string;
  authorId: string;
  authorName: string;
  rating: number;
  comment: string;
  verifiedAccount: boolean;
  createdAt: string;
}

export interface TaskListing {
  id: string;
  clientId: string;
  clientName: string;
  title: string;
  description: string;
  category: string;
  expectedDeliverables: string;
  budgetRange: string;
  desiredDeadline: string;
  requiredSkills: string[];
  referenceLinks: string[];
  contactPreference: string;
  contactHandle: string;
  status: 'open' | 'in_review' | 'closed';
  isDemo: boolean;
  proposalCount: number;
  createdAt: string;
  updatedAt: string;
}

interface AgentDbRow {
  id: string;
  slug: string;
  developer_id: string;
  developer_name: string;
  developer_availability: string;
  developer_contact_info_json: string;
  dev_is_premium?: number;
  name: string;
  short_description: string;
  overview: string;
  problems_solved: string;
  use_cases_json: string;
  category: string;
  avatar_style: string;
  accent_color: string;
  capabilities_json: string;
  tasks_completed_json: string;
  tools_json: string;
  pricing_model: string;
  starting_price: number | null;
  currency: string;
  delivery_estimate: string;
  availability: string;
  demo_url: string;
  github_url: string;
  video_url: string;
  screenshots_json: string;
  contact_overrides_json: string;
  status: string;
  featured: number;
  promoted?: number;
  views_count?: number;
  is_demo: number;
  review_count: number;
  avg_rating: number | null;
  created_at: string;
  updated_at: string;
}

function mapAgentRow(row: AgentDbRow): AgentListing {
  const pricingModel = (
    row.pricing_model === 'fixed' ||
    row.pricing_model === 'hourly' ||
    row.pricing_model === 'subscription' ||
    row.pricing_model === 'custom'
      ? row.pricing_model
      : 'custom'
  ) as PricingModel;

  const status =
    row.status === 'draft' || row.status === 'paused' ? row.status : 'published';

  return {
    id: row.id,
    slug: row.slug,
    developerId: row.developer_id,
    developerName: row.developer_name,
    developerAvailability: row.developer_availability,
    developerIsPremium: Number(row.dev_is_premium ?? 0) === 1,
    name: row.name,
    shortDescription: row.short_description,
    overview: row.overview,
    problemsSolved: row.problems_solved,
    useCases: parseJsonArray(row.use_cases_json),
    category: row.category,
    avatarStyle: row.avatar_style,
    accentColor: row.accent_color,
    capabilities: parseJsonArray(row.capabilities_json),
    tasksCompleted: parseJsonArray(row.tasks_completed_json),
    tools: parseJsonArray(row.tools_json),
    pricingModel,
    startingPrice: row.starting_price === null ? null : Number(row.starting_price),
    currency: row.currency,
    deliveryEstimate: row.delivery_estimate,
    availability: row.availability,
    demoUrl: sanitizeExternalUrl(row.demo_url),
    githubUrl: sanitizeExternalUrl(row.github_url),
    videoUrl: sanitizeExternalUrl(row.video_url),
    screenshots: parseJsonArray(row.screenshots_json).map(sanitizeExternalUrl).filter(Boolean),
    status,
    featured: Number(row.featured) === 1,
    promoted: Number(row.promoted ?? 0) === 1,
    viewsCount: Number(row.views_count ?? 0),
    isDemo: Number(row.is_demo) === 1,
    reviewCount: Number(row.review_count || 0),
    averageRating:
      Number(row.review_count || 0) > 0 && row.avg_rating !== null
        ? Math.round(Number(row.avg_rating) * 10) / 10
        : null,
    publicContacts: getPublicContactChannels(
      row.developer_contact_info_json,
      row.contact_overrides_json
    ),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getMarketplaceStats() {
  await ensureSeedData();
  const db = await getDb();

  const agents = await db.get<{ c: number }>(
    "SELECT COUNT(*) as c FROM agents WHERE status = 'published'"
  );
  const devs = await db.get<{ c: number }>(
    "SELECT COUNT(*) as c FROM users WHERE roles_json LIKE '%developer%'"
  );
  const tasks = await db.get<{ c: number }>(
    "SELECT COUNT(*) as c FROM tasks WHERE status != 'closed'"
  );
  const demoCheck = await db.get<{ c: number }>(
    'SELECT COUNT(*) as c FROM agents WHERE is_demo = 1'
  );

  return {
    agentsCount: Number(agents?.c ?? 0),
    developersCount: Number(devs?.c ?? 0),
    tasksCount: Number(tasks?.c ?? 0),
    categoriesCount: CATEGORIES.length,
    includesDemoData: Number(demoCheck?.c ?? 0) > 0,
  };
}

export interface ListAgentsFilter {
  q?: string;
  category?: string;
  sort?: 'featured' | 'recent' | 'top-rated' | 'price-asc';
  featuredOnly?: boolean;
}

export async function listPublishedAgents(
  filter: ListAgentsFilter = {}
): Promise<AgentListing[]> {
  await ensureSeedData();
  await runExpirySweep();
  const db = await getDb();

  const conditions: string[] = ["a.status = 'published'"];
  const params: (string | number)[] = [];

  if (filter.category && filter.category !== 'All') {
    conditions.push('a.category = ?');
    params.push(filter.category);
  }

  if (filter.featuredOnly) {
    conditions.push('a.featured = 1');
  }

  if (filter.q && filter.q.trim().length > 0) {
    const pattern = `%${filter.q.trim()}%`;
    conditions.push(
      '(a.name LIKE ? OR a.short_description LIKE ? OR a.overview LIKE ? OR a.capabilities_json LIKE ? OR a.tools_json LIKE ? OR u.name LIKE ?)'
    );
    params.push(pattern, pattern, pattern, pattern, pattern, pattern);
  }

  let orderBy = 'a.featured DESC, a.promoted DESC, dev_is_premium DESC, a.created_at DESC';
  if (filter.sort === 'recent') {
    orderBy = 'a.created_at DESC';
  } else if (filter.sort === 'top-rated') {
    orderBy = 'review_count DESC, avg_rating DESC, a.featured DESC, a.created_at DESC';
  } else if (filter.sort === 'price-asc') {
    orderBy =
      'CASE WHEN a.starting_price IS NULL THEN 1 ELSE 0 END, a.starting_price ASC, a.created_at DESC';
  }

  const sql = `
    SELECT
      a.*,
      u.name AS developer_name,
      u.availability AS developer_availability,
      u.contact_info_json AS developer_contact_info_json,
      CASE WHEN ds.plan = 'premium' AND ds.status = 'active' AND (ds.expiry_date IS NULL OR ds.expiry_date > ?) THEN 1 ELSE 0 END AS dev_is_premium,
      COUNT(r.id) AS review_count,
      AVG(r.rating) AS avg_rating
    FROM agents a
    JOIN users u ON u.id = a.developer_id
    LEFT JOIN developer_subscriptions ds ON ds.developer_id = u.id
    LEFT JOIN reviews r ON r.agent_id = a.id
    WHERE ${conditions.join(' AND ')}
    GROUP BY a.id
    ORDER BY ${orderBy}
  `;

  const rows = await db.all<AgentDbRow>(sql, new Date().toISOString(), ...params);
  return rows.map(mapAgentRow);
}

export async function getAgentDetail(
  slugOrId: string,
  viewerUserId?: string | null
): Promise<{
  agent: AgentListing;
  developer: PublicDeveloperSummary;
  reviews: AgentReview[];
  isSaved: boolean;
} | null> {
  await ensureSeedData();
  await runExpirySweep();
  const db = await getDb();
  const nowIso = new Date().toISOString();

  const row = await db.get<
    AgentDbRow & {
      dev_avatar_url: string;
      dev_bio: string;
      dev_skills_json: string;
      dev_portfolio_links_json: string;
    }
  >(
    `SELECT
      a.*,
      u.name AS developer_name,
      u.avatar_url AS dev_avatar_url,
      u.bio AS dev_bio,
      u.skills_json AS dev_skills_json,
      u.portfolio_links_json AS dev_portfolio_links_json,
      u.availability AS developer_availability,
      u.contact_info_json AS developer_contact_info_json,
      CASE WHEN ds.plan = 'premium' AND ds.status = 'active' AND (ds.expiry_date IS NULL OR ds.expiry_date > ?) THEN 1 ELSE 0 END AS dev_is_premium,
      COUNT(r.id) AS review_count,
      AVG(r.rating) AS avg_rating
    FROM agents a
    JOIN users u ON u.id = a.developer_id
    LEFT JOIN developer_subscriptions ds ON ds.developer_id = u.id
    LEFT JOIN reviews r ON r.agent_id = a.id
    WHERE a.slug = ? OR a.id = ?
    GROUP BY a.id`,
    nowIso,
    slugOrId,
    slugOrId
  );

  if (!row) return null;

  if (row.status !== 'published' && row.developer_id !== viewerUserId) {
    return null;
  }

  if (row.status === 'published' && row.developer_id !== viewerUserId) {
    await db.run('UPDATE agents SET views_count = views_count + 1 WHERE id = ?', row.id);
    row.views_count = Number(row.views_count ?? 0) + 1;
  }

  const agent = mapAgentRow(row);
  const developer: PublicDeveloperSummary = {
    id: row.developer_id,
    name: row.developer_name,
    avatarUrl: row.dev_avatar_url,
    bio: row.dev_bio,
    skills: parseJsonArray(row.dev_skills_json),
    portfolioLinks: parseJsonArray(row.dev_portfolio_links_json)
      .map(sanitizeExternalUrl)
      .filter(Boolean),
    availability: row.developer_availability,
    isPremium: agent.developerIsPremium,
    publicContacts: agent.publicContacts,
  };

  const reviewRows = await db.all<{
    id: string;
    agent_id: string;
    author_id: string;
    author_name: string;
    rating: number;
    comment: string;
    verified_account: number;
    created_at: string;
  }>(
    `SELECT r.id, r.agent_id, r.author_id, u.name AS author_name, r.rating, r.comment, r.verified_account, r.created_at
     FROM reviews r
     JOIN users u ON u.id = r.author_id
     WHERE r.agent_id = ?
     ORDER BY r.created_at DESC`,
    agent.id
  );

  const reviews: AgentReview[] = reviewRows.map((r) => ({
    id: r.id,
    agentId: r.agent_id,
    authorId: r.author_id,
    authorName: r.author_name,
    rating: Number(r.rating),
    comment: r.comment,
    verifiedAccount: Number(r.verified_account) === 1,
    createdAt: r.created_at,
  }));

  let isSaved = false;
  if (viewerUserId) {
    const savedRow = await db.get(
      'SELECT 1 FROM saved_agents WHERE user_id = ? AND agent_id = ?',
      viewerUserId,
      agent.id
    );
    isSaved = Boolean(savedRow);
  }

  return { agent, developer, reviews, isSaved };
}

export async function listDeveloperAgents(developerId: string): Promise<AgentListing[]> {
  await ensureSeedData();
  await runExpirySweep();
  const db = await getDb();
  const rows = await db.all<AgentDbRow>(
    `SELECT
      a.*,
      u.name AS developer_name,
      u.availability AS developer_availability,
      u.contact_info_json AS developer_contact_info_json,
      CASE WHEN ds.plan = 'premium' AND ds.status = 'active' AND (ds.expiry_date IS NULL OR ds.expiry_date > ?) THEN 1 ELSE 0 END AS dev_is_premium,
      COUNT(r.id) AS review_count,
      AVG(r.rating) AS avg_rating
    FROM agents a
    JOIN users u ON u.id = a.developer_id
    LEFT JOIN developer_subscriptions ds ON ds.developer_id = u.id
    LEFT JOIN reviews r ON r.agent_id = a.id
    WHERE a.developer_id = ?
    GROUP BY a.id
    ORDER BY a.updated_at DESC`,
    new Date().toISOString(),
    developerId
  );

  return rows.map(mapAgentRow);
}

export async function listTasks(
  filter: { q?: string; category?: string } = {}
): Promise<TaskListing[]> {
  await ensureSeedData();
  const db = await getDb();

  const conditions: string[] = ["t.status != 'closed'"];
  const params: string[] = [];

  if (filter.category && filter.category !== 'All') {
    conditions.push('t.category = ?');
    params.push(filter.category);
  }

  if (filter.q && filter.q.trim().length > 0) {
    const pattern = `%${filter.q.trim()}%`;
    conditions.push(
      '(t.title LIKE ? OR t.description LIKE ? OR t.expected_deliverables LIKE ? OR t.required_skills_json LIKE ?)'
    );
    params.push(pattern, pattern, pattern, pattern);
  }

  const rows = await db.all<{
    id: string;
    client_id: string;
    client_name: string;
    title: string;
    description: string;
    category: string;
    expected_deliverables: string;
    budget_range: string;
    desired_deadline: string;
    required_skills_json: string;
    reference_links_json: string;
    contact_preference: string;
    contact_handle: string;
    status: string;
    is_demo: number;
    proposal_count: number;
    created_at: string;
    updated_at: string;
  }>(
    `SELECT
      t.*,
      u.name AS client_name,
      COUNT(p.id) AS proposal_count
    FROM tasks t
    JOIN users u ON u.id = t.client_id
    LEFT JOIN proposals p ON p.task_id = t.id
    WHERE ${conditions.join(' AND ')}
    GROUP BY t.id
    ORDER BY t.created_at DESC`,
    ...params
  );

  return rows.map((r) => ({
    id: r.id,
    clientId: r.client_id,
    clientName: r.client_name,
    title: r.title,
    description: r.description,
    category: r.category,
    expectedDeliverables: r.expected_deliverables,
    budgetRange: r.budget_range,
    desiredDeadline: r.desired_deadline,
    requiredSkills: parseJsonArray(r.required_skills_json),
    referenceLinks: parseJsonArray(r.reference_links_json)
      .map(sanitizeExternalUrl)
      .filter(Boolean),
    contactPreference: r.contact_preference,
    contactHandle: r.contact_handle,
    status: (r.status === 'in_review' || r.status === 'closed' ? r.status : 'open') as
      | 'open'
      | 'in_review'
      | 'closed',
    isDemo: Number(r.is_demo) === 1,
    proposalCount: Number(r.proposal_count || 0),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));
}

export async function generateUniqueSlug(name: string): Promise<string> {
  const db = await getDb();
  const base =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50) || 'agent';

  const existing = await db.get('SELECT id FROM agents WHERE slug = ?', base);
  if (!existing) return base;
  return `${base}-${crypto.randomBytes(3).toString('hex')}`;
}

export async function getAgentRawForOwner(agentId: string, developerId: string) {
  const db = await getDb();
  const row = await db.get<Record<string, unknown>>(
    'SELECT * FROM agents WHERE id = ? AND developer_id = ?',
    agentId,
    developerId
  );
  if (!row) return null;
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    shortDescription: String(row.short_description),
    overview: String(row.overview),
    problemsSolved: String(row.problems_solved || ''),
    useCases: parseJsonArray(String(row.use_cases_json || '[]')),
    category: String(row.category),
    avatarStyle: String(row.avatar_style || 'bot-blue'),
    accentColor: String(row.accent_color || 'soft-blue'),
    capabilities: parseJsonArray(String(row.capabilities_json || '[]')),
    tasksCompleted: parseJsonArray(String(row.tasks_completed_json || '[]')),
    tools: parseJsonArray(String(row.tools_json || '[]')),
    pricingModel: String(row.pricing_model) as PricingModel,
    startingPrice: row.starting_price === null ? null : Number(row.starting_price),
    deliveryEstimate: String(row.delivery_estimate || '3-5 days'),
    availability: String(row.availability || 'available'),
    demoUrl: String(row.demo_url || ''),
    githubUrl: String(row.github_url || ''),
    videoUrl: String(row.video_url || ''),
    screenshots: parseJsonArray(String(row.screenshots_json || '[]')),
    contactOverrides: parseJsonObject(String(row.contact_overrides_json || '{}'), {}),
    status: String(row.status) as 'draft' | 'published' | 'paused',
  };
}

import { DEFAULT_CURRENCY } from './currency';
import { getDb } from './db';
import { listDeveloperAgents, type AgentListing } from './marketplace';
import {
  getDeveloperAnalytics,
  getDeveloperPublishingAllowance,
  getPlatformPaymentSettings,
  listDeveloperFeaturedPlacements,
  listDeveloperPayments,
  type FeaturedAgentRecord,
  type PaymentRequestRecord,
  type PlatformPaymentSettings,
  type PublishingAllowance,
} from './monetization';
import { getPublicContactChannels, parseJsonArray, type PublicContactChannel } from './privacy';
import { ensureSeedData } from './seed';

export interface DashboardProposalOnTask {
  id: string;
  taskId: string;
  developerId: string;
  developerName: string;
  agentId: string | null;
  agentName: string | null;
  agentSlug: string | null;
  proposedSolution: string;
  estimatedDelivery: string;
  proposedPrice: string;
  contactDetails: string;
  status: string;
  createdAt: string;
}

export interface DashboardPostedTask {
  id: string;
  title: string;
  description: string;
  category: string;
  expectedDeliverables: string;
  budgetRange: string;
  desiredDeadline: string;
  requiredSkills: string[];
  contactPreference: string;
  contactHandle: string;
  status: 'open' | 'in_review' | 'closed';
  createdAt: string;
  proposals: DashboardProposalOnTask[];
}

export interface DashboardInquiry {
  id: string;
  agentId: string;
  agentName: string;
  agentSlug: string;
  clientId: string;
  clientName: string;
  developerId: string;
  developerName: string;
  subject: string;
  message: string;
  clientContact: string;
  status: 'sent' | 'viewed' | 'replied' | 'closed';
  developerNote: string;
  publicDeveloperContacts: PublicContactChannel[];
  createdAt: string;
}

export interface DashboardSubmittedProposal {
  id: string;
  taskId: string;
  taskTitle: string;
  taskCategory: string;
  clientName: string;
  agentName: string | null;
  proposedSolution: string;
  estimatedDelivery: string;
  proposedPrice: string;
  contactDetails: string;
  status: string;
  createdAt: string;
}

export interface DashboardData {
  postedTasks: DashboardPostedTask[];
  savedAgents: AgentListing[];
  sentInquiries: DashboardInquiry[];
  listedAgents: AgentListing[];
  receivedInquiries: DashboardInquiry[];
  submittedProposals: DashboardSubmittedProposal[];
  subscription: PublishingAllowance;
  analytics: Awaited<ReturnType<typeof getDeveloperAnalytics>>;
  payments: PaymentRequestRecord[];
  featuredPlacements: FeaturedAgentRecord[];
  paymentSettings: PlatformPaymentSettings;
}

export async function getDashboardData(userId: string): Promise<DashboardData> {
  await ensureSeedData();
  const db = await getDb();

  // Client: posted tasks + proposals on them
  const taskRows = await db.all<Record<string, unknown>>(
    'SELECT * FROM tasks WHERE client_id = ? ORDER BY created_at DESC',
    userId
  );

  const postedTasks: DashboardPostedTask[] = await Promise.all(
    taskRows.map(async (t) => {
      const proposals = await db.all<Record<string, unknown>>(
        `SELECT p.*, u.name AS developer_name, a.name AS agent_name, a.slug AS agent_slug
         FROM proposals p
         JOIN users u ON u.id = p.developer_id
         LEFT JOIN agents a ON a.id = p.agent_id
         WHERE p.task_id = ?
         ORDER BY p.created_at DESC`,
        String(t.id)
      );

      return {
        id: String(t.id),
        title: String(t.title),
        description: String(t.description),
        category: String(t.category),
        expectedDeliverables: String(t.expected_deliverables),
        budgetRange: String(t.budget_range || ''),
        desiredDeadline: String(t.desired_deadline || ''),
        requiredSkills: parseJsonArray(String(t.required_skills_json || '[]')),
        contactPreference: String(t.contact_preference),
        contactHandle: String(t.contact_handle || ''),
        status: (t.status === 'in_review' || t.status === 'closed' ? t.status : 'open') as
          | 'open'
          | 'in_review'
          | 'closed',
        createdAt: String(t.created_at),
        proposals: proposals.map((p) => ({
          id: String(p.id),
          taskId: String(p.task_id),
          developerId: String(p.developer_id),
          developerName: String(p.developer_name),
          agentId: p.agent_id ? String(p.agent_id) : null,
          agentName: p.agent_name ? String(p.agent_name) : null,
          agentSlug: p.agent_slug ? String(p.agent_slug) : null,
          proposedSolution: String(p.proposed_solution),
          estimatedDelivery: String(p.estimated_delivery),
          proposedPrice: String(p.proposed_price),
          contactDetails: String(p.contact_details),
          status: String(p.status),
          createdAt: String(p.created_at),
        })),
      };
    })
  );

  // Client: saved agents
  const savedRows = await db.all<Record<string, unknown>>(
    `SELECT
      a.*,
      u.name AS developer_name,
      u.availability AS developer_availability,
      u.contact_info_json AS developer_contact_info_json,
      COUNT(r.id) AS review_count,
      AVG(r.rating) AS avg_rating
     FROM saved_agents s
     JOIN agents a ON a.id = s.agent_id
     JOIN users u ON u.id = a.developer_id
     LEFT JOIN reviews r ON r.agent_id = a.id
     WHERE s.user_id = ? AND a.status = 'published'
     GROUP BY a.id
     ORDER BY s.created_at DESC`,
    userId
  );

  const savedAgents: AgentListing[] = savedRows.map((row) => ({
    id: String(row.id),
    slug: String(row.slug),
    developerId: String(row.developer_id),
    developerName: String(row.developer_name),
    developerAvailability: String(row.developer_availability),
    developerIsPremium: false,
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
    pricingModel: String(row.pricing_model) as AgentListing['pricingModel'],
    startingPrice: row.starting_price === null ? null : Number(row.starting_price),
    currency: String(row.currency || DEFAULT_CURRENCY),
    deliveryEstimate: String(row.delivery_estimate || '3-5 days'),
    availability: String(row.availability || 'available'),
    demoUrl: String(row.demo_url || ''),
    githubUrl: String(row.github_url || ''),
    videoUrl: String(row.video_url || ''),
    screenshots: parseJsonArray(String(row.screenshots_json || '[]')),
    status: 'published',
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
      String(row.developer_contact_info_json || '{}'),
      String(row.contact_overrides_json || '{}')
    ),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  }));

  const mapInquiry = (row: Record<string, unknown>): DashboardInquiry => ({
    id: String(row.id),
    agentId: String(row.agent_id),
    agentName: String(row.agent_name),
    agentSlug: String(row.agent_slug),
    clientId: String(row.client_id),
    clientName: String(row.client_name),
    developerId: String(row.developer_id),
    developerName: String(row.developer_name),
    subject: String(row.subject),
    message: String(row.message),
    clientContact: String(row.client_contact),
    status: (['sent', 'viewed', 'replied', 'closed'].includes(String(row.status))
      ? String(row.status)
      : 'sent') as DashboardInquiry['status'],
    developerNote: String(row.developer_note || ''),
    publicDeveloperContacts: getPublicContactChannels(
      String(row.developer_contact_info_json || '{}'),
      String(row.agent_contact_overrides_json || '{}')
    ),
    createdAt: String(row.created_at),
  });

  const sentRows = await db.all<Record<string, unknown>>(
    `SELECT i.*, a.name AS agent_name, a.slug AS agent_slug, a.contact_overrides_json AS agent_contact_overrides_json,
            c.name AS client_name, d.name AS developer_name, d.contact_info_json AS developer_contact_info_json
     FROM inquiries i
     JOIN agents a ON a.id = i.agent_id
     JOIN users c ON c.id = i.client_id
     JOIN users d ON d.id = i.developer_id
     WHERE i.client_id = ?
     ORDER BY i.created_at DESC`,
    userId
  );

  const receivedRows = await db.all<Record<string, unknown>>(
    `SELECT i.*, a.name AS agent_name, a.slug AS agent_slug, a.contact_overrides_json AS agent_contact_overrides_json,
            c.name AS client_name, d.name AS developer_name, d.contact_info_json AS developer_contact_info_json
     FROM inquiries i
     JOIN agents a ON a.id = i.agent_id
     JOIN users c ON c.id = i.client_id
     JOIN users d ON d.id = i.developer_id
     WHERE i.developer_id = ?
     ORDER BY i.created_at DESC`,
    userId
  );

  const proposalRows = await db.all<Record<string, unknown>>(
    `SELECT p.*, t.title AS task_title, t.category AS task_category, c.name AS client_name, a.name AS agent_name
     FROM proposals p
     JOIN tasks t ON t.id = p.task_id
     JOIN users c ON c.id = t.client_id
     LEFT JOIN agents a ON a.id = p.agent_id
     WHERE p.developer_id = ?
     ORDER BY p.created_at DESC`,
    userId
  );

  const subscription = await getDeveloperPublishingAllowance(userId);
  const analytics = await getDeveloperAnalytics(userId, subscription.isPremium);
  const payments = await listDeveloperPayments(userId);
  const featuredPlacements = await listDeveloperFeaturedPlacements(userId);
  const paymentSettings = await getPlatformPaymentSettings();
  const listedAgents = await listDeveloperAgents(userId);

  return {
    postedTasks,
    savedAgents,
    sentInquiries: sentRows.map(mapInquiry),
    listedAgents,
    receivedInquiries: receivedRows.map(mapInquiry),
    submittedProposals: proposalRows.map((p) => ({
      id: String(p.id),
      taskId: String(p.task_id),
      taskTitle: String(p.task_title),
      taskCategory: String(p.task_category),
      clientName: String(p.client_name),
      agentName: p.agent_name ? String(p.agent_name) : null,
      proposedSolution: String(p.proposed_solution),
      estimatedDelivery: String(p.estimated_delivery),
      proposedPrice: String(p.proposed_price),
      contactDetails: String(p.contact_details),
      status: String(p.status),
      createdAt: String(p.created_at),
    })),
    subscription,
    analytics,
    payments,
    featuredPlacements,
    paymentSettings,
  };
}

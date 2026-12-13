import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { getDb } from './db';

let seeded = false;
let seedPromise: Promise<void> | null = null;

export async function ensureSeedData(): Promise<void> {
  if (seeded) return;
  if (seedPromise) return seedPromise;

  seedPromise = runSeed().finally(() => {
    seedPromise = null;
  });
  return seedPromise;
}

async function runSeed(): Promise<void> {
  if (seeded) return;
  const db = await getDb();

  const row = await db.get<{ count: number }>('SELECT COUNT(*) as count FROM users');
  if (Number(row?.count ?? 0) > 0) {
    seeded = true;
    return;
  }

  const now = new Date();
  const iso = (daysAgo: number) =>
    new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

  // Generate random non-loginable hashes for showcase demo profiles (no hardcoded credentials)
  const makeShowcaseHash = () => bcrypt.hashSync(crypto.randomBytes(24).toString('hex'), 8);

  const dev1 = 'dev_maya_lin';
  const dev2 = 'dev_tobias_k';
  const dev3 = 'dev_priya_nair';
  const dev4 = 'dev_lucas_m';
  const client1 = 'client_studio_north';

  const insertUserSql = `
    INSERT OR IGNORE INTO users (
      id, email, password_hash, name, avatar_url, bio, roles_json, active_role,
      skills_json, portfolio_links_json, social_links_json, availability, contact_info_json,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const demoUsers = [
    [
      dev1,
      'maya.demo@agentpaper.local',
      makeShowcaseHash(),
      'Maya Lin',
      '',
      'Independent workflow engineer building research & Ops agents that plug cleanly into Notion, Slack, and Google Workspace.',
      JSON.stringify(['developer', 'client']),
      'developer',
      JSON.stringify(['LangGraph', 'TypeScript', 'Browser Automation', 'RAG Pipelines', 'Notion API']),
      JSON.stringify(['https://github.com/mayalin-agents', 'https://mayalin.studio']),
      JSON.stringify({ github: 'https://github.com/mayalin-agents', website: 'https://mayalin.studio' }),
      'available',
      JSON.stringify({
        email: 'maya@agentpaper-demo.example',
        telegram: '@mayalin_agents',
        github: 'https://github.com/mayalin-agents',
        whatsapp: '+1-555-019-9999',
        publicVisibility: {
          email: true,
          telegram: true,
          github: true,
          whatsapp: false,
          discord: false,
          linkedin: false,
          website: false,
        },
      }),
      iso(22),
      iso(2),
    ],
    [
      dev2,
      'tobias.demo@agentpaper.local',
      makeShowcaseHash(),
      'Tobias Klein',
      '',
      'Full-stack & Next.js agent creator. I ship code-reviewing, PR-triaging, and design-to-component agents for lean startups.',
      JSON.stringify(['developer']),
      'developer',
      JSON.stringify(['Next.js', 'Playwright', 'AST Transforms', 'GitHub Actions', 'MCP']),
      JSON.stringify(['https://tobiasklein.dev']),
      JSON.stringify({ github: 'https://github.com/tobiasklein', website: 'https://tobiasklein.dev' }),
      'available',
      JSON.stringify({
        email: 'tobias@agentpaper-demo.example',
        discord: 'tobiasklein#4021',
        github: 'https://github.com/tobiasklein',
        publicVisibility: {
          email: true,
          discord: true,
          github: true,
          whatsapp: false,
          telegram: false,
          linkedin: false,
          website: false,
        },
      }),
      iso(18),
      iso(1),
    ],
    [
      dev3,
      'priya.demo@agentpaper.local',
      makeShowcaseHash(),
      'Priya Nair',
      '',
      'Creative technologist specializing in visual asset pipelines, brand consistency checkers, and short-form video clipping agents.',
      JSON.stringify(['developer', 'client']),
      'developer',
      JSON.stringify(['FFmpeg', 'Whisper', 'Figma API', 'Canvas 2D', 'Python']),
      JSON.stringify(['https://priyanair.design']),
      JSON.stringify({ website: 'https://priyanair.design', linkedin: 'https://linkedin.com/in/priyanair-demo' }),
      'limited',
      JSON.stringify({
        email: 'priya@agentpaper-demo.example',
        linkedin: 'https://linkedin.com/in/priyanair-demo',
        website: 'https://priyanair.design',
        publicVisibility: {
          email: true,
          linkedin: true,
          website: true,
          whatsapp: false,
          telegram: false,
          discord: false,
          github: false,
        },
      }),
      iso(15),
      iso(3),
    ],
    [
      dev4,
      'lucas.demo@agentpaper.local',
      makeShowcaseHash(),
      'Lucas Meyer',
      '',
      'Data & spreadsheet automation specialist. Turning messy CSVs, support tickets, and SQL warehouses into calm weekly briefs.',
      JSON.stringify(['developer']),
      'developer',
      JSON.stringify(['DuckDB', 'Python', 'SQL', 'Pandas', 'Slack Bots']),
      JSON.stringify(['https://lucasmeyer.io']),
      JSON.stringify({ github: 'https://github.com/lucasmeyer-data' }),
      'available',
      JSON.stringify({
        telegram: '@lucasmeyer_ops',
        github: 'https://github.com/lucasmeyer-data',
        publicVisibility: {
          email: false,
          telegram: true,
          github: true,
          whatsapp: false,
          discord: false,
          linkedin: false,
          website: false,
        },
      }),
      iso(11),
      iso(1),
    ],
    [
      client1,
      'north.demo@agentpaper.local',
      makeShowcaseHash(),
      'Studio North (Demo Client)',
      '',
      'Small independent product studio looking for practical AI agents to automate research and QA.',
      JSON.stringify(['client']),
      'client',
      JSON.stringify([]),
      JSON.stringify([]),
      JSON.stringify({}),
      'available',
      JSON.stringify({ publicVisibility: {} }),
      iso(10),
      iso(2),
    ],
  ];

  const insertAgentSql = `
    INSERT OR IGNORE INTO agents (
      id, slug, developer_id, name, short_description, overview, problems_solved,
      use_cases_json, category, avatar_style, accent_color, capabilities_json,
      tasks_completed_json, tools_json, pricing_model, starting_price, currency,
      delivery_estimate, availability, demo_url, github_url, video_url,
      screenshots_json, contact_overrides_json, status, featured, is_demo,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const demoAgents = [
    {
      id: 'agent_scout_research',
      slug: 'papertrail-research-scout',
      developerId: dev1,
      name: 'PaperTrail Scout',
      shortDescription:
        'Deep competitor, market, and academic dossier builder that delivers cited Notion briefs in 15 minutes.',
      overview:
        'PaperTrail Scout takes a topic, product category, or competitor list and runs structured multi-source research. It cross-checks pricing pages, changelogs, public reviews, and docs, then compiles an executive brief with inline citations—no hallucinated links.',
      problemsSolved:
        'Eliminates 8+ hours of tab-heavy manual desk research before product launches, investor memos, or content sprints.',
      useCases: [
        'Weekly competitor changelog & pricing tracker',
        'Pre-call prospect & industry briefing pack',
        'Literature & patent landscape summary with source table',
      ],
      category: 'Research',
      avatarStyle: 'bot-blue',
      accentColor: 'soft-blue',
      capabilities: ['Source Verification', 'Competitor Matrix', 'Notion Export', 'Citation Checking'],
      tasksCompleted: [
        'Compiled 40-company SaaS pricing benchmarks',
        'Generated weekly AI market digests',
        'Audited documentation gaps across 12 APIs',
      ],
      tools: ['Playwright', 'Notion API', 'Tavily', 'Claude / GPT', 'Markdown'],
      pricingModel: 'fixed',
      startingPrice: 4999,
      deliveryEstimate: '2-3 days setup',
      availability: 'available',
      demoUrl: '',
      githubUrl: '',
      videoUrl: '',
      featured: 1,
      daysAgo: 9,
    },
    {
      id: 'agent_pr_steward',
      slug: 'pr-steward-nextjs',
      developerId: dev2,
      name: 'PR Steward',
      shortDescription:
        'Reads pull requests, reproduces UI regressions in Playwright, and opens tidy fix commits with test notes.',
      overview:
        'PR Steward connects to your GitHub repo and acts like a calm senior QA teammate. When a PR lands, it checks type safety, writes targeted regression tests, inspects rendered routes, and posts clear, non-noisy review comments.',
      problemsSolved:
        'Catches broken edge cases and missing tests before human reviewers spend time on avoidable back-and-forth.',
      useCases: [
        'Automated Next.js PR smoke testing',
        'Accessibility & responsive layout checks',
        'Drafting migration checklists on schema changes',
      ],
      category: 'Web Development',
      avatarStyle: 'bot-green',
      accentColor: 'fresh-green',
      capabilities: ['PR Triage', 'Playwright E2E', 'Type Audit', 'Patch Drafting'],
      tasksCompleted: [
        'Reviewed 180+ TypeScript PRs',
        'Added missing Vitest suites automatically',
        'Caught mobile overflow bugs pre-merge',
      ],
      tools: ['GitHub App', 'Playwright', 'TypeScript', 'Vitest', 'MCP'],
      pricingModel: 'subscription',
      startingPrice: 7999,
      deliveryEstimate: '48 hours onboarding',
      availability: 'available',
      demoUrl: '',
      githubUrl: '',
      videoUrl: '',
      featured: 1,
      daysAgo: 7,
    },
    {
      id: 'agent_clipcraft_video',
      slug: 'clipcraft-podcast-editor',
      developerId: dev3,
      name: 'ClipCraft Studio',
      shortDescription:
        'Turns long founder interviews and podcasts into punchy 9:16 vertical clips with kinetic captions.',
      overview:
        'Upload raw talking-head footage or podcast recordings and ClipCraft Studio detects high-retention hooks, trims awkward silences, generates verified timecoded subtitles, and exports vertical cuts styled to your brand palette.',
      problemsSolved:
        'Saves creators and lean marketing teams from spending Sunday nights scrubbing timelines for short-form clips.',
      useCases: [
        'YouTube-to-Shorts/Reels batch clipping',
        'Timecoded transcript & highlight extraction',
        'Branded kinetic caption overlays',
      ],
      category: 'Video Editing',
      avatarStyle: 'bot-yellow',
      accentColor: 'butter-yellow',
      capabilities: ['Silence Trimming', 'Hook Detection', 'SRT Sync', '9:16 Reframing'],
      tasksCompleted: [
        'Cut 24 podcast episodes into 120 vertical reels',
        'Synced multi-speaker captions with <50ms drift',
      ],
      tools: ['FFmpeg', 'WhisperX', 'Python', 'Canvas 2D'],
      pricingModel: 'fixed',
      startingPrice: 5999,
      deliveryEstimate: '3 days custom preset',
      availability: 'limited',
      demoUrl: '',
      githubUrl: '',
      videoUrl: '',
      featured: 1,
      daysAgo: 6,
    },
    {
      id: 'agent_flowdesk_ops',
      slug: 'flowdesk-inbox-router',
      developerId: dev1,
      name: 'FlowDesk Router',
      shortDescription:
        'Triages client emails, invoices, and Slack requests into structured Linear/Notion tasks with zero manual copy-paste.',
      overview:
        'FlowDesk Router monitors shared inboxes and support channels, extracts deadlines, deliverables, and urgency, drafts polite acknowledgments for human approval, and keeps your project board organized.',
      problemsSolved:
        'Stops client requests from slipping through Slack threads and messy email chains.',
      useCases: [
        'Agency intake triage to Notion & Linear',
        'Vendor invoice extraction to spreadsheet',
        'Daily 9am founder operations digest',
      ],
      category: 'AI Automation',
      avatarStyle: 'bot-lime',
      accentColor: 'lime-green',
      capabilities: ['Inbox Triage', 'Structured Extraction', 'Slack Summaries', 'Human-in-the-loop Drafts'],
      tasksCompleted: [
        'Processed 3,000+ inbound studio requests',
        'Automated weekly client status updates',
      ],
      tools: ['n8n / Node.js', 'Gmail API', 'Slack API', 'Linear API'],
      pricingModel: 'hourly',
      startingPrice: 1499,
      deliveryEstimate: '3-5 days',
      availability: 'available',
      demoUrl: '',
      githubUrl: '',
      videoUrl: '',
      featured: 1,
      daysAgo: 5,
    },
    {
      id: 'agent_brand_atlas',
      slug: 'atlas-brand-kit-checker',
      developerId: dev3,
      name: 'Atlas Brand Kit',
      shortDescription:
        'Generates social carousels, OG images, and campaign variants locked strictly to your Figma design tokens.',
      overview:
        'Atlas Brand Kit reads your typography scale, color tokens, and layout rules so every launch graphic, LinkedIn carousel, and feature card looks genuinely designed by your studio rather than generic templates.',
      problemsSolved:
        'Keeps small teams shipping cohesive launch visuals without bottlenecks.',
      useCases: [
        'Product launch social card packs',
        'Newsletter header & diagram illustrations',
        'Multi-aspect ratio campaign resizing',
      ],
      category: 'Graphic Design',
      avatarStyle: 'bot-yellow',
      accentColor: 'butter-yellow',
      capabilities: ['Token-Locked Layouts', 'SVG Diagrams', 'Carousel Export', 'Contrast Checks'],
      tasksCompleted: [
        'Generated 60+ launch asset packs',
        'Converted Figma tokens into automated SVG templates',
      ],
      tools: ['Figma API', 'SVG', 'Sharp', 'Satori'],
      pricingModel: 'custom',
      startingPrice: null,
      deliveryEstimate: '1 week bespoke setup',
      availability: 'available',
      demoUrl: '',
      githubUrl: '',
      videoUrl: '',
      featured: 0,
      daysAgo: 4,
    },
    {
      id: 'agent_duck_analyst',
      slug: 'calm-metrics-analyst',
      developerId: dev4,
      name: 'CalmMetrics SQL',
      shortDescription:
        'Connects read-only to Postgres or CSV exports and writes plain-English cohort & funnel explanations.',
      overview:
        'Ask questions in normal language and CalmMetrics SQL generates inspectable SQL queries, runs them against read-only replicas or DuckDB snapshots, and returns charts plus clear takeaways.',
      problemsSolved:
        'Unblocks product managers and founders who need retention or revenue breakdowns without waiting in an analytics queue.',
      useCases: [
        'Weekly retention & churn anomaly notes',
        'CSV cleanup & deduplication pipelines',
        'Automated Slack KPI snapshots',
      ],
      category: 'Data Analysis',
      avatarStyle: 'bot-blue',
      accentColor: 'soft-blue',
      capabilities: ['Read-Only SQL', 'CSV Normalization', 'Cohort Analysis', 'Plain-English Briefs'],
      tasksCompleted: [
        'Built automated weekly cohort digests',
        'Cleaned 500k-row CRM export sheets',
      ],
      tools: ['DuckDB', 'Postgres', 'Python', 'Pandas'],
      pricingModel: 'fixed',
      startingPrice: 6999,
      deliveryEstimate: '4 days',
      availability: 'available',
      demoUrl: '',
      githubUrl: '',
      videoUrl: '',
      featured: 0,
      daysAgo: 3,
    },
    {
      id: 'agent_support_buddy',
      slug: 'docpilot-support-desk',
      developerId: dev2,
      name: 'DocPilot Desk',
      shortDescription:
        'Answers customer helpdesk questions strictly from your verified docs and escalates tricky edge cases cleanly.',
      overview:
        'DocPilot Desk indexes your help center, changelog, and FAQ docs, drafts accurate replies with cited doc links, and tags bug reports for engineering with reproduction context.',
      problemsSolved:
        'Cuts first-response wait times while refusing to invent features or policies not in your documentation.',
      useCases: [
        'Intercom / Zendesk draft assistant',
        'Docs gap detection from repeated tickets',
        'Bug reproduction checklist builder',
      ],
      category: 'Customer Support',
      avatarStyle: 'bot-green',
      accentColor: 'fresh-green',
      capabilities: ['Grounded Q&A', 'Ticket Tagging', 'Escalation Routing', 'Doc Citation'],
      tasksCompleted: [
        'Reduced ticket backlog by 55% for indie SaaS teams',
      ],
      tools: ['TypeScript', 'Vector Search', 'HelpScout API', 'Markdown'],
      pricingModel: 'subscription',
      startingPrice: 3999,
      deliveryEstimate: '2 days',
      availability: 'available',
      demoUrl: '',
      githubUrl: '',
      videoUrl: '',
      featured: 0,
      daysAgo: 2,
    },
    {
      id: 'agent_editorial_quill',
      slug: 'quill-founder-ghostwriter',
      developerId: dev4,
      name: 'Quill Editorial',
      shortDescription:
        'Transforms voice memos, call transcripts, and changelogs into crisp founder newsletters and release notes.',
      overview:
        'Quill Editorial learns your actual writing voice from past essays and memos—never generic buzzwords—and turns messy voice notes or engineering changelogs into publish-ready posts.',
      problemsSolved:
        'Helps busy builders ship consistent changelogs, docs, and newsletters without sounding robotic.',
      useCases: [
        'Voice-note-to-newsletter pipeline',
        'Git-commit-to-customer release notes',
        'Interview transcript repurposing',
      ],
      category: 'Content Creation',
      avatarStyle: 'bot-paper',
      accentColor: 'paper-white',
      capabilities: ['Style Matching', 'Transcript Editing', 'Changelog Summaries', 'Fact Grounding'],
      tasksCompleted: [
        'Produced 40+ weekly product changelogs',
      ],
      tools: ['Whisper', 'Markdown', 'GitHub Releases', 'Notion'],
      pricingModel: 'fixed',
      startingPrice: 2999,
      deliveryEstimate: '2 days',
      availability: 'available',
      demoUrl: '',
      githubUrl: '',
      videoUrl: '',
      featured: 0,
      daysAgo: 1,
    },
  ];

  const insertTaskSql = `
    INSERT OR IGNORE INTO tasks (
      id, client_id, title, description, category, expected_deliverables,
      budget_range, desired_deadline, required_skills_json, reference_links_json,
      contact_preference, contact_handle, status, is_demo, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const demoTasks = [
    {
      id: 'task_demo_1',
      clientId: client1,
      title: 'Weekly competitor pricing & changelog monitor for 12 design tools',
      description:
        'We want an automated agent that checks 12 competitor websites and changelogs every Monday morning, spots pricing or feature changes, and writes a crisp summary page in our Notion workspace.',
      category: 'Research',
      expectedDeliverables:
        'Working agent workflow + Notion template + brief walkthrough video showing how to add new URLs.',
      budgetRange: '₹5,000 - ₹10,000 fixed',
      desiredDeadline: 'Within 10 days',
      requiredSkills: ['Web Scraping', 'Notion API', 'Scheduled Workflows'],
      referenceLinks: ['https://notion.so'],
      contactPreference: 'Platform Inquiry',
      contactHandle: 'Reply via AgentPaper dashboard',
      daysAgo: 4,
    },
    {
      id: 'task_demo_2',
      clientId: client1,
      title: 'Customer support draft assistant grounded in our Markdown help docs',
      description:
        'Looking for an AI agent that reads our 60 Markdown documentation pages and prepares accurate draft replies for incoming email inquiries, highlighting whenever a question is not covered in docs.',
      category: 'Customer Support',
      expectedDeliverables:
        'Deployed helper script or webhook integration, prompt/eval test cases, and escalation rules.',
      budgetRange: '₹8,000 - ₹15,000',
      desiredDeadline: '2 weeks',
      requiredSkills: ['RAG', 'Markdown Indexing', 'Email Integration'],
      referenceLinks: [],
      contactPreference: 'Email',
      contactHandle: 'north-ops@agentpaper-demo.example',
      daysAgo: 3,
    },
    {
      id: 'task_demo_3',
      clientId: client1,
      title: 'Convert raw founder Loom demos into clean 45-second social clips',
      description:
        'We record 3-5 minute product walkthroughs every week and need an agent pipeline that trims pauses, adds clean dark-on-light captions matching our palette, and exports 9:16 MP4 files.',
      category: 'Video Editing',
      expectedDeliverables:
        'Automated CLI or web runner + styled caption preset + sample output clip.',
      budgetRange: '₹4,500 - ₹9,000',
      desiredDeadline: 'Flexible',
      requiredSkills: ['FFmpeg', 'Whisper', 'Subtitles'],
      referenceLinks: [],
      contactPreference: 'Platform Inquiry',
      contactHandle: 'Message via AgentPaper',
      daysAgo: 2,
    },
    {
      id: 'task_demo_4',
      clientId: client1,
      title: 'Clean and deduplicate 18,000 messy supplier rows into a single table',
      description:
        'We have 6 regional spreadsheets with inconsistent company names, currencies, and phone formats. Need an agent script that normalizes, deduplicates, and flags uncertain merges for human check.',
      category: 'Data Analysis',
      expectedDeliverables:
        'Cleaned CSV + reusable script/agent so we can re-run it quarterly.',
      budgetRange: '₹3,500 - ₹7,500',
      desiredDeadline: '5 days',
      requiredSkills: ['Python', 'Data Cleaning', 'Fuzzy Matching'],
      referenceLinks: [],
      contactPreference: 'Platform Inquiry',
      contactHandle: 'Reply via AgentPaper',
      daysAgo: 1,
    },
  ];

  const insertSubSql = `
    INSERT OR IGNORE INTO developer_subscriptions (
      developer_id, plan, status, start_date, expiry_date, agent_listing_limit, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `;
  const future30 = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();

  const insertFeatSql = `
    INSERT OR IGNORE INTO featured_agents (
      id, developer_id, agent_id, placement_type, status, start_date, expiry_date,
      payment_request_id, is_plan_included, created_at
    ) VALUES (?, ?, ?, 'featured', 'active', ?, ?, NULL, ?, ?)
  `;
  const future7 = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();

  await db.transaction(async (tx) => {
    for (const u of demoUsers) {
      await tx.run(insertUserSql, ...u);
    }
    for (const a of demoAgents) {
      await tx.run(
        insertAgentSql,
        a.id,
        a.slug,
        a.developerId,
        a.name,
        a.shortDescription,
        a.overview,
        a.problemsSolved,
        JSON.stringify(a.useCases),
        a.category,
        a.avatarStyle,
        a.accentColor,
        JSON.stringify(a.capabilities),
        JSON.stringify(a.tasksCompleted),
        JSON.stringify(a.tools),
        a.pricingModel,
        a.startingPrice,
        'INR',
        a.deliveryEstimate,
        a.availability,
        a.demoUrl,
        a.githubUrl,
        a.videoUrl,
        JSON.stringify([]),
        JSON.stringify({}),
        'published',
        a.featured,
        1,
        iso(a.daysAgo),
        iso(a.daysAgo)
      );
    }
    for (const t of demoTasks) {
      await tx.run(
        insertTaskSql,
        t.id,
        t.clientId,
        t.title,
        t.description,
        t.category,
        t.expectedDeliverables,
        t.budgetRange,
        t.desiredDeadline,
        JSON.stringify(t.requiredSkills),
        JSON.stringify(t.referenceLinks),
        t.contactPreference,
        t.contactHandle,
        'open',
        1,
        iso(t.daysAgo),
        iso(t.daysAgo)
      );
    }
    await tx.run(insertSubSql, dev1, 'premium', 'active', iso(2), future30, 30, iso(2), iso(2));
    await tx.run(insertSubSql, dev2, 'free', 'active', iso(18), null, 3, iso(18), iso(18));
    await tx.run(insertSubSql, dev3, 'free', 'active', iso(15), null, 3, iso(15), iso(15));
    await tx.run(insertSubSql, dev4, 'free', 'active', iso(11), null, 3, iso(11), iso(11));

    await tx.run(insertFeatSql, 'feat_demo_1', dev1, 'agent_scout_research', iso(1), future7, 1, iso(1));
    await tx.run(insertFeatSql, 'feat_demo_2', dev2, 'agent_pr_steward', iso(1), future7, 0, iso(1));
    await tx.run(insertFeatSql, 'feat_demo_3', dev3, 'agent_clipcraft_video', iso(1), future7, 0, iso(1));
    await tx.run(insertFeatSql, 'feat_demo_4', dev1, 'agent_flowdesk_ops', iso(1), future7, 0, iso(1));
  });

  seeded = true;
}

export function resetSeedFlagForTests(): void {
  seeded = false;
  seedPromise = null;
}

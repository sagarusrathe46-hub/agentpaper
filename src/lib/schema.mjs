export const SCHEMA_DDL = `
  CREATE TABLE IF NOT EXISTS schema_migrations (
    version INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    applied_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    avatar_url TEXT NOT NULL DEFAULT '',
    bio TEXT NOT NULL DEFAULT '',
    roles_json TEXT NOT NULL DEFAULT '["client"]',
    active_role TEXT NOT NULL DEFAULT 'client',
    is_admin INTEGER NOT NULL DEFAULT 0,
    skills_json TEXT NOT NULL DEFAULT '[]',
    portfolio_links_json TEXT NOT NULL DEFAULT '[]',
    social_links_json TEXT NOT NULL DEFAULT '{}',
    availability TEXT NOT NULL DEFAULT 'available',
    contact_info_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

  CREATE TABLE IF NOT EXISTS password_resets (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    used_at TEXT,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_password_resets_hash ON password_resets(token_hash);

  CREATE TABLE IF NOT EXISTS agents (
    id TEXT PRIMARY KEY,
    slug TEXT UNIQUE NOT NULL,
    developer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    short_description TEXT NOT NULL,
    overview TEXT NOT NULL,
    problems_solved TEXT NOT NULL DEFAULT '',
    use_cases_json TEXT NOT NULL DEFAULT '[]',
    category TEXT NOT NULL,
    avatar_style TEXT NOT NULL DEFAULT 'bot-blue',
    accent_color TEXT NOT NULL DEFAULT 'soft-blue',
    capabilities_json TEXT NOT NULL DEFAULT '[]',
    tasks_completed_json TEXT NOT NULL DEFAULT '[]',
    tools_json TEXT NOT NULL DEFAULT '[]',
    pricing_model TEXT NOT NULL,
    starting_price INTEGER,
    currency TEXT NOT NULL DEFAULT 'INR',
    delivery_estimate TEXT NOT NULL DEFAULT '3-5 days',
    availability TEXT NOT NULL DEFAULT 'available',
    demo_url TEXT NOT NULL DEFAULT '',
    github_url TEXT NOT NULL DEFAULT '',
    video_url TEXT NOT NULL DEFAULT '',
    screenshots_json TEXT NOT NULL DEFAULT '[]',
    contact_overrides_json TEXT NOT NULL DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'published',
    featured INTEGER NOT NULL DEFAULT 0,
    promoted INTEGER NOT NULL DEFAULT 0,
    views_count INTEGER NOT NULL DEFAULT 0,
    is_demo INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_agents_dev ON agents(developer_id);
  CREATE INDEX IF NOT EXISTS idx_agents_category ON agents(category);
  CREATE INDEX IF NOT EXISTS idx_agents_status ON agents(status);

  CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY,
    agent_id TEXT NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
    author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
    comment TEXT NOT NULL,
    verified_account INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    UNIQUE(agent_id, author_id)
  );

  CREATE INDEX IF NOT EXISTS idx_reviews_agent ON reviews(agent_id);

  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    client_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    expected_deliverables TEXT NOT NULL,
    budget_range TEXT NOT NULL DEFAULT '',
    desired_deadline TEXT NOT NULL DEFAULT '',
    required_skills_json TEXT NOT NULL DEFAULT '[]',
    reference_links_json TEXT NOT NULL DEFAULT '[]',
    contact_preference TEXT NOT NULL,
    contact_handle TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'open',
    is_demo INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_tasks_client ON tasks(client_id);
  CREATE INDEX IF NOT EXISTS idx_tasks_category ON tasks(category);

  CREATE TABLE IF NOT EXISTS proposals (
    id TEXT PRIMARY KEY,
    task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    developer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    agent_id TEXT REFERENCES agents(id) ON DELETE SET NULL,
    proposed_solution TEXT NOT NULL,
    estimated_delivery TEXT NOT NULL,
    proposed_price TEXT NOT NULL,
    contact_details TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'submitted',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_proposals_task ON proposals(task_id);
  CREATE INDEX IF NOT EXISTS idx_proposals_dev ON proposals(developer_id);

  CREATE TABLE IF NOT EXISTS inquiries (
    id TEXT PRIMARY KEY,
    agent_id TEXT NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
    client_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    developer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    client_contact TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'sent',
    developer_note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_inquiries_dev ON inquiries(developer_id);
  CREATE INDEX IF NOT EXISTS idx_inquiries_client ON inquiries(client_id);

  CREATE TABLE IF NOT EXISTS saved_agents (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    agent_id TEXT NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL,
    PRIMARY KEY (user_id, agent_id)
  );

  CREATE TABLE IF NOT EXISTS developer_subscriptions (
    developer_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    plan TEXT NOT NULL DEFAULT 'free',
    status TEXT NOT NULL DEFAULT 'active',
    start_date TEXT NOT NULL,
    expiry_date TEXT,
    agent_listing_limit INTEGER NOT NULL DEFAULT 3,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS payment_requests (
    id TEXT PRIMARY KEY,
    developer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    agent_id TEXT REFERENCES agents(id) ON DELETE SET NULL,
    payment_type TEXT NOT NULL,
    amount INTEGER NOT NULL,
    currency TEXT NOT NULL DEFAULT 'INR',
    transaction_reference TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL,
    reviewed_at TEXT,
    reviewed_by TEXT,
    rejection_reason TEXT NOT NULL DEFAULT ''
  );

  CREATE INDEX IF NOT EXISTS idx_payment_requests_dev ON payment_requests(developer_id);
  CREATE INDEX IF NOT EXISTS idx_payment_requests_status ON payment_requests(status);

  CREATE TABLE IF NOT EXISTS featured_agents (
    id TEXT PRIMARY KEY,
    developer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    agent_id TEXT NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
    placement_type TEXT NOT NULL DEFAULT 'featured',
    status TEXT NOT NULL DEFAULT 'pending',
    start_date TEXT,
    expiry_date TEXT,
    payment_request_id TEXT REFERENCES payment_requests(id) ON DELETE SET NULL,
    is_plan_included INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_featured_agents_dev ON featured_agents(developer_id);
  CREATE INDEX IF NOT EXISTS idx_featured_agents_agent ON featured_agents(agent_id);
  CREATE INDEX IF NOT EXISTS idx_featured_agents_status ON featured_agents(status);

  CREATE TABLE IF NOT EXISTS platform_payment_settings (
    id INTEGER PRIMARY KEY CHECK(id = 1),
    upi_id TEXT NOT NULL DEFAULT 'agentpaper@upi',
    qr_image_url TEXT NOT NULL DEFAULT '',
    payment_instructions TEXT NOT NULL DEFAULT 'Scan the UPI QR code or copy the UPI ID above, complete the exact INR payment in any UPI app (GPay, PhonePe, Paytm, BHIM), and submit your 12-digit UTR / transaction reference below. Activation happens manually after admin verification.',
    premium_price INTEGER NOT NULL DEFAULT 199,
    featured_price INTEGER NOT NULL DEFAULT 49,
    promotion_price INTEGER NOT NULL DEFAULT 99,
    subscription_duration INTEGER NOT NULL DEFAULT 30,
    featured_duration INTEGER NOT NULL DEFAULT 7,
    updated_at TEXT NOT NULL
  );
`;

export const DEFAULT_SETTINGS_SQL = `
  INSERT OR IGNORE INTO platform_payment_settings (
    id, upi_id, qr_image_url, payment_instructions,
    premium_price, featured_price, promotion_price,
    subscription_duration, featured_duration, updated_at
  ) VALUES (
    1,
    'agentpaper@upi',
    '',
    'Scan the UPI QR code or copy the UPI ID, pay the exact amount in INR using any UPI app, and submit your UTR / UPI transaction reference. Activation takes place after manual admin verification.',
    199, 49, 99, 30, 7, ?
  )
`;

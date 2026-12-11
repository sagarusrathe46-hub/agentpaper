import { getSessionUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { listPublishedAgents } from '@/lib/marketplace';
import { AgentsExplorer } from '@/components/AgentsExplorer';

export const dynamic = 'force-dynamic';

export default async function AgentsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const params = await searchParams;
  const category = params.category || 'All';
  const q = params.q || '';

  const agents = listPublishedAgents({
    category: category !== 'All' ? category : undefined,
    q: q || undefined,
    sort: 'featured',
  });

  const user = await getSessionUser();
  let savedAgentIds: string[] = [];
  if (user) {
    const rows = getDb()
      .prepare('SELECT agent_id FROM saved_agents WHERE user_id = ?')
      .all(user.id) as Array<{ agent_id: string }>;
    savedAgentIds = rows.map((r) => r.agent_id);
  }

  return (
    <AgentsExplorer
      initialAgents={agents}
      initialCategory={category}
      initialQuery={q}
      savedAgentIds={savedAgentIds}
    />
  );
}

import { getSessionUser } from '@/lib/auth';
import { listDeveloperAgents, listTasks } from '@/lib/marketplace';
import { WorkMarketplaceClient } from '@/components/WorkMarketplaceClient';

export const dynamic = 'force-dynamic';

export default async function WorkPage() {
  const [tasks, user] = await Promise.all([listTasks(), getSessionUser()]);
  const myAgents = user ? await listDeveloperAgents(user.id) : [];

  return <WorkMarketplaceClient initialTasks={tasks} myAgents={myAgents} />;
}

import { getSessionUser } from '@/lib/auth';
import { listDeveloperAgents, listTasks } from '@/lib/marketplace';
import { WorkMarketplaceClient } from '@/components/WorkMarketplaceClient';

export const dynamic = 'force-dynamic';

export default async function WorkPage() {
  const tasks = listTasks();
  const user = await getSessionUser();
  const myAgents = user ? listDeveloperAgents(user.id) : [];

  return <WorkMarketplaceClient initialTasks={tasks} myAgents={myAgents} />;
}

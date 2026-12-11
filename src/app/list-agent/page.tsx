import { getSessionUser } from '@/lib/auth';
import { getAgentRawForOwner } from '@/lib/marketplace';
import { AgentWizardClient, type InitialAgentDraft } from '@/components/AgentWizardClient';

export const dynamic = 'force-dynamic';

export default async function ListAgentPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const params = await searchParams;
  const user = await getSessionUser();

  let existingAgent: InitialAgentDraft | null = null;
  if (user && params.edit) {
    existingAgent = getAgentRawForOwner(params.edit, user.id) as InitialAgentDraft | null;
  }

  return <AgentWizardClient existingAgent={existingAgent} />;
}

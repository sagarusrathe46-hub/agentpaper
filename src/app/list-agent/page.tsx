import { getSessionUser } from '@/lib/auth';
import { getAgentRawForOwner } from '@/lib/marketplace';
import { getDeveloperPublishingAllowance } from '@/lib/monetization';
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
    existingAgent = (await getAgentRawForOwner(params.edit, user.id)) as InitialAgentDraft | null;
  }

  const allowance = user ? await getDeveloperPublishingAllowance(user.id) : null;

  return <AgentWizardClient existingAgent={existingAgent} allowance={allowance} />;
}

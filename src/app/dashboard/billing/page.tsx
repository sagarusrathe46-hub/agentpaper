import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { listDeveloperAgents } from '@/lib/marketplace';
import {
  getDeveloperPublishingAllowance,
  getPlatformPaymentSettings,
  listDeveloperFeaturedPlacements,
  listDeveloperPayments,
} from '@/lib/monetization';
import { DeveloperBillingClient } from '@/components/DeveloperBillingClient';

export const dynamic = 'force-dynamic';

export default async function DeveloperBillingPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect('/login?next=/dashboard/billing');
  }

  const [subscription, settings, payments, placements, agents] = await Promise.all([
    getDeveloperPublishingAllowance(user.id),
    getPlatformPaymentSettings(),
    listDeveloperPayments(user.id),
    listDeveloperFeaturedPlacements(user.id),
    listDeveloperAgents(user.id),
  ]);

  return (
    <DeveloperBillingClient
      initialSubscription={subscription}
      initialSettings={settings}
      initialPayments={payments}
      initialPlacements={placements}
      agents={agents}
    />
  );
}

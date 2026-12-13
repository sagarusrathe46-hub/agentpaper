import { notFound } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { getAgentDetail } from '@/lib/marketplace';
import { AgentDetailClient } from '@/components/AgentDetailClient';

export const dynamic = 'force-dynamic';

export default async function AgentDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await getSessionUser();
  const detail = await getAgentDetail(slug, user?.id ?? null);

  if (!detail) {
    notFound();
  }

  return (
    <AgentDetailClient
      agent={detail.agent}
      developer={detail.developer}
      initialReviews={detail.reviews}
      initialSaved={detail.isSaved}
    />
  );
}

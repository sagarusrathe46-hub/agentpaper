import { HeroSection } from '@/components/HeroSection';
import { HomepageSections } from '@/components/HomepageSections';
import { getMarketplaceStats, listPublishedAgents } from '@/lib/marketplace';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [stats, featuredAgents] = await Promise.all([
    getMarketplaceStats(),
    listPublishedAgents({ sort: 'featured' }),
  ]);

  return (
    <div>
      <HeroSection />
      <HomepageSections stats={stats} featuredAgents={featuredAgents} />
    </div>
  );
}

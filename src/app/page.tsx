import { HeroSection } from '@/components/HeroSection';
import { HomepageSections } from '@/components/HomepageSections';
import { getMarketplaceStats, listPublishedAgents } from '@/lib/marketplace';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const stats = getMarketplaceStats();
  const featuredAgents = listPublishedAgents({ sort: 'featured' });

  return (
    <div>
      <HeroSection />
      <HomepageSections stats={stats} featuredAgents={featuredAgents} />
    </div>
  );
}

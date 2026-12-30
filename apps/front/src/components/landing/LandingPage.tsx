import { INDEXED_PAGES, SITE_URL } from '../../seo/indexed-pages';
import { PageMain } from '../common/PageMain';
import { FAQSection } from './FAQSection';
import { HeroSection } from './HeroSection';
import { ClosingSection, LandingFooter } from './LandingFooter';
import { LandingNav } from './LandingNav';
import { OccasionsSection } from './OccasionsSection';
import { StructuredData } from './StructuredData';

export const LandingPage = () => (
  <div className="min-h-screen bg-background text-foreground">
    {/* The name to show above the address in the results */}
    <StructuredData
      data={{ '@type': 'WebSite', name: 'Wishlist', alternateName: ['Wishlist App', 'wishlistapp.fr'], url: SITE_URL }}
    />
    <StructuredData
      data={{
        '@type': 'WebApplication',
        name: 'Wishlist',
        url: SITE_URL,
        description: INDEXED_PAGES['/'].description,
        applicationCategory: 'LifestyleApplication',
        operatingSystem: 'Web',
        inLanguage: 'fr',
        offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' },
      }}
    />
    <LandingNav />
    <PageMain>
      <HeroSection />
      <OccasionsSection />
      <FAQSection />
      <ClosingSection />
    </PageMain>
    <LandingFooter withOccasions />
  </div>
);

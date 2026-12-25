import { PageMain } from '../common/PageMain';
import { FAQSection } from './FAQSection';
import { HeroSection } from './HeroSection';
import { ClosingSection, LandingFooter } from './LandingFooter';
import { LandingNav } from './LandingNav';
import { OccasionsSection } from './OccasionsSection';

export const LandingPage = () => (
  <div className="min-h-screen bg-background text-foreground">
    <LandingNav />
    <PageMain>
      <HeroSection />
      <OccasionsSection />
      <FAQSection />
      <ClosingSection />
    </PageMain>
    <LandingFooter />
  </div>
);

import { FAQSection } from './FAQSection';
import { HeroSection } from './HeroSection';
import { ClosingSection, LandingFooter } from './LandingFooter';
import { LandingNav } from './LandingNav';
import { OccasionsSection } from './OccasionsSection';

export const LandingPage = () => (
  <div className="min-h-screen bg-background text-foreground">
    <LandingNav />
    <main>
      <HeroSection />
      <OccasionsSection />
      <FAQSection />
      <ClosingSection />
    </main>
    <LandingFooter />
  </div>
);

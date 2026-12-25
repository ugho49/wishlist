import { Genie } from '../common/Genie';
import { LEGAL_LINK, LegalLinks } from '../legal/LegalLinks';
import { SignUpButton } from './SignUpButton';

const CONTACT_EMAIL = 'contact@wishlistapp.fr';

export const ClosingSection = () => (
  <section className="flex flex-col items-center px-4 pt-4 pb-16 text-center md:pb-24">
    <Genie variant="wishlist" size={128} />
    <h2 className="mt-5 text-3xl md:text-4xl">Alors, on fait un vœu&nbsp;?</h2>
    <SignUpButton className="mt-6" />
  </section>
);

export const LandingFooter = () => (
  <footer className="border-t px-4 py-4">
    <LegalLinks label="Liens du pied de page" className="mx-auto max-w-5xl">
      <a href={`mailto:${CONTACT_EMAIL}`} className={LEGAL_LINK}>
        Contact
      </a>
      <span>© {new Date().getFullYear()} Wishlist</span>
    </LegalLinks>
  </footer>
);

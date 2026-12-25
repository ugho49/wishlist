import { Link } from '@tanstack/react-router';

import { Genie } from '../common/Genie';
import { SignUpButton } from './SignUpButton';

const CONTACT_EMAIL = 'contact@wishlistapp.fr';
const FOOTER_LINK =
  'inline-flex min-h-11 items-center hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring';

export const ClosingSection = () => (
  <section className="flex flex-col items-center px-4 pt-4 pb-16 text-center md:pb-24">
    <Genie variant="wishlist" size={128} />
    <h2 className="mt-5 text-3xl md:text-4xl">Alors, on fait un vœu&nbsp;?</h2>
    <SignUpButton className="mt-6" />
  </section>
);

export const LandingFooter = () => (
  <footer className="border-t px-4 py-4 text-sm text-muted-foreground">
    <nav
      aria-label="Liens du pied de page"
      className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-6"
    >
      <Link to="/privacy" className={FOOTER_LINK}>
        Confidentialité
      </Link>
      <Link to="/terms" className={FOOTER_LINK}>
        Conditions
      </Link>
      <a href={`mailto:${CONTACT_EMAIL}`} className={FOOTER_LINK}>
        Contact
      </a>
      <span>© {new Date().getFullYear()} Wishlist</span>
    </nav>
  </footer>
);

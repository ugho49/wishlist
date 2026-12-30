import { Link } from '@tanstack/react-router';

import { Genie } from '../common/Genie';
import { LEGAL_LINK, LegalLinks } from '../legal/LegalLinks';
import { OCCASION_LINKS, OCCASION_PATHS } from './occasions/occasion-links';
import { SignUpButton } from './SignUpButton';

const CONTACT_EMAIL = 'contact@wishlistapp.fr';

export const ClosingSection = () => (
  <section className="flex flex-col items-center px-4 pt-4 pb-16 text-center md:pb-24">
    <Genie variant="wishlist" size={128} />
    <h2 className="mt-5 text-3xl md:text-4xl">Alors, on fait un vœu&nbsp;?</h2>
    <SignUpButton className="mt-6" />
  </section>
);

type LandingFooterProps = {
  /** The links to the page of each occasion, where nothing else in the page leads to all of them. */
  withOccasions?: boolean;
};

export const LandingFooter = ({ withOccasions = false }: LandingFooterProps) => (
  <footer className="border-t px-4 py-4">
    {withOccasions ? (
      <nav
        aria-label="Occasions"
        className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-6 text-sm max-sm:mb-2 max-sm:border-b max-sm:pb-2"
      >
        {OCCASION_PATHS.map(path => (
          <Link key={path} to={path} className={LEGAL_LINK}>
            {OCCASION_LINKS[path].label}
          </Link>
        ))}
      </nav>
    ) : null}
    <LegalLinks label="Liens du pied de page" className="mx-auto max-w-5xl">
      <a href={`mailto:${CONTACT_EMAIL}`} className={LEGAL_LINK}>
        Contact
      </a>
      <span>© {new Date().getFullYear()} Wishlist</span>
    </LegalLinks>
  </footer>
);

import type { ReactNode } from 'react';
import type { FaqItem } from '../Faq';
import type { Screenshot } from '../landing-screens';
import type { OccasionPath } from './occasion-links';

import { Link } from '@tanstack/react-router';
import { ChevronRight } from 'lucide-react';

import { SITE_URL } from '../../../seo/indexed-pages';
import { cn } from '../../../utils/cn';
import { Card } from '../../common/Card';
import { Genie, type GenieVariant } from '../../common/Genie';
import { PageMain } from '../../common/PageMain';
import { Button } from '../../ui/button';
import { AppScreen } from '../AppScreen';
import { Faq } from '../Faq';
import { LandingFooter } from '../LandingFooter';
import { LandingNav } from '../LandingNav';
import { StructuredData } from '../StructuredData';
import { OCCASION_LINKS, OCCASION_PATHS } from './occasion-links';

type TextBlock = { title: string; text: string };

export type OccasionPageProps = {
  path: OccasionPath;
  title: string;
  intro: string;
  /** The link to the form that starts it, the only one asked for on the page. */
  action: ReactNode;
  screen: Screenshot;
  screenAlt: string;
  /** What to do, in order. */
  steps: TextBlock[];
  /** What the app does for this occasion. */
  features: { title: string; items: TextBlock[] };
  /** Advice that helps with or without the app. */
  guide: { title: string; intro: string; items: TextBlock[] };
  faq: FaqItem[];
  genie: GenieVariant;
  closing: string;
};

const TextGrid = ({ items, className }: { items: TextBlock[]; className?: string }) => (
  <ul className={cn('mt-8 grid gap-x-12 gap-y-8 sm:grid-cols-2 md:mt-12', className)}>
    {items.map(({ title, text }) => (
      <li key={title}>
        <h3 className="text-lg">{title}</h3>
        <p className="mt-1.5 text-pretty text-muted-foreground">{text}</p>
      </li>
    ))}
  </ul>
);

const OtherOccasions = ({ current }: { current: OccasionPath }) => (
  <section aria-labelledby="others-title" className="border-t bg-card py-16 md:py-24">
    <div className="mx-auto max-w-5xl px-4">
      <h2 id="others-title" className="text-3xl">
        Pour une autre occasion
      </h2>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 md:grid-cols-4">
        {OCCASION_PATHS.filter(path => path !== current).map(path => {
          const { label, icon: Icon, tint } = OCCASION_LINKS[path];
          return (
            <li key={path}>
              <Card asChild interactive className="flex items-center gap-3 p-3.5 md:p-3.5">
                <Link to={path}>
                  <span aria-hidden className={cn('grid size-9 shrink-0 place-items-center rounded-full', tint)}>
                    <Icon className="size-4.5" />
                  </span>
                  <span className="font-medium">{label}</span>
                  <ChevronRight aria-hidden className="ml-auto size-4 shrink-0 text-muted-foreground md:hidden" />
                </Link>
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  </section>
);

/** What Wishlist does for one occasion, for the people who search for it. The texts only promise what the app does. */
export const OccasionPage = ({
  path,
  title,
  intro,
  action,
  screen,
  screenAlt,
  steps,
  features,
  guide,
  faq,
  genie,
  closing,
}: OccasionPageProps) => {
  const { label, icon: Icon, tint } = OCCASION_LINKS[path];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <StructuredData
        data={{
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Accueil', item: `${SITE_URL}/` },
            { '@type': 'ListItem', position: 2, name: label, item: `${SITE_URL}${path}` },
          ],
        }}
      />
      <LandingNav />
      <PageMain>
        <section className="mx-auto max-w-5xl px-4 pt-8 md:grid md:grid-cols-[3fr_2fr] md:items-center md:gap-16 md:pt-12">
          <div className="md:pb-12">
            <p className="flex items-center gap-2.5 font-medium text-muted-foreground text-sm">
              <span aria-hidden className={cn('grid size-9 place-items-center rounded-full', tint)}>
                <Icon className="size-4.5" />
              </span>
              {label}
            </p>
            <h1 className="mt-4 text-balance text-4xl leading-tight md:text-5xl md:leading-[1.15]">{title}</h1>
            <p className="mt-4 max-w-xl text-pretty text-lg text-muted-foreground">{intro}</p>
            <Button asChild size="lg" className="mt-7 w-full sm:w-auto">
              {action}
            </Button>
            <p className="mt-3 text-muted-foreground text-sm max-sm:text-center">Gratuit et sans publicité.</p>
          </div>
          {/* The bottom of the section cuts the screen */}
          <div className="mt-10 h-110 overflow-hidden px-1 pt-1 md:mt-0 md:h-140">
            <AppScreen phone={screen} alt={screenAlt} priority className="mx-auto max-w-72" />
          </div>
        </section>

        <section aria-labelledby="steps-title" className="border-y bg-card py-16 md:py-24">
          <div className="mx-auto max-w-5xl px-4">
            <h2 id="steps-title" className="text-3xl md:text-4xl">
              Comment ça marche
            </h2>
            <ol className="mt-8 grid gap-8 md:mt-12 md:grid-cols-3 md:gap-12">
              {steps.map((step, index) => (
                <li key={step.title} className="flex gap-4 md:flex-col">
                  <span
                    aria-hidden
                    className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary font-heading font-semibold text-lg text-primary"
                  >
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="text-lg">{step.title}</h3>
                    <p className="mt-1.5 text-pretty text-muted-foreground">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="features-title" className="mx-auto max-w-5xl px-4 py-16 md:py-24">
          <h2 id="features-title" className="text-balance text-3xl md:text-4xl">
            {features.title}
          </h2>
          <TextGrid items={features.items} />
        </section>

        <section aria-labelledby="guide-title" className="border-y bg-card py-16 md:py-24">
          <div className="mx-auto max-w-5xl px-4">
            <h2 id="guide-title" className="text-balance text-3xl md:text-4xl">
              {guide.title}
            </h2>
            <p className="mt-4 max-w-2xl text-pretty text-lg text-muted-foreground">{guide.intro}</p>
            <TextGrid items={guide.items} className="md:grid-cols-3" />
          </div>
        </section>

        <Faq title="Bon à savoir" items={faq} />

        <section className="flex flex-col items-center px-4 pb-16 text-center md:pb-24">
          <Genie variant={genie} size={128} />
          <h2 className="mt-5 text-balance text-3xl md:text-4xl">{closing}</h2>
          <Button asChild size="lg" className="mt-6 w-full sm:w-auto">
            {action}
          </Button>
        </section>

        <OtherOccasions current={path} />
      </PageMain>
      <LandingFooter />
    </div>
  );
};

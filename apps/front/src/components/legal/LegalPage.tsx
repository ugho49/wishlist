import type { PropsWithChildren } from 'react';

import { Link } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';

import { Card } from '../common/Card';
import { PageMain } from '../common/PageMain';
import { TextLink } from '../common/RouterLink';
import { Button } from '../ui/button';

const CONTACT_EMAIL = 'contact@wishlistapp.fr';

type LegalPageProps = PropsWithChildren<{
  title: string;
  updatedAt: string;
}>;

export const LegalPage = ({ title, updatedAt, children }: LegalPageProps) => (
  <PageMain className="mx-auto max-w-3xl px-4 pt-3 pb-12 md:pt-8 md:pb-16">
    <Button asChild variant="ghost" className="-ml-3 mb-2 px-3">
      <Link to="/">
        <ArrowLeft />
        Retour à l'accueil
      </Link>
    </Button>

    <Card className="p-5 leading-relaxed md:p-10">
      <h1 className="text-balance text-3xl leading-tight md:text-4xl">{title}</h1>
      <p className="mt-2 mb-6 border-b pb-6 text-muted-foreground text-sm">Dernière mise à jour : {updatedAt}</p>
      {children}
    </Card>
  </PageMain>
);

export const LegalSection = ({ title, children }: PropsWithChildren<{ title: string }>) => (
  <section className="mt-8 flex flex-col gap-3 [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-1.5 [&_ul]:pl-5 [&_ul]:marker:text-primary">
    <h2 className="text-xl leading-snug">{title}</h2>
    {children}
  </section>
);

export const LegalContactLink = () => <TextLink href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</TextLink>;

export const LegalContact = ({ children }: PropsWithChildren) => (
  <section className="mt-8 rounded-2xl bg-muted p-5">
    <h2 className="mb-2 text-xl leading-snug">Contact</h2>
    <p>
      {children} <LegalContactLink />.
    </p>
  </section>
);

import type { ReactNode } from 'react';

import { useCanGoBack, useNavigate, useRouter } from '@tanstack/react-router';
import { ArrowLeft, Heart } from 'lucide-react';
import { useId } from 'react';

import { usePartnerProgramQuery } from '../../gql';
import { Button } from '../ui/button';
import { Switch } from '../ui/choice';
import { setPartnerLinksEnabled, usePartnerLinksEnabled } from './partner-preference';

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="flex flex-col gap-3 border-t pt-8">
    <h2 className="text-xl">{title}</h2>
    {children}
  </section>
);

const PartnerLinksSwitch = () => {
  const enabled = usePartnerLinksEnabled();
  const id = useId();

  return (
    <div className="mt-2 flex items-center justify-between gap-4 rounded-2xl border bg-card p-4">
      <label htmlFor={id} className="flex cursor-pointer flex-col gap-0.5">
        <span className="font-medium">Utiliser les liens partenaires</span>
        <span className="text-muted-foreground text-sm">Votre choix est gardé sur cet appareil.</span>
      </label>
      <Switch id={id} checked={enabled} onCheckedChange={setPartnerLinksEnabled} />
    </div>
  );
};

export const FundingPage = () => {
  const { data } = usePartnerProgramQuery();
  const router = useRouter();
  const navigate = useNavigate();
  const canGoBack = useCanGoBack();

  const program = data?.partnerProgram;

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col gap-8 px-5 pt-4 pb-16 leading-relaxed md:pt-12">
      <Button
        variant="ghost"
        size="sm"
        className="-ml-3 self-start"
        onClick={() => (canGoBack ? router.history.back() : navigate({ to: '/' }))}
      >
        <ArrowLeft /> Retour
      </Button>

      <header className="flex flex-col gap-3">
        <h1 className="text-balance text-3xl md:text-4xl">Comment Wishlist reste gratuit</h1>
        <p className="text-muted-foreground">
          Toutes les fonctions de Wishlist sont gratuites, pour vous comme pour vos invités. Il n'y a pas de publicité,
          et nous ne vendons pas vos données.
        </p>
      </header>

      {program?.isActive && (
        <Section title="Les liens partenaires">
          <p>
            Quand vous ouvrez un souhait sur Amazon depuis Wishlist, le lien indique que vous venez de chez nous. Si
            vous achetez, Amazon peut nous verser une petite commission. Le prix ne change pas pour vous.
          </p>
          <p>Le lien ne dit à Amazon ni qui vous êtes, ni à qui le cadeau est destiné.</p>
          <PartnerLinksSwitch />
          <p className="text-muted-foreground text-sm">
            En tant que Partenaire Amazon, Wishlist réalise un bénéfice sur les achats remplissant les conditions
            requises.
          </p>
        </Section>
      )}

      {program?.tipUrl && (
        <Section title="Un coup de pouce">
          <p>
            Wishlist vous a rendu service ? Vous pouvez laisser un pourboire, du montant de votre choix. Cela ne
            débloque rien de plus : tout est déjà inclus.
          </p>
          <Button asChild variant="outline" className="self-start">
            <a href={program.tipUrl} target="_blank" rel="noopener noreferrer">
              <Heart /> Laisser un pourboire
            </a>
          </Button>
        </Section>
      )}
    </main>
  );
};

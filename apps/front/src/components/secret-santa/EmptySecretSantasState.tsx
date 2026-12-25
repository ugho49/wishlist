import { Link } from '@tanstack/react-router';
import { Plus } from 'lucide-react';

import { Genie } from '../common/Genie';
import { Button } from '../ui/button';

const STEPS = ['Donnez un nom et une date', 'Envoyez le lien à votre groupe', 'Lancez le tirage au sort'];

export const EmptySecretSantasState = () => (
  <div className="mx-auto flex max-w-md animate-fade-in-up flex-col items-center gap-5 pt-6 text-center">
    <Genie variant="santa" size={150} floating grounded />
    <div>
      <h1 className="text-2xl">Organisez votre Secret Santa</h1>
      <p className="mt-1 text-muted-foreground">Entre amis, en famille ou au bureau, en trois étapes.</p>
    </div>
    <ol className="flex w-full flex-col gap-2 text-left">
      {STEPS.map((step, index) => (
        <li key={step} className="flex items-center gap-3 rounded-xl bg-muted px-4 py-3 text-sm">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground">
            {index + 1}
          </span>
          {step}
        </li>
      ))}
    </ol>
    <Button asChild size="lg" fullWidth>
      <Link to="/secret-santas/new">
        <Plus />
        Créer un Secret Santa
      </Link>
    </Button>
  </div>
);

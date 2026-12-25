import type { StartIntent } from './start-intents';

import { useNavigate } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';

import { useCurrentUser } from '../../hooks/useCurrentUser';
import { useStepFocus } from '../../hooks/useStepFocus';
import { Genie } from '../common/Genie';
import { Logo } from '../common/Logo';
import { PageMain } from '../common/PageMain';
import { Button } from '../ui/button';
import { StartIntentList } from './StartIntentList';
import { START_INTENTS } from './start-intents';
import { WelcomeProfileStep } from './WelcomeProfileStep';

/** `browse`: no idea yet, only having a look. */
type Choice = StartIntent | 'browse';

/** What new users see first: what they came for, a few words about them, and straight to it. */
export const WelcomePage = () => {
  const navigate = useNavigate();
  const [choice, setChoice] = useState<Choice>();
  const stepTitleRef = useStepFocus<HTMLHeadingElement>(choice ? 'profile' : 'intent');
  const firstName = useCurrentUser({ required: true })?.firstName;

  const choose = (next: Choice) => {
    setChoice(next);
    window.scrollTo({ top: 0 });
  };

  // Replaces the welcome page: going back must not start it again
  const leave = () =>
    choice && choice !== 'browse'
      ? void navigate({ ...START_INTENTS[choice].link, replace: true })
      : void navigate({ to: '/events', replace: true });

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="bg-brand text-brand-foreground">
        <div className="mx-auto flex h-14 w-full max-w-xl items-center px-4">
          <Logo variant="wordmark" tone="dark" height={26} />
        </div>
      </header>

      <PageMain
        key={choice ? 'profile' : 'intent'}
        className="mx-auto flex w-full max-w-xl flex-1 animate-fade-in-up flex-col px-4 pt-6 pb-6 sm:flex-none sm:pt-12"
      >
        {choice ? (
          <>
            <Button variant="link" className="mb-3 self-start" onClick={() => setChoice(undefined)}>
              <ArrowLeft />
              Retour
            </Button>
            <h1 ref={stepTitleRef} tabIndex={-1} className="text-2xl leading-tight outline-none sm:text-3xl">
              Faisons connaissance
            </h1>
            <p className="mt-1 mb-5 text-muted-foreground">Trois petites questions, toutes facultatives.</p>
            <WelcomeProfileStep
              action={choice === 'browse' ? 'Découvrir Wishlist' : START_INTENTS[choice].action}
              onDone={leave}
            />
          </>
        ) : (
          <>
            <div className="mb-6 flex items-center gap-4">
              <Genie variant="hello" size={96} floating eager />
              <div>
                <p className="text-muted-foreground">Bienvenue{firstName ? ` ${firstName}` : ''} !</p>
                <h1 ref={stepTitleRef} tabIndex={-1} className="text-2xl leading-tight outline-none sm:text-3xl">
                  Par quoi on commence ?
                </h1>
              </div>
            </div>
            <StartIntentList onSelect={choose} />
            <Button variant="ghost" className="mt-4 self-center" onClick={() => choose('browse')}>
              Je regarde d'abord
            </Button>
          </>
        )}
      </PageMain>
    </div>
  );
};

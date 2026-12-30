import { useState } from 'react';

import { cn } from '../../utils/cn';
import { Genie } from '../common/Genie';
import { SegmentedControl } from '../ui/toggle-group';
import { AppScreen } from './AppScreen';
import { SCREENS } from './landing-screens';
import { SignUpButton } from './SignUpButton';

const VIEWS = [
  {
    value: 'guest',
    label: 'Ce que voient les proches de Léa',
    shortLabel: 'Vue de ses proches',
    alt: 'La liste de Léa ouverte par Camille\u00a0: le casque et les lunettes de soleil sont réservés, la plante est encore à réserver.',
    screen: SCREENS.listOfGuest,
  },
  {
    value: 'owner',
    label: 'Ce que voit Léa',
    shortLabel: 'Vue de Léa',
    alt: 'La même liste ouverte par Léa\u00a0: ses souhaits, sans aucune réservation.',
    screen: SCREENS.listOfOwner,
  },
] as const;

type View = (typeof VIEWS)[number]['value'];

/**
 * The same list seen from both sides, which is the whole promise of the app. Side by side from
 * `md`; one side at a time on phones, with a switch.
 */
const TwoSidedList = () => {
  const [visibleView, setVisibleView] = useState<View>('guest');

  return (
    <div className="mx-auto mt-10 max-w-6xl md:mt-16 md:grid md:grid-cols-[3fr_1fr] md:items-end md:gap-8">
      <SegmentedControl
        aria-label="Point de vue sur la liste"
        fullWidth
        options={VIEWS.map(view => ({ value: view.value, label: view.shortLabel }))}
        value={visibleView}
        onChange={setVisibleView}
        className="mx-auto max-w-sm md:hidden [&>button]:h-11"
      />
      {VIEWS.map(({ value, label, alt, screen }) => (
        <section
          key={value}
          aria-label={label}
          // On phones, the bottom of the page section cuts the screen after its first wishes
          className={cn('max-md:h-138 max-md:overflow-hidden max-md:pt-18 md:block', value !== visibleView && 'hidden')}
        >
          <h2 className="hidden pb-4 text-lg md:block">{label}</h2>
          <div className="relative mx-auto max-w-72 md:max-w-none">
            <Genie
              variant="peek"
              size={72}
              eager
              className={cn('absolute right-10 bottom-[calc(100%-2px)]', value === 'owner' && 'md:hidden')}
            />
            <AppScreen {...screen} alt={alt} priority />
          </div>
        </section>
      ))}
    </div>
  );
};

export const HeroSection = () => (
  <section className="px-4 pt-10 text-center md:pt-20 md:pb-28">
    <h1 className="mx-auto max-w-3xl text-4xl leading-tight text-balance md:text-6xl md:leading-[1.1]">
      La liste de souhaits qui garde la surprise
    </h1>
    <p className="mx-auto mt-4 max-w-xl text-lg text-balance text-muted-foreground md:mt-6 md:text-xl">
      Partagez vos envies. Vos proches se répartissent les cadeaux, et vous n'en voyez rien.
    </p>
    <SignUpButton className="mt-8" />
    <TwoSidedList />
  </section>
);

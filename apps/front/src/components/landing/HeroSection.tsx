import { useState } from 'react';

import { cn } from '../../utils/cn';
import { Genie } from '../common/Genie';
import { SegmentedControl } from '../ui/toggle-group';
import { BIRTHDAY_WISHES, LIST_OWNER } from './landing-data';
import { SignUpButton } from './SignUpButton';
import { WishList } from './WishList';

const VIEWS = [
  { value: 'owner', label: `Ce que voit ${LIST_OWNER}`, shortLabel: `Vue de ${LIST_OWNER}` },
  { value: 'guest', label: 'Ce que voient ses proches', shortLabel: 'Vue de ses proches' },
] as const;

type View = (typeof VIEWS)[number]['value'];

/**
 * The same list seen from both sides, which is the whole promise of the app. Side by side from
 * `md`; one side at a time on phones, with a switch.
 */
const TwoSidedList = () => {
  const [visibleView, setVisibleView] = useState<View>('guest');

  return (
    <div className="relative mx-auto mt-24 w-full max-w-lg md:mt-28 md:max-w-4xl">
      <Genie
        variant="peek"
        size={84}
        eager
        className="absolute right-8 bottom-[calc(100%-2px)] md:right-1/2 md:translate-x-1/2"
      />

      <div className="rounded-2xl border bg-card p-4 text-left shadow-lifted md:grid md:grid-cols-2 md:p-0">
        <SegmentedControl
          aria-label="Point de vue sur la liste"
          fullWidth
          options={VIEWS.map(view => ({ value: view.value, label: view.shortLabel }))}
          value={visibleView}
          onChange={setVisibleView}
          className="mb-2 md:hidden [&>button]:h-11"
        />
        {VIEWS.map(view => (
          <section
            key={view.value}
            aria-label={view.label}
            className={cn('md:block md:px-7 md:pt-6 md:pb-4 md:last:border-l', view.value !== visibleView && 'hidden')}
          >
            <h2 className="hidden pb-2 text-lg md:block">{view.label}</h2>
            <WishList wishes={BIRTHDAY_WISHES} view={view.value} />
          </section>
        ))}
      </div>
    </div>
  );
};

export const HeroSection = () => (
  <section className="px-4 pt-10 pb-20 text-center md:pt-20 md:pb-28">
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

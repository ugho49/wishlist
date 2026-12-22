import type { ScratchBaubleHandle } from '../secret-santa/ScratchBauble';

import { type CSSProperties, useCallback, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { cn } from '../../utils/cn';
import { ScratchBauble } from '../secret-santa/ScratchBauble';

import '../secret-santa/secret-santa-animations.css';

const REVEAL_THRESHOLD = 0.75;
const BAUBLE_SIZE = 'min(76vw, 46dvh, 360px)';
const TITLE_ID = 'secret-santa-reveal-title';
const CONFETTI_COLORS = ['#2e7d32', '#66bb6a', '#a5d6a7', '#255376', '#7fa7c9', '#ffffff', '#f4c95d'];

const FOOTER_BUTTON =
  'h-12 rounded-full px-7 font-semibold text-base transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

type ConfettiSpec = {
  id: number;
  left: string;
  width: number;
  height: number;
  color: string;
  drift: string;
  spin: string;
  duration: string;
  delay: string;
};

type BurstSpec = {
  id: number;
  size: number;
  color: string;
  tx: string;
  ty: string;
  duration: string;
};

type CelebrationParticles = {
  confetti: ConfettiSpec[];
  burst: BurstSpec[];
};

type SecretSantaBaubleScratchProps = {
  displayName: string;
  eventTitle: string;
  pictureUrl?: string;
  onRevealed: () => void;
};

/** Full-screen reveal of one's Secret Santa draw: the scratch bauble, then confetti and "C'est noté !". */
export function SecretSantaBaubleScratch({
  displayName,
  eventTitle,
  pictureUrl,
  onRevealed,
}: SecretSantaBaubleScratchProps) {
  const baubleRef = useRef<ScratchBaubleHandle>(null);
  const doneButtonRef = useRef<HTMLButtonElement>(null);
  const [complete, setComplete] = useState(false);
  const [particles, setParticles] = useState<CelebrationParticles | undefined>();

  useLayoutEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const handleRevealed = useCallback(() => {
    setComplete(true);
    setParticles(createCelebrationParticles());
    window.setTimeout(() => doneButtonRef.current?.focus(), 400);
  }, []);

  const handleRevealNow = useCallback(() => {
    const bauble: ScratchBaubleHandle | null = baubleRef.current;
    bauble?.reveal();
  }, []);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={TITLE_ID}
      className="fade-in-0 fixed inset-0 z-100 flex animate-in items-center justify-center overflow-hidden bg-[radial-gradient(120%_90%_at_50%_0%,#2c6189_0%,#173a56_45%,#0b1d2c_100%)] font-sans text-white duration-300"
    >
      <div className="pointer-events-none absolute -top-[25vmax] -left-[20vmax] size-[60vmax] rounded-full bg-[#2e7d32]/35 blur-[80px]" />
      <div className="pointer-events-none absolute -right-[20vmax] -bottom-[25vmax] size-[50vmax] rounded-full bg-[#7fa7c9]/30 blur-[80px]" />

      <div className="relative z-1 flex max-h-dvh w-full select-none flex-col items-center gap-6 px-4 py-6 md:gap-8">
        <ScratchBauble
          ref={baubleRef}
          titleId={TITLE_ID}
          displayName={displayName}
          eventTitle={eventTitle}
          pictureUrl={pictureUrl}
          size={BAUBLE_SIZE}
          threshold={REVEAL_THRESHOLD}
          onRevealed={handleRevealed}
        />

        {complete ? (
          <button
            ref={doneButtonRef}
            type="button"
            onClick={onRevealed}
            className={cn(
              FOOTER_BUTTON,
              'animate-[fade-in-up_0.4s_ease-out_0.3s_both] bg-white text-[#1b5e20] shadow-[0_10px_30px_-8px_rgb(46_125_50/0.8)] hover:bg-[#f1f8f2]',
            )}
          >
            C'est noté !
          </button>
        ) : (
          <button
            type="button"
            onClick={handleRevealNow}
            className={cn(FOOTER_BUTTON, 'border border-white/25 bg-white/8 text-white/90 hover:bg-white/15')}
          >
            Révéler d'un coup
          </button>
        )}
        <p aria-live="polite" className="sr-only">
          {complete ? `Tu offres à ${displayName}` : ''}
        </p>
      </div>

      {particles !== undefined && (
        <div aria-hidden className="pointer-events-none absolute inset-0 z-2 overflow-hidden">
          {particles.confetti.map(piece => (
            <span
              key={piece.id}
              className="absolute top-0 animate-[santa-confetti-fall_3s_cubic-bezier(0.25,0.6,0.4,1)_forwards] rounded-[2px]"
              style={
                {
                  left: piece.left,
                  width: piece.width,
                  height: piece.height,
                  backgroundColor: piece.color,
                  animationDuration: piece.duration,
                  animationDelay: piece.delay,
                  '--drift': piece.drift,
                  '--spin': piece.spin,
                } as CSSProperties
              }
            />
          ))}
          {particles.burst.map(dot => (
            <span
              key={dot.id}
              className="absolute top-1/2 left-1/2 animate-[santa-burst-out_1s_ease-out_forwards] rounded-full"
              style={
                {
                  width: dot.size,
                  height: dot.size,
                  backgroundColor: dot.color,
                  animationDuration: dot.duration,
                  '--tx': dot.tx,
                  '--ty': dot.ty,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}
    </div>,
    document.body,
  );
}

function createCelebrationParticles(): CelebrationParticles {
  const confetti: ConfettiSpec[] = Array.from({ length: 70 }, (_, i) => ({
    id: i,
    left: `${Math.random() * 100}%`,
    width: 6 + Math.random() * 5,
    height: 10 + Math.random() * 8,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length] ?? '#ffffff',
    drift: `${(Math.random() - 0.5) * 160}px`,
    spin: `${(Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 540)}deg`,
    duration: `${2.6 + Math.random() * 1.8}s`,
    delay: `${Math.random() * 0.6}s`,
  }));

  const burst: BurstSpec[] = Array.from({ length: 24 }, (_, i) => {
    const angle = (Math.PI * 2 * i) / 24 + Math.random() * 0.2;
    const dist = 140 + Math.random() * 140;
    return {
      id: 100 + i,
      size: 5 + Math.random() * 6,
      color: CONFETTI_COLORS[(i + 3) % CONFETTI_COLORS.length] ?? '#ffffff',
      tx: `${Math.cos(angle) * dist}px`,
      ty: `${Math.sin(angle) * dist}px`,
      duration: `${0.8 + Math.random() * 0.5}s`,
    };
  });

  return { confetti, burst };
}

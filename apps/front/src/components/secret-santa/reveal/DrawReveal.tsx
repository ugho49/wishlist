import type { CSSProperties, PointerEvent } from 'react';
import type { RevealScene, RevealStage } from './reveal-scene';

import { Pointer, X } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMediaQuery } from 'usehooks-ts';

import { cn } from '../../../utils/cn';
import { Genie } from '../../common/Genie';
import { Avatar } from '../../ui/avatar';
import { Button } from '../../ui/button';
import { RevealLandscape } from './RevealLandscape';
import { createRevealScene } from './reveal-scene';

import './draw-reveal.css';

const TITLE_ID = 'secret-santa-reveal-title';
const LETTER_DELAY_MS = 38;
const NAME_DELAY_MS = 520;
/** Above it, the name takes a smaller size: often an email. */
const LONG_NAME_LENGTH = 20;

const HINTS: Record<Exclude<RevealStage, 'open'>, string> = {
  idle: 'Maintenez la boule appuyée',
  charging: 'La magie opère, ne lâchez pas…',
  almost: 'Encore un tout petit peu…',
  released: 'Presque ! Appuyez plus longtemps',
};

const getInitials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase() ?? '')
    .join('');

/** The name lands letter by letter. Words stay whole, unless one is wider than the screen. */
const AnimatedName = ({ name }: { name: string }) => {
  let index = 0;
  return (
    <>
      <span className="sr-only">{name}</span>
      <span aria-hidden>
        {name.split(/(\s+)/).map((word, position) =>
          word.trim() === '' ? (
            ' '
          ) : (
            // biome-ignore lint/suspicious/noArrayIndexKey: the name never changes
            <span key={position} className="inline-block max-w-full">
              {Array.from(word, (letter, letterPosition) => (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: the name never changes
                  key={letterPosition}
                  className="inline-block animate-[reveal-letter_0.7s_cubic-bezier(0.2,0.8,0.3,1)_both]"
                  style={{ animationDelay: `${NAME_DELAY_MS + LETTER_DELAY_MS * index++}ms` }}
                >
                  {letter}
                </span>
              ))}
            </span>
          ),
        )}
      </span>
    </>
  );
};

export type DrawRevealProps = {
  /** Who the user gives to. */
  displayName: string;
  /** Avatar letters when there is no picture; defaults to the initials of `displayName`. */
  initials?: string;
  pictureUrl?: string;
  eventTitle: string;
  /** Once the user has seen the name and leaves. */
  onRevealed: () => void;
  /** Adds a way out that keeps the secret; without it, the draw has to be opened. */
  onLater?: () => void;
};

/**
 * Full-screen reveal of a Secret Santa draw: a magic bauble to hold until the genie's mist opens on the name. An
 * illustration of its own, at night in both themes, so its colors do not follow the tokens.
 */
export const DrawReveal = ({ displayName, initials, pictureUrl, eventTitle, onRevealed, onLater }: DrawRevealProps) => {
  const still = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [stage, setStage] = useState<RevealStage>('idle');
  const sceneRef = useRef<HTMLDivElement>(null);
  const orbRef = useRef<HTMLButtonElement>(null);
  const orbCanvasRef = useRef<HTMLCanvasElement>(null);
  const snowCanvasRef = useRef<HTMLCanvasElement>(null);
  const doneButtonRef = useRef<HTMLButtonElement>(null);
  const revealRef = useRef<RevealScene>(undefined);
  const open = stage === 'open';

  useLayoutEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement;
    // The reveal is outside of the app root: nothing behind it can take the focus
    const app = document.getElementById('root');
    document.body.style.overflow = 'hidden';
    app?.setAttribute('inert', '');
    orbRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previousOverflow;
      app?.removeAttribute('inert');
      if (previousFocus instanceof HTMLElement) previousFocus.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const [scene, orb, orbCanvas, snowCanvas] = [
      sceneRef.current,
      orbRef.current,
      orbCanvasRef.current,
      snowCanvasRef.current,
    ];
    if (!scene || !orb || !orbCanvas || !snowCanvas) return;

    const reveal = createRevealScene({ scene, orb, orbCanvas, snowCanvas, still, onStage: setStage });
    revealRef.current = reveal;
    return () => {
      reveal.dispose();
      revealRef.current = undefined;
    };
  }, [still]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => doneButtonRef.current?.focus({ preventScroll: true }), 1200);
    return () => window.clearTimeout(timer);
  }, [open]);

  const hold = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    revealRef.current?.hold();
  };
  const release = () => revealRef.current?.release();

  return createPortal(
    <div
      ref={sceneRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={TITLE_ID}
      onKeyDown={event => {
        if (event.key === 'Escape' && !open) onLater?.();
      }}
      onPointerMove={event => revealRef.current?.lookAt(event.clientX, event.clientY)}
      className="draw-reveal fade-in-0 fixed inset-0 z-100 animate-in overflow-hidden bg-[linear-gradient(180deg,#071521_0%,#0d2a3f_48%,#1d4f70_100%)] font-sans text-white duration-500 [--charge:0] [--orb-left:50%] [--orb-size:min(70vw,40dvh,360px)] [--orb-top:44%]"
    >
      <RevealLandscape />
      {/* The light of the bauble on the night: genie blue at rest, gold as it charges */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-(--orb-top) left-(--orb-left) size-[calc(var(--orb-size)*3)] -translate-1/2 rounded-full bg-[radial-gradient(circle,rgb(124_196_238/0.34)_0%,rgb(124_196_238/0.1)_35%,transparent_65%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute top-(--orb-top) left-(--orb-left) size-[calc(var(--orb-size)*3.6)] -translate-1/2 scale-[calc(0.7+0.3*var(--charge))] rounded-full bg-[radial-gradient(circle_closest-side,rgb(255_196_84/0.95)_24%,rgb(255_176_62/0.4)_38%,rgb(255_140_70/0.12)_62%,transparent)] opacity-(--charge) mix-blend-screen"
      />
      <canvas ref={snowCanvasRef} aria-hidden className="pointer-events-none absolute inset-0 z-2 size-full" />

      {onLater && !open ? (
        <button
          type="button"
          aria-label="Plus tard"
          onClick={onLater}
          className="absolute top-[max(0.75rem,env(safe-area-inset-top))] right-3 z-3 flex size-11 items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
        >
          <X aria-hidden className="size-5" />
        </button>
      ) : null}
      <div className="draw-reveal-layout relative z-1 flex h-full flex-col items-center overflow-y-auto overflow-x-hidden px-5 py-6 text-center">
        <div className="draw-reveal-title mt-auto flex w-full max-w-lg flex-col items-center gap-2">
          <p className="max-w-full truncate font-medium text-[#a3d8ef] text-sm">{eventTitle}</p>
          {/* Both titles share one cell: the bauble must not move when the text changes */}
          <h2
            id={TITLE_ID}
            className="grid font-semibold text-[min(1.5rem,6.6vw)] leading-tight *:[grid-area:1/1] md:text-4xl"
          >
            <span className={cn(open && 'invisible')}>Qui se cache dans la boule ?</span>
            <span className={cn(open ? 'fade-in-0 animate-in duration-700' : 'invisible')}>Votre cadeau est pour</span>
          </h2>
        </div>

        <div
          className="draw-reveal-bauble relative z-3 mt-3 flex shrink-0 origin-top flex-col items-center md:mt-5"
          style={{ transform: 'rotate(var(--orb-turn, 0deg))' } as CSSProperties}
        >
          <span aria-hidden className="h-[clamp(14px,4dvh,38px)] w-0.5 bg-linear-to-b from-transparent to-[#fbbf24]" />
          <BaubleCap />
          <div
            className="relative size-(--orb-size)"
            style={{
              transform: 'translate(var(--orb-x, 0px), var(--orb-y, 0px)) scale(var(--orb-scale, 1))',
            }}
          >
            {stage === 'idle' || stage === 'released' ? (
              <span
                aria-hidden
                className="pointer-events-none absolute inset-0 animate-[reveal-invite_2.4s_ease-out_infinite] rounded-full border-2 border-[#a3d8ef]"
              />
            ) : null}
            <button
              ref={orbRef}
              type="button"
              disabled={open}
              aria-label="Ouvrir la boule et découvrir à qui vous offrez"
              onPointerDown={hold}
              onPointerUp={release}
              onPointerCancel={release}
              onLostPointerCapture={release}
              onContextMenu={event => event.preventDefault()}
              onClick={event => {
                // No pointer behind the click: keyboard or screen reader, where holding makes no sense
                if (still || event.detail === 0) revealRef.current?.openNow();
              }}
              className="absolute inset-0 touch-none select-none rounded-full bg-[radial-gradient(circle_at_35%_28%,#a3d8ef_0%,#3d83b3_30%,#174260_62%,#0b1d2c_100%)] shadow-[0_26px_60px_-14px_rgb(0_0_0/0.7)] [-webkit-touch-callout:none] focus-visible:outline-3 focus-visible:outline-[#fbbf24] focus-visible:outline-offset-6"
            >
              <canvas ref={orbCanvasRef} aria-hidden className="absolute inset-0 size-full rounded-full" />
              {open ? null : (
                <span
                  aria-hidden
                  className="absolute inset-0 flex items-center justify-center font-heading font-semibold text-[calc(var(--orb-size)*0.4)] text-white opacity-[calc(0.92-var(--charge)*1.5)] blur-[calc(var(--charge)*14px)] [text-shadow:0_4px_24px_rgb(6_40_63/0.75)]"
                >
                  ?
                </span>
              )}
            </button>
            {open ? (
              <>
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <Avatar
                    src={pictureUrl}
                    className="size-[46%] animate-[reveal-portrait_0.8s_cubic-bezier(0.2,0.8,0.3,1)_0.12s_both] bg-[#e6f4fb] font-heading font-semibold text-[#255376] text-[calc(var(--orb-size)*0.17)] shadow-[0_0_0_4px_#fff,0_0_0_8px_#fbbf24,0_0_60px_18px_rgb(163_216_239/0.5)]"
                  >
                    {initials ?? getInitials(displayName)}
                  </Avatar>
                </div>
                <div className="pointer-events-none absolute -right-[13%] -bottom-[9%] animate-[reveal-genie_0.95s_cubic-bezier(0.25,0.7,0.3,1)_0.35s_both]">
                  <Genie variant="shh" onDark eager floating size="calc(var(--orb-size) * 0.52)" />
                </div>
              </>
            ) : null}
          </div>
        </div>

        <div className="draw-reveal-texts mt-6 mb-auto flex min-h-46 w-full max-w-xl shrink-0 flex-col items-center gap-2 md:mt-8">
          {open ? (
            <>
              <p
                aria-live="polite"
                className={cn(
                  'wrap-anywhere max-w-full text-balance font-heading font-semibold text-[#ffd977] leading-tight [text-shadow:0_2px_24px_rgb(251_191_36/0.45)]',
                  displayName.length > LONG_NAME_LENGTH ? 'text-2xl md:text-4xl' : 'text-4xl md:text-5xl',
                )}
              >
                <AnimatedName name={displayName} />
              </p>
              <p className="fade-in-0 animate-in text-white/80 delay-1000 duration-500 fill-mode-both">
                Chut, ça reste entre nous !
              </p>
              <Button
                ref={doneButtonRef}
                variant="gold"
                size="lg"
                onClick={onRevealed}
                className="fade-in-0 slide-in-from-bottom-3 mt-3 min-w-48 animate-in delay-1000 duration-500 fill-mode-both"
              >
                C'est noté !
              </Button>
            </>
          ) : (
            <>
              <p aria-live="polite" className="flex items-center gap-2 font-medium text-lg text-white">
                {stage === 'idle' ? <Pointer aria-hidden className="size-5 shrink-0 text-[#fbbf24]" /> : null}
                {still ? 'Touchez la boule pour l’ouvrir' : HINTS[stage]}
              </p>
              {still ? null : (
                <>
                  <div aria-hidden className="mt-1 h-1.5 w-40 overflow-hidden rounded-full bg-white/15">
                    <div className="h-full origin-left scale-x-(--charge) rounded-full bg-[#fbbf24]" />
                  </div>
                  <button
                    type="button"
                    onClick={() => revealRef.current?.openNow()}
                    className="mt-3 min-h-11 rounded-full px-4 font-medium text-sm text-white/75 underline decoration-white/30 underline-offset-4 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-white"
                  >
                    Révéler d'un coup
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
};

/** The gold cap that holds the bauble, in the outline style of the genie's bracelets. */
const BaubleCap = () => (
  <svg aria-hidden viewBox="0 0 64 44" className="relative z-1 -mb-2 h-auto w-[calc(var(--orb-size)*0.2)]">
    <circle cx="32" cy="9" r="6.5" fill="none" stroke="#06283f" strokeWidth="7" />
    <circle cx="32" cy="9" r="6.5" fill="none" stroke="#fbbf24" strokeWidth="3.4" />
    <path
      d="M11 20 q0 -5 5 -5 h32 q5 0 5 5 l2 17 q-23 7 -46 0 Z"
      fill="#fbbf24"
      stroke="#06283f"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <path d="M17 19 h9 l-1 19 q-6 -.5 -10 -1.6 Z" fill="#ffe08a" />
    <path d="M43 18.500 h6 l2 17.500 q-3 1 -7 1.600 Z" fill="#d98e00" opacity=".55" />
  </svg>
);

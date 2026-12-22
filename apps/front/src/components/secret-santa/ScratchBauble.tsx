import {
  type CSSProperties,
  type PointerEvent,
  type Ref,
  useCallback,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { cn } from '../../utils/cn';
import { Avatar } from '../ui/avatar';

import './secret-santa-animations.css';

const DEFAULT_REVEAL_THRESHOLD = 0.75;
const BRUSH_RADIUS = 30;
const SAMPLE_STEP = 4;
const INTERACTIVE_DELAY_MS = 400;
/** Weights of the canvas lettering ("Gratte-moi", then the line under it). */
const CANVAS_TITLE_WEIGHT = 800;
const CANVAS_CAPTION_WEIGHT = 600;

type SwapTextProps = { revealed: boolean; before: string; after: string };

/** Both texts share one grid cell, so the line keeps the taller one's height and the bauble does
    not jump when the text switches on reveal. */
const SwapText = ({ revealed, before, after }: SwapTextProps) => (
  <>
    <span className={cn('[grid-area:1/1]', revealed && 'invisible')}>{before}</span>
    <span className={cn('[grid-area:1/1]', !revealed && 'invisible')}>{after}</span>
  </>
);

export type ScratchBaubleHandle = {
  /** Clears the whole coating at once, for a "reveal" button next to the bauble. */
  reveal: () => void;
};

export type ScratchBaubleProps = {
  /** Name hidden under the coating. */
  displayName: string;
  pictureUrl?: string;
  /** Avatar letters when there is no picture; defaults to the initials of `displayName`. */
  initials?: string;
  eventTitle: string;
  /** Diameter of the bauble, in pixels or as a CSS length (e.g. `min(76vw, 360px)`). */
  size: number | string;
  /** Share of the bauble to scratch before it reveals itself, 0 to 1. */
  threshold?: number;
  /** Called once, when the name shows: scratched enough, or `reveal()`. */
  onRevealed: () => void;
  /** Called on the first stroke. */
  onScratchStart?: () => void;
  /** Id of the scene title, for a dialog's `aria-labelledby`. */
  titleId?: string;
  /** Element of the scene title: a heading in the app's dialog, a plain paragraph in a page that has its own headings. */
  titleAs?: 'h2' | 'p';
  ref?: Ref<ScratchBaubleHandle>;
};

/**
 * Christmas bauble to scratch to discover one's Secret Santa draw: the scene only (texts,
 * bauble, scratch canvas). The app shows it full screen in `SecretSantaBaubleScratch`; the
 * landing page embeds it as a live demo. Its texts are white and its colors do not follow the
 * theme: it is an illustration, to place on a dark surface.
 */
export function ScratchBauble({
  displayName,
  pictureUrl,
  initials,
  eventTitle,
  size,
  threshold = DEFAULT_REVEAL_THRESHOLD,
  onRevealed,
  onScratchStart,
  titleId,
  titleAs: TitleTag = 'h2',
  ref,
}: ScratchBaubleProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sphereRef = useRef<HTMLDivElement>(null);
  const lastPointRef = useRef<Point | null>(null);
  const lastSizeRef = useRef(0);
  const completeRef = useRef<boolean>(false);
  const paintedRef = useRef<boolean>(false);
  const hasScratchedRef = useRef<boolean>(false);
  const scratchingRef = useRef<boolean>(false);
  const lastMeasureAtRef = useRef(0);
  const mountedAtRef = useRef(Date.now());
  const onRevealedRef = useRef(onRevealed);
  const [scratching, setScratching] = useState(false);
  const [complete, setComplete] = useState(false);
  const [progress, setProgress] = useState(0);

  useLayoutEffect(() => {
    onRevealedRef.current = onRevealed;
  });

  const finishReveal = useCallback(() => {
    if (completeRef.current) return;
    completeRef.current = true;
    scratchingRef.current = false;
    setComplete(true);
    setScratching(false);
    setProgress(1);
    onRevealedRef.current();
  }, []);

  useImperativeHandle(ref, () => ({ reveal: finishReveal }), [finishReveal]);

  const setupCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const sphere = sphereRef.current;
    if (!canvas || !sphere || completeRef.current) return false;
    if (hasScratchedRef.current && paintedRef.current) return true;

    const sphereSize = Math.round(sphere.clientWidth);
    if (sphereSize < 32) return false;
    if (paintedRef.current && Math.abs(sphereSize - lastSizeRef.current) < 8) return true;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(sphereSize * dpr);
    canvas.height = Math.round(sphereSize * dpr);

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return false;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    paintBauble(ctx, sphereSize, getComputedStyle(sphere).fontFamily);
    lastSizeRef.current = sphereSize;
    paintedRef.current = true;
    return true;
  }, []);

  useLayoutEffect(() => {
    mountedAtRef.current = Date.now();

    let cancelled = false;
    let attempts = 0;
    let raf = 0;

    const tryPaint = () => {
      if (cancelled || paintedRef.current) return;
      if (setupCanvas()) return;
      attempts += 1;
      if (attempts < 60) {
        raf = requestAnimationFrame(tryPaint);
      }
    };

    tryPaint();

    const sphere = sphereRef.current;

    // The coating may have been painted with a fallback font: paint it again once the real one is in.
    if (sphere) {
      loadCanvasFonts(getComputedStyle(sphere).fontFamily)
        ?.then(() => {
          if (cancelled || hasScratchedRef.current || completeRef.current) return;
          paintedRef.current = false;
          setupCanvas();
        })
        .catch(() => undefined);
    }

    const observer =
      sphere &&
      new ResizeObserver(() => {
        if (completeRef.current || hasScratchedRef.current) return;
        setupCanvas();
      });
    if (sphere && observer) observer.observe(sphere);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      observer?.disconnect();
    };
  }, [setupCanvas]);

  const bindSphere = useCallback(
    (node: HTMLDivElement | null) => {
      sphereRef.current = node;
      if (node) setupCanvas();
    },
    [setupCanvas],
  );

  const maybeFinishFromScratch = useCallback(
    (ctx: CanvasRenderingContext2D, force: boolean) => {
      if (!paintedRef.current || !hasScratchedRef.current) return;
      const now = performance.now();
      if (!force && now - lastMeasureAtRef.current < 80) return;
      lastMeasureAtRef.current = now;
      const ratio = measureClearedRatio(ctx);
      setProgress(Math.min(1, ratio / threshold));
      if (ratio >= threshold) {
        finishReveal();
      }
    },
    [threshold, finishReveal],
  );

  const handlePointerDown = useCallback(
    (event: PointerEvent<HTMLCanvasElement>) => {
      if (completeRef.current) return;
      if (!paintedRef.current) setupCanvas();
      if (!paintedRef.current) return;
      if (Date.now() - mountedAtRef.current < INTERACTIVE_DELAY_MS) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      if (!hasScratchedRef.current) onScratchStart?.();
      hasScratchedRef.current = true;
      scratchingRef.current = true;
      setScratching(true);
      const point = getLocalPoint(event);
      lastPointRef.current = point;
      const ctx = event.currentTarget.getContext('2d');
      if (!ctx) return;
      const dpr = window.devicePixelRatio || 1;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      scratchAt(ctx, point.x, point.y);
      ctx.restore();
    },
    [setupCanvas, onScratchStart],
  );

  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLCanvasElement>) => {
      if (!scratchingRef.current || completeRef.current) return;
      event.preventDefault();
      const point = getLocalPoint(event);
      const last = lastPointRef.current ?? point;
      const ctx = event.currentTarget.getContext('2d');
      if (!ctx) return;
      const dpr = window.devicePixelRatio || 1;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      scratchLine(ctx, last, point);
      ctx.restore();
      lastPointRef.current = point;
      maybeFinishFromScratch(ctx, false);
    },
    [maybeFinishFromScratch],
  );

  const handlePointerUp = useCallback(
    (event: PointerEvent<HTMLCanvasElement>) => {
      const wasScratching = scratchingRef.current;
      scratchingRef.current = false;
      setScratching(false);
      lastPointRef.current = null;
      if (!wasScratching || !paintedRef.current || completeRef.current) return;
      const ctx = event.currentTarget.getContext('2d');
      if (ctx) maybeFinishFromScratch(ctx, true);
    },
    [maybeFinishFromScratch],
  );

  const avatarInitials = initials ?? getInitials(displayName);
  const baubleSize = typeof size === 'number' ? `${size}px` : size;

  return (
    <div
      className="flex select-none flex-col items-center gap-6 text-white md:gap-8"
      style={{ '--bauble-size': baubleSize } as CSSProperties}
    >
      <div className="flex max-w-[520px] flex-col items-center gap-2 px-4 text-center">
        <p className="max-w-full truncate rounded-full border border-white/15 bg-white/8 px-3 py-1 font-medium text-[#c8e6c9] text-xs">
          Secret Santa · {eventTitle}
        </p>
        <TitleTag id={titleId} className="grid font-heading font-semibold text-2xl leading-tight md:text-4xl">
          <SwapText revealed={complete} before="À qui vas-tu offrir ?" after="Et voilà !" />
        </TitleTag>
        <p className="grid text-[0.95rem] text-white/75">
          <SwapText
            revealed={complete}
            before="Gratte la boule du bout du doigt pour le découvrir"
            after="Chut, ça reste entre nous !"
          />
        </p>
      </div>

      <div className="flex flex-col items-center">
        <div className="h-[clamp(20px,5dvh,40px)] w-0.5 bg-linear-to-b from-white/0 to-white/55" />
        <div
          className={cn(
            'flex origin-top flex-col items-center',
            !scratching && !complete && 'animate-[santa-sway_4s_ease-in-out_infinite]',
          )}
        >
          <div className="relative z-2 -mb-1 h-[clamp(16px,3.4dvh,24px)] w-[calc(0.22*var(--bauble-size))] rounded-t-md rounded-b-[3px] bg-[linear-gradient(90deg,#b8c4cf_0%,#f5f8fa_45%,#9aa8b5_100%)] shadow-[0_2px_6px_rgb(0_0_0/0.35)] before:absolute before:-top-[11px] before:left-1/2 before:-ml-[7px] before:size-3.5 before:rounded-full before:border-2 before:border-[#dfe6ec]" />
          <div className="relative size-(--bauble-size)">
            <svg
              viewBox="0 0 100 100"
              aria-hidden
              className="-rotate-90 pointer-events-none absolute -inset-3 size-[calc(100%+24px)] overflow-visible fill-none stroke-[1.6]"
            >
              <circle className="stroke-white/12" cx="50" cy="50" r="49" />
              <circle
                className="stroke-[#81c784] drop-shadow-[0_0_4px_rgb(129_199_132/0.8)] transition-[stroke-dashoffset] duration-250 ease-out"
                strokeLinecap="round"
                cx="50"
                cy="50"
                r="49"
                pathLength={1}
                strokeDasharray="1"
                strokeDashoffset={1 - progress}
              />
            </svg>
            <div
              ref={bindSphere}
              className={cn(
                'relative size-full overflow-hidden rounded-full bg-[radial-gradient(circle_at_50%_38%,#ffffff_0%,#f3f7f4_60%,#dfe9e2_100%)] shadow-[0_24px_60px_-12px_rgb(0_0_0/0.55),0_0_80px_-10px_rgb(46_125_50/0.55)]',
                complete ? 'animate-[santa-pop-in_0.5s_ease-out]' : 'cursor-grab active:cursor-grabbing',
              )}
            >
              <div
                aria-hidden={!complete}
                className={cn(
                  'absolute inset-[14%] flex flex-col items-center justify-center gap-2 text-center text-[#14293a]',
                  complete && 'animate-[santa-reveal-in_0.5s_ease-out]',
                )}
              >
                <Avatar
                  src={pictureUrl}
                  className="size-[clamp(60px,20vw,92px)] bg-[#dcebdd] font-semibold text-2xl text-[#1b5e20] shadow-[0_0_0_3px_#ffffff,0_0_0_5px_rgb(46_125_50/0.5)]"
                >
                  {avatarInitials}
                </Avatar>
                <p className="font-medium text-[#2e7d32] text-[clamp(0.7rem,2.6vw,0.85rem)]">Tu offres à</p>
                <p className="wrap-anywhere max-w-full font-heading font-semibold text-[clamp(1.05rem,5vw,1.5rem)] leading-tight">
                  {displayName}
                </p>
              </div>
              {/* The only element with `touch-action: none`, so the page keeps scrolling around the bauble */}
              <canvas
                ref={canvasRef}
                className={cn(
                  'absolute inset-0 z-2 size-full touch-none overscroll-none rounded-full transition-opacity duration-600 [-webkit-touch-callout:none]',
                  complete && 'pointer-events-none opacity-0',
                )}
                aria-label="Zone à gratter pour découvrir ton Secret Santa"
                aria-hidden={complete}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onLostPointerCapture={handlePointerUp}
              />
              <div className="pointer-events-none absolute inset-0 z-3 rounded-full bg-[radial-gradient(circle_at_30%_22%,rgb(255_255_255/0.5)_0%,rgb(255_255_255/0.1)_18%,transparent_36%),radial-gradient(circle_at_72%_84%,rgb(255_255_255/0.14)_0%,transparent_30%)]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

type Point = { x: number; y: number };

/** Pointer position relative to the canvas the handler is bound to. */
function getLocalPoint(event: PointerEvent<HTMLCanvasElement>): Point {
  const rect = event.currentTarget.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

function scratchAt(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(x, y, BRUSH_RADIUS, 0, Math.PI * 2);
  ctx.fill();
}

function scratchLine(ctx: CanvasRenderingContext2D, from: Point, to: Point) {
  const dist = Math.hypot(to.x - from.x, to.y - from.y);
  const steps = Math.max(1, Math.ceil(dist / (BRUSH_RADIUS / 3)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    scratchAt(ctx, from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t);
  }
}

/** Share of the disc whose coating is scratched off, sampled every few pixels. */
function measureClearedRatio(ctx: CanvasRenderingContext2D) {
  const { width, height } = ctx.canvas;
  const data = ctx.getImageData(0, 0, width, height).data;
  const cx = width / 2;
  const cy = height / 2;
  const radiusSq = (Math.min(width, height) / 2) ** 2;
  let inside = 0;
  let cleared = 0;

  for (let y = 0; y < height; y += SAMPLE_STEP) {
    for (let x = 0; x < width; x += SAMPLE_STEP) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy > radiusSq) continue;
      inside++;
      const alphaValue = data[(y * width + x) * 4 + 3];
      if (alphaValue !== undefined && alphaValue < 128) cleared++;
    }
  }

  return inside === 0 ? 0 : cleared / inside;
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase() ?? '')
    .join('');
}

function paintBauble(ctx: CanvasRenderingContext2D, size: number, fontFamily: string) {
  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2;
  const rng = mulberry32(2026);

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();

  const base = ctx.createRadialGradient(cx - radius * 0.3, cy - radius * 0.35, radius * 0.05, cx, cy, radius * 1.05);
  base.addColorStop(0, '#5fb865');
  base.addColorStop(0.4, '#2e7d32');
  base.addColorStop(0.8, '#1b5e20');
  base.addColorStop(1, '#0f3d14');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  const bands = [
    { y: cy - radius * 0.42, width: radius * 0.07, dash: [] as number[] },
    { y: cy - radius * 0.3, width: radius * 0.025, dash: [radius * 0.01, radius * 0.06] },
    { y: cy + radius * 0.32, width: radius * 0.025, dash: [radius * 0.01, radius * 0.06] },
    { y: cy + radius * 0.44, width: radius * 0.07, dash: [] as number[] },
  ];
  ctx.lineCap = 'round';
  for (const band of bands) {
    ctx.setLineDash(band.dash);
    ctx.lineWidth = band.width;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.ellipse(cx, band.y, radius * 1.1, radius * 0.16, 0, 0, Math.PI);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  for (let i = 0; i < 70; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = Math.sqrt(rng()) * radius;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.15 + rng() * 0.45})`;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(angle) * dist, cy + Math.sin(angle) * dist, 0.6 + rng() * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
  ctx.shadowBlur = 8;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${CANVAS_TITLE_WEIGHT} ${Math.round(size * 0.085)}px ${fontFamily}`;
  ctx.fillText('Gratte-moi', cx, cy - size * 0.02);
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.font = `${CANVAS_CAPTION_WEIGHT} ${Math.round(size * 0.042)}px ${fontFamily}`;
  ctx.fillText('ton tirage est caché ici', cx, cy + size * 0.07);
  ctx.restore();
}

/**
 * Loads the faces the canvas lettering uses. Resolves once they are in, or returns `undefined`
 * when they already are (or the browser has no font loading API).
 */
function loadCanvasFonts(fontFamily: string): Promise<unknown> | undefined {
  if (!('fonts' in document)) return undefined;
  const fonts = [CANVAS_TITLE_WEIGHT, CANVAS_CAPTION_WEIGHT].map(weight => `${weight} 16px ${fontFamily}`);
  if (fonts.every(font => document.fonts.check(font))) return undefined;
  return Promise.all(fonts.map(font => document.fonts.load(font)));
}

function mulberry32(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let x = t;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

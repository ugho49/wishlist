import { createOrbRenderer } from './orb-renderer';
import { nextCharge } from './reveal-charge';
import { createSnowParticles } from './snow-particles';

/** What the texts around the bauble follow. `released`: let go too early. */
export type RevealStage = 'idle' | 'charging' | 'almost' | 'released' | 'open';

const ALMOST_AT = 0.62;
/** The bauble shrinks for an instant before it opens: the breath before the burst. */
const BREATH_SECONDS = 0.16;
const OPENING_SECONDS = 1.1;
const FLASH_SECONDS = 0.65;
/** A hidden tab comes back with one huge frame. */
const MAX_FRAME_SECONDS = 0.05;
const TICK_COUNT = 4;
/** This many frames in a row under 36 per second: the device needs a lighter bauble. */
const SLOW_FRAME_SECONDS = 0.028;
const SLOW_FRAME_LIMIT = 12;

type Spring = { value: number; velocity: number };

const springStep = (spring: Spring, target: number, stiffness: number, damping: number, elapsed: number): Spring => {
  const velocity = spring.velocity + ((target - spring.value) * stiffness - spring.velocity * damping) * elapsed;
  return { value: spring.value + velocity * elapsed, velocity };
};

const easeOutCubic = (progress: number) => 1 - (1 - Math.min(1, progress)) ** 3;

/** Phones that can: a light tap in the hand. Browsers without it ignore the call. */
const vibrate = (pattern: number | number[]) => {
  if ('vibrate' in navigator) navigator.vibrate(pattern);
};

export type RevealSceneParams = {
  /** Gets the `--charge`, `--orb-*` variables its styles follow. */
  scene: HTMLElement;
  orb: HTMLElement;
  orbCanvas: HTMLCanvasElement;
  snowCanvas: HTMLCanvasElement;
  /** Reduced motion: nothing moves, the bauble opens on a tap. */
  still: boolean;
  onStage: (stage: RevealStage) => void;
};

/** Runs the reveal: one animation loop for the bauble, the snow and the variables of the styles. */
export const createRevealScene = ({ scene, orb, orbCanvas, snowCanvas, still, onStage }: RevealSceneParams) => {
  const renderer = createOrbRenderer(orbCanvas);
  const snow = createSnowParticles(snowCanvas);

  let stage: RevealStage = 'idle';
  let holding = false;
  let auto = false;
  let charge = 0;
  let ticks = 0;
  let spin = 0;
  let time = 0;
  /** Seconds since the bauble was fully charged. */
  let sinceFull: number | undefined;
  let scale: Spring = { value: 1, velocity: 0 };
  let sway: Spring = { value: 0, velocity: 7 };
  let tilt = { x: 0, y: 0 };
  let tiltTarget = { x: 0, y: 0 };
  let lastFrameAt: number | undefined;
  let slowFrames = 0;
  let frameRequest = 0;

  const setStage = (next: RevealStage) => {
    if (stage === next) return;
    stage = next;
    onStage(next);
  };

  const orbCircle = () => {
    const { left, top, width, height } = orb.getBoundingClientRect();
    return { center: { x: left + width / 2, y: top + height / 2 }, radius: width / 2 };
  };

  const open = () => {
    setStage('open');
    if (still) return;
    const { center, radius } = orbCircle();
    snow.burst(center, radius);
    scale = { value: 0.86, velocity: 5 };
    sway = { ...sway, velocity: sway.velocity + 26 };
    vibrate([30, 40, 70]);
  };

  const updateCharge = (elapsed: number) => {
    if (sinceFull !== undefined) {
      sinceFull += elapsed;
      if (stage !== 'open' && sinceFull >= BREATH_SECONDS) open();
      return;
    }
    charge = nextCharge({ charge, holding, auto, elapsed });
    if (holding || auto) setStage(charge > ALMOST_AT ? 'almost' : 'charging');
    const reached = Math.floor(charge * TICK_COUNT);
    if (reached > ticks) vibrate(8 + reached * 5);
    ticks = reached;
    if (charge >= 1) sinceFull = 0;
  };

  const scaleTarget = () => {
    if (stage === 'open') return 1;
    if (sinceFull !== undefined) return 0.8;
    return 1 + charge * 0.06 - (holding ? 0.025 : 0);
  };

  const render = (elapsed: number) => {
    const opened = stage === 'open' ? (sinceFull ?? 0) - BREATH_SECONDS : 0;
    const heat = stage === 'open' ? Math.max(0, 1 - opened / 0.9) : charge;
    const shake = stage === 'open' ? 0 : charge * charge * 3.2;

    spin += elapsed * (0.16 + heat * heat * 5.5);
    scale = springStep(scale, scaleTarget(), stage === 'open' ? 170 : 260, stage === 'open' ? 11 : 24, elapsed);
    sway = springStep(sway, Math.sin(time * 0.9) * 1.6, 14, 1.1, elapsed);
    tilt = {
      x: tilt.x + (tiltTarget.x - tilt.x) * Math.min(1, elapsed * 5),
      y: tilt.y + (tiltTarget.y - tilt.y) * Math.min(1, elapsed * 5),
    };

    scene.style.setProperty('--charge', heat.toFixed(3));
    scene.style.setProperty('--orb-scale', scale.value.toFixed(4));
    scene.style.setProperty('--orb-turn', `${sway.value.toFixed(3)}deg`);
    scene.style.setProperty('--orb-x', `${(Math.sin(time * 71) * shake).toFixed(2)}px`);
    scene.style.setProperty('--orb-y', `${(Math.cos(time * 83) * shake).toFixed(2)}px`);

    renderer?.render({
      time,
      spin,
      charge: heat,
      opening: stage === 'open' ? easeOutCubic(opened / OPENING_SECONDS) : 0,
      flash: stage === 'open' ? Math.max(0, 1 - opened / FLASH_SECONDS) ** 2 : (sinceFull ?? 0) * 2,
      tilt,
    });
    snow.render({ elapsed, time, charge: stage === 'open' ? 0 : charge, ...orbCircle() });
  };

  const loop = (now: number) => {
    const elapsed = Math.min(MAX_FRAME_SECONDS, (now - (lastFrameAt ?? now)) / 1000);
    lastFrameAt = now;
    slowFrames = elapsed > SLOW_FRAME_SECONDS ? slowFrames + 1 : 0;
    if (slowFrames === SLOW_FRAME_LIMIT) renderer?.lighten();
    time += elapsed;
    updateCharge(elapsed);
    render(elapsed);
    frameRequest = requestAnimationFrame(loop);
  };

  const renderStill = () =>
    renderer?.render({ time: 4, spin: 1.2, charge: 0, opening: stage === 'open' ? 1 : 0, flash: 0, tilt });

  frameRequest = requestAnimationFrame(still ? renderStill : loop);

  return {
    hold: () => {
      if (still || sinceFull !== undefined) return;
      holding = true;
      setStage('charging');
    },
    release: () => {
      if (!holding) return;
      holding = false;
      if (sinceFull === undefined && !auto) setStage('released');
    },
    /** To the end without holding: the button next to the bauble, the keyboard, a screen reader. */
    openNow: () => {
      auto = true;
      if (!still) return;
      open();
      renderStill();
    },
    /** The light in the glass follows the pointer. */
    lookAt: (x: number, y: number) => {
      const { center } = orbCircle();
      tiltTarget = {
        x: Math.max(-1, Math.min(1, (x - center.x) / (window.innerWidth / 2))),
        y: Math.max(-1, Math.min(1, (center.y - y) / (window.innerHeight / 2))),
      };
    },
    dispose: () => {
      cancelAnimationFrame(frameRequest);
      renderer?.dispose();
    },
  };
};

export type RevealScene = ReturnType<typeof createRevealScene>;

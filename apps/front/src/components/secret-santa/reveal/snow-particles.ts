/**
 * Everything that flies around the bauble, on one full-screen canvas: the snow, the sparks it draws in while it charges,
 * and the burst when it opens.
 */

const SNOW_COUNT = 46;
const BURST_COUNT = 110;
/** Gold and genie blue of the logo, white, and the red of the genie's ribbon. */
const BURST_COLORS = ['#fbbf24', '#ffe29a', '#a3d8ef', '#ffffff', '#ee5a5a'] as const;
const GRAVITY = 420;
/** Strokes of the tail of a spark. */
const TAIL_LENGTH = 7;

type Point = { x: number; y: number };

type Flake = Point & { size: number; speed: number; phase: number; vx: number; vy: number };

type Spark = { angle: number; distance: number; speed: number; size: number };

type Piece = Point & {
  vx: number;
  vy: number;
  size: number;
  color: string;
  shape: 'star' | 'ribbon' | 'dot';
  rotation: number;
  turn: number;
  age: number;
  life: number;
};

type Ring = { age: number; life: number; width: number; reach: number };

export type SnowFrame = {
  /** Seconds since the last frame. */
  elapsed: number;
  time: number;
  charge: number;
  /** Center and radius of the bauble, in CSS pixels. */
  center: Point;
  radius: number;
};

const between = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T>(values: readonly T[]) => values[Math.floor(Math.random() * values.length)] as T;

/** The sparkle of the logo: four points, thin waist. */
const traceStar = (context: CanvasRenderingContext2D, size: number) => {
  const waist = size * 0.18;
  context.beginPath();
  context.moveTo(0, -size);
  context.quadraticCurveTo(waist * 0.5, -waist * 0.5, size * 0.72, 0);
  context.quadraticCurveTo(waist * 0.5, waist * 0.5, 0, size);
  context.quadraticCurveTo(-waist * 0.5, waist * 0.5, -size * 0.72, 0);
  context.quadraticCurveTo(-waist * 0.5, -waist * 0.5, 0, -size);
  context.closePath();
};

export const createSnowParticles = (canvas: HTMLCanvasElement) => {
  const context = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let flakes: Flake[] = [];
  let sparks: Spark[] = [];
  let pieces: Piece[] = [];
  let rings: Ring[] = [];

  const newFlake = (y = between(-40, -5)): Flake => ({
    x: between(0, width),
    y,
    size: between(0.8, 2.8),
    speed: between(14, 42),
    phase: between(0, Math.PI * 2),
    vx: 0,
    vy: 0,
  });

  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.clientWidth === width && canvas.clientHeight === height) return;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context?.setTransform(ratio, 0, 0, ratio, 0, 0);
    flakes = Array.from({ length: SNOW_COUNT }, () => newFlake(between(0, height)));
  };

  const drawSnow = (ctx: CanvasRenderingContext2D, { elapsed, time, charge, center, radius }: SnowFrame) => {
    ctx.fillStyle = '#ffffff';
    flakes = flakes.map(flake => {
      const dx = center.x - flake.x;
      const dy = center.y - flake.y;
      const distance = Math.hypot(dx, dy) || 1;
      // Charging pulls the snow in, sideways as much as straight: it circles before it gets there
      const pull = charge * charge * 900 * Math.min(1, 260 / distance);
      const vx = (flake.vx + ((dx - dy * 0.9) / distance) * pull * elapsed) * (1 - 1.6 * elapsed);
      const vy = (flake.vy + ((dy + dx * 0.9) / distance) * pull * elapsed) * (1 - 1.6 * elapsed);
      const x = flake.x + (vx + Math.sin(time * 0.8 + flake.phase) * 9) * elapsed;
      const y = flake.y + (vy + flake.speed) * elapsed;
      if (y > height + 10 || x < -60 || x > width + 60 || (charge > 0.05 && distance < radius * 0.96))
        return newFlake();

      ctx.globalAlpha = 0.18 + flake.size * 0.2;
      ctx.beginPath();
      ctx.arc(x, y, flake.size, 0, Math.PI * 2);
      ctx.fill();
      return { ...flake, x, y, vx, vy };
    });
  };

  const drawSparks = (ctx: CanvasRenderingContext2D, { elapsed, charge, center, radius }: SnowFrame) => {
    if (charge > 0.04 && Math.random() < elapsed * (14 + charge * 70)) {
      sparks.push({
        angle: between(0, Math.PI * 2),
        distance: radius * between(1.5, 2.3),
        speed: between(0.7, 1.3),
        size: between(1, 2.4),
      });
    }
    ctx.strokeStyle = '#ffd977';
    ctx.lineCap = 'butt';
    sparks = sparks.flatMap(spark => {
      const distance = spark.distance - radius * spark.speed * (0.7 + charge * 1.9) * elapsed;
      const angle = spark.angle + spark.speed * (0.7 + charge * 1.6) * elapsed;
      if (distance < radius * 0.99) return [];

      // A comet along its own spiral: bright and round in front, thinner and fainter behind
      const alpha = Math.min(1, charge * 1.8) * Math.min(1, (radius * 2.3 - distance) / (radius * 0.5));
      const step = 0.018 + charge * 0.022;
      const pointAt = (index: number) => {
        const pointDistance = distance + index * step * radius * 1.05;
        return {
          x: center.x + Math.cos(angle - index * step) * pointDistance,
          y: center.y + Math.sin(angle - index * step) * pointDistance,
        };
      };
      for (let index = 0; index < TAIL_LENGTH; index++) {
        const left = 1 - index / TAIL_LENGTH;
        const [from, to] = [pointAt(index), pointAt(index + 1)];
        ctx.globalAlpha = alpha * left * left;
        ctx.lineWidth = spark.size * (0.5 + 1.3 * left);
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
      }
      return [{ ...spark, distance, angle }];
    });
  };

  const drawRings = (ctx: CanvasRenderingContext2D, { elapsed, center, radius }: SnowFrame) => {
    rings = rings.flatMap(ring => {
      const age = ring.age + elapsed;
      if (age > ring.life) return [];
      if (age > 0) {
        const progress = 1 - (1 - age / ring.life) ** 3;
        ctx.globalAlpha = (1 - progress) * 0.9;
        ctx.strokeStyle = '#ffe9b3';
        ctx.lineWidth = Math.max(0.5, ring.width * (1 - progress));
        ctx.beginPath();
        ctx.arc(center.x, center.y, radius * (1 + progress * ring.reach), 0, Math.PI * 2);
        ctx.stroke();
      }
      return [{ ...ring, age }];
    });
  };

  const drawPiece = (ctx: CanvasRenderingContext2D, piece: Piece, time: number) => {
    const left = 1 - piece.age / piece.life;
    ctx.save();
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.rotation);
    ctx.globalAlpha = Math.min(1, left * 2.2);
    ctx.fillStyle = piece.color;
    if (piece.shape === 'star') {
      const twinkle = 0.75 + 0.25 * Math.sin(time * 9 + piece.turn * 7);
      traceStar(ctx, piece.size * 1.7 * twinkle * Math.min(1, left * 1.8));
      ctx.fill();
    } else if (piece.shape === 'ribbon') {
      // Seen from the side, then from the front: paper turning on itself
      ctx.scale(1, Math.cos(time * 7 + piece.turn * 5));
      ctx.beginPath();
      ctx.roundRect(-piece.size, -piece.size * 0.45, piece.size * 2, piece.size * 0.9, piece.size * 0.3);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, piece.size * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  const drawBurst = (ctx: CanvasRenderingContext2D, { elapsed, time }: SnowFrame) => {
    pieces = pieces.flatMap(piece => {
      const age = piece.age + elapsed;
      if (age > piece.life || piece.y > height + 40) return [];

      const drag = piece.shape === 'dot' ? 2.6 : 2.1;
      const weight = piece.shape === 'ribbon' ? 0.55 : 0.32;
      const vx = piece.vx * (1 - drag * elapsed) + Math.sin(time * 3 + piece.turn * 9) * 26 * elapsed;
      const vy = piece.vy * (1 - drag * elapsed) + GRAVITY * weight * elapsed;
      const moved: Piece = {
        ...piece,
        age,
        vx,
        vy,
        x: piece.x + vx * elapsed,
        y: piece.y + vy * elapsed,
        rotation: piece.rotation + piece.turn * elapsed,
      };
      drawPiece(ctx, moved, time);
      return [moved];
    });
  };

  return {
    render: (frame: SnowFrame) => {
      if (!context) return;
      resize();
      context.clearRect(0, 0, width, height);
      drawSnow(context, frame);
      drawSparks(context, frame);
      drawRings(context, frame);
      drawBurst(context, frame);
      context.globalAlpha = 1;
    },

    burst: (center: Point, radius: number) => {
      sparks = [];
      rings = [
        { age: 0, life: 0.9, width: 7, reach: 1.5 },
        { age: -0.12, life: 1.1, width: 3, reach: 2.3 },
      ];
      pieces = Array.from({ length: BURST_COUNT }, () => {
        const angle = between(0, Math.PI * 2);
        const speed = between(0.8, 5.4) * radius;
        return {
          x: center.x + Math.cos(angle) * radius * 0.85,
          y: center.y + Math.sin(angle) * radius * 0.85,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - radius * 0.9,
          size: between(3.5, 8),
          color: pick(BURST_COLORS),
          shape: pick(['star', 'star', 'ribbon', 'ribbon', 'dot'] as const),
          rotation: between(0, Math.PI * 2),
          turn: between(-4, 4),
          age: 0,
          life: between(1.6, 3.8),
        };
      });
      for (const flake of flakes) {
        const distance = Math.hypot(flake.x - center.x, flake.y - center.y) || 1;
        flake.vx = ((flake.x - center.x) / distance) * 420;
        flake.vy = ((flake.y - center.y) / distance) * 420;
      }
    },
  };
};

export type SnowParticles = ReturnType<typeof createSnowParticles>;

type Placed = { x: number; y: number };

/** A pine tree standing on (x, y). */
const Pine = ({ x, y, height }: Placed & { height: number }) => (
  <path
    d="M0 -100 L22 -62 L12 -64 L32 -30 L18 -33 L40 0 L-40 0 L-18 -33 L-32 -30 L-12 -64 L-22 -62 Z"
    transform={`translate(${x} ${y}) scale(${height / 100})`}
  />
);

/** A house standing on (x, y), snow on the roof and someone home. */
const House = ({ x, y, scale = 1 }: Placed & { scale?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <path className="fill-[#0f2c40]" d="M-22 4 V-24 L0 -44 L22 -24 V4 Z M10 -48 h7 v18 h-7 Z" />
    <path
      className="fill-none stroke-[#e4f2f9]"
      strokeWidth={5}
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M-26 -22 L0 -45 L26 -22"
    />
    <path className="fill-[#ffce5c]" d="M-13 -18 h9 v10 h-9 Z M4 -18 h9 v10 h-9 Z" />
  </g>
);

/** A village asleep under the snow, at the foot of the reveal. */
export const RevealLandscape = () => (
  <svg
    aria-hidden
    viewBox="0 0 1200 260"
    preserveAspectRatio="xMidYMax slice"
    className="pointer-events-none absolute inset-x-0 bottom-0 h-[24dvh] min-h-24 w-full overflow-visible"
  >
    <g className="fill-[#2a6186]">
      <path d="M0 150 C160 90 300 100 430 140 S720 190 880 120 S1110 90 1200 120 V260 H0 Z" />
      <Pine x={120} y={120} height={56} />
      <Pine x={165} y={114} height={78} />
      <Pine x={395} y={134} height={44} />
      <Pine x={425} y={142} height={58} />
      <Pine x={790} y={158} height={62} />
      <Pine x={825} y={146} height={44} />
      <Pine x={935} y={110} height={74} />
      <Pine x={985} y={105} height={50} />
    </g>
    <g className="fill-[#1b4866]">
      <path d="M0 205 C140 160 260 165 420 195 S700 230 860 190 S1090 160 1200 185 V260 H0 Z" />
      <Pine x={60} y={192} height={92} />
      <Pine x={330} y={184} height={68} />
      <Pine x={375} y={192} height={98} />
      <Pine x={470} y={206} height={58} />
      <Pine x={735} y={216} height={64} />
      <Pine x={835} y={202} height={104} />
      <Pine x={1050} y={176} height={84} />
      <Pine x={1125} y={178} height={112} />
    </g>
    <House x={418} y={210} />
    <House x={472} y={214} scale={0.8} />
    <House x={786} y={219} scale={1.12} />
    <path className="fill-[#8fb9cf]" d="M0 232 C180 200 380 214 560 222 S960 206 1200 224 V260 H0 Z" />
    <path className="fill-[#d5e8f1]" d="M0 250 C220 226 420 238 640 236 S1000 224 1200 242 V260 H0 Z" />
  </svg>
);

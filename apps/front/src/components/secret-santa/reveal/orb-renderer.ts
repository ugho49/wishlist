/**
 * The inside of the magic bauble, drawn on the GPU: the genie's mist swirling behind the glass, stars caught in it, and
 * the opening that clears the middle on reveal. Colors are the ones of the logo (navy, genie blue, gold).
 */

const VERTEX_SHADER = `
attribute vec2 position;
varying vec2 uv;
void main() {
  uv = position;
  gl_Position = vec4(position, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `
precision highp float;
varying vec2 uv;
uniform float time;
uniform float spin;
uniform float charge;
uniform float opening;
uniform float flash;
uniform vec2 tilt;

const vec3 NIGHT = vec3(0.035, 0.105, 0.165);
const vec3 NAVY = vec3(0.105, 0.285, 0.425);
const vec3 GENIE = vec3(0.560, 0.810, 0.920);
const vec3 PALE = vec3(0.900, 0.970, 1.000);
const vec3 GOLD = vec3(1.000, 0.730, 0.130);
const vec3 AMBER = vec3(0.930, 0.450, 0.060);

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 4; i++) {
    value += amplitude * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p;
    amplitude *= 0.5;
  }
  return value;
}

/** Light over light: never muddy, unlike a plain mix of gold on blue. */
vec3 screen(vec3 base, vec3 light) {
  return 1.0 - (1.0 - clamp(base, 0.0, 1.0)) * (1.0 - clamp(light, 0.0, 1.0));
}

mat2 rotation(float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return mat2(c, -s, s, c);
}

/** Four-pointed stars, like the sparkle of the logo, one at most per cell. */
float stars(vec2 p, float density, float speed) {
  vec2 cell = floor(p * density);
  vec2 local = fract(p * density) - 0.5;
  float seed = hash(cell);
  if (seed < 0.62) return 0.0;
  vec2 offset = (vec2(hash(cell + 7.1), hash(cell + 3.7)) - 0.5) * 0.5;
  vec2 d = abs(local - offset);
  float twinkle = 0.5 + 0.5 * sin(time * speed * (0.6 + seed) + seed * 40.0);
  float glow = 0.0035 / (d.x * d.x + d.y * d.y + 0.004);
  float cross = 0.0011 / ((d.x + 0.004) * (d.y + 0.004) * 6.0 + 0.0016);
  float fade = smoothstep(0.42, 0.1, max(d.x, d.y));
  return (glow + cross) * fade * twinkle * twinkle;
}

void main() {
  float r = length(uv);
  if (r > 1.0) {
    gl_FragColor = vec4(0.0);
    return;
  }

  float depth = sqrt(1.0 - r * r);
  // The glass magnifies the middle and squeezes the edges
  vec2 p = uv / (0.62 + 0.62 * depth) + tilt * 0.25 * depth;

  // The deeper into the middle, the faster the whirl
  vec2 swirled = rotation(spin * (1.25 - 0.85 * r) + 0.9 * r) * p;
  float drift = time * 0.07;
  vec2 warp = vec2(fbm(swirled * 1.7 + drift), fbm(swirled * 1.7 + vec2(5.2, 1.3) - drift));
  float mist = fbm(swirled * 2.0 + warp * 2.3 + vec2(drift * 0.6, -drift));
  float veins = smoothstep(0.50, 0.86, fbm(swirled * 2.6 + warp.yx * 2.8 + 9.0));

  vec3 color = mix(NIGHT, NAVY, smoothstep(0.12, 0.42, mist));
  color = mix(color, GENIE, smoothstep(0.36, 0.68, mist) * 0.9);
  color = mix(color, PALE, smoothstep(0.58, 0.86, mist + warp.x * 0.18) * 0.75);
  color = screen(color, mix(AMBER, GOLD, 0.7) * veins * (0.75 + 0.5 * charge));

  // Charging heats it up from the middle
  float core = exp(-r * r * mix(7.0, 1.6, charge));
  color = mix(color, mix(AMBER, GOLD, mist + 0.25), core * charge * 0.75);
  color += PALE * core * core * charge * charge * 0.9;

  float sparkle = stars(rotation(spin * 0.35) * p + 3.0, 3.2, 2.2) + 0.7 * stars(rotation(-spin * 0.2) * p + 11.0, 5.4, 3.1);
  color += mix(PALE, GOLD, 0.45) * sparkle * (0.85 + charge);

  // Opening: the mist is pushed to the edge, the light stays in the middle
  float ragged = r + (mist - 0.5) * 0.42;
  float hole = opening * 0.98;
  float cleared = 1.0 - smoothstep(hole - 0.24, hole + 0.02, ragged);
  cleared *= step(0.001, opening);
  float angle = atan(uv.y, uv.x);
  float rays = 0.5 + 0.5 * sin(angle * 9.0 + time * 0.35) * sin(angle * 5.0 - time * 0.22);
  vec3 light = mix(GENIE, NAVY, smoothstep(0.05, 0.95, r));
  light = mix(light, PALE, exp(-r * r * 5.0) * 0.75);
  light = screen(light, PALE * rays * 0.22 * (1.0 - r));
  light = screen(light, GOLD * sparkle * 0.6);
  color = mix(color, light, cleared);
  float rim = smoothstep(hole - 0.30, hole - 0.06, ragged) * (1.0 - smoothstep(hole - 0.06, hole + 0.16, ragged));
  color = screen(color, mix(GOLD, PALE, 0.35) * rim * step(0.001, opening) * (0.35 + 0.65 * (1.0 - opening)));

  // Glass: darker towards the edge, a lit rim, two reflections
  color *= mix(0.45, 1.0, smoothstep(0.0, 0.62, depth));
  float fresnel = pow(1.0 - depth, 2.6);
  vec3 rimLight = mix(GENIE, GOLD, charge * 0.9);
  color = screen(color, rimLight * fresnel * (0.55 + 0.35 * dot(uv, vec2(-0.5, 0.75)) + 0.5 * charge));
  vec2 window = rotation(0.62) * (uv - vec2(-0.40, 0.50));
  float shine = smoothstep(1.0, 0.15, length(window / vec2(0.34, 0.155)));
  color += vec3(1.0) * shine * 0.42;
  vec2 spot = uv - vec2(-0.665, 0.205);
  color += vec3(1.0) * smoothstep(0.055, 0.02, length(spot)) * 0.38;
  float bounce = smoothstep(0.80, 0.93, r) * smoothstep(0.985, 0.94, r) * smoothstep(0.35, 1.0, dot(normalize(uv + 0.0001), normalize(vec2(0.55, -0.83))));
  color = screen(color, PALE * bounce * 0.5);

  color = mix(color, vec3(1.0, 0.985, 0.94), clamp(flash, 0.0, 1.0));

  float edge = smoothstep(1.0, 0.985, r);
  gl_FragColor = vec4(min(color, 1.0) * edge, edge);
}`;

export type OrbFrame = {
  /** Seconds. */
  time: number;
  /** How far the mist has turned, in radians. */
  spin: number;
  charge: number;
  /** 0 closed, 1 when the middle is clear. */
  opening: number;
  flash: number;
  /** Where the light comes from, -1 to 1 on each axis. */
  tilt: { x: number; y: number };
};

export type OrbRenderer = {
  /** Fewer pixels, for good: called when the frames come too slowly. */
  lighten: () => void;
  render: (frame: OrbFrame) => void;
  dispose: () => void;
};

/** The mist is soft: beyond this, more pixels cost battery and show nothing. */
const MAX_PIXELS = 640;
/** For the devices that can't keep up. */
const LOW_PIXELS = 320;

const compile = (gl: WebGLRenderingContext, type: number, source: string) => {
  const shader = gl.createShader(type);
  if (!shader) return;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : undefined;
};

/** Undefined where WebGL is missing or refused: the bauble then keeps its painted background. */
export const createOrbRenderer = (canvas: HTMLCanvasElement): OrbRenderer | undefined => {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return undefined;

  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return undefined;

  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return undefined;

  // One triangle large enough to cover the canvas
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

  const position = gl.getAttribLocation(program, 'position');
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const uniforms = {
    time: uniform('time'),
    spin: uniform('spin'),
    charge: uniform('charge'),
    opening: uniform('opening'),
    flash: uniform('flash'),
    tilt: uniform('tilt'),
  };

  let maxPixels = MAX_PIXELS;

  return {
    lighten: () => {
      maxPixels = LOW_PIXELS;
    },
    render: ({ time, spin, charge, opening, flash, tilt }) => {
      const pixels = Math.min(maxPixels, Math.round(canvas.clientWidth * Math.min(window.devicePixelRatio || 1, 2)));
      if (pixels === 0) return;
      if (canvas.width !== pixels) {
        canvas.width = pixels;
        canvas.height = pixels;
      }
      gl.viewport(0, 0, pixels, pixels);
      // biome-ignore lint/correctness/useHookAtTopLevel: a WebGL call, not a React hook
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1f(uniforms.time, time);
      gl.uniform1f(uniforms.spin, spin);
      gl.uniform1f(uniforms.charge, charge);
      gl.uniform1f(uniforms.opening, opening);
      gl.uniform1f(uniforms.flash, flash);
      gl.uniform2f(uniforms.tilt, tilt.x, tilt.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    // The context stays on the canvas, which may be used again by the next effect
    dispose: () => {
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      gl.deleteBuffer(buffer);
    },
  };
};

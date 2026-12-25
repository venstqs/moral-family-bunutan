'use client';

import { useEffect, useRef } from 'react';

const INKS = ['#FF3D77', '#FFC83D', '#FFF6DF', '#33D6A0', '#5FD3E8', '#F0532D'];
const RINGS = 15;
const FOLD = 12;

/** Ring and angle of every bulb, twelve-way symmetric like a San Fernando lantern. */
const BULBS = new Float32Array(Array.from({ length: RINGS }, (_, ring) => {
  const count = FOLD * Math.max(1, Math.round((ring + 3) / 3));
  return Array.from({ length: count }, (_, k) => [ring, ((k + (ring % 2) / 2) / count) * Math.PI * 2]).flat();
}).flat());

// Drawn by the graphics chip: hundreds of glowing bulbs would be too slow on older phones otherwise.
const VERTEX = `
attribute vec2 bulb;
uniform float t, turn, grown, hole, size;
// Shared with the other half, which must agree on the precision.
uniform mediump float glow;
uniform vec3 inks[6];
varying vec4 ink;
void main() {
  float ring = bulb.x, angle = bulb.y;
  float share = (ring + 1.0) / ${(RINGS + 0.6).toFixed(1)};
  // Which color step this bulb is on. Each pattern keeps the symmetry.
  float v = turn < 0.5 ? ring - t * 9.0
    : turn < 1.5 ? cos(angle * 6.0) * 2.4 + ring * 0.7 - t * 6.0
    : turn < 2.5 ? angle * 12.0 / 6.28318 + ring * 0.5 - t * 5.0
    : abs(sin(angle * 3.0)) * 5.0 - ring * 0.6 + t * 6.0;
  float bright = 0.35 + 0.65 * abs(sin(fract(v) * 3.14159));
  ink = vec4(inks[int(mod(floor(v), 6.0))], glow > 0.5 ? bright * 0.5 : bright);
  bool shown = share <= grown && share >= hole;
  gl_Position = shown ? vec4(cos(angle) * share * 0.94, -sin(angle) * share * 0.94, 0.0, 1.0) : vec4(9.0, 9.0, 9.0, 1.0);
  gl_PointSize = size * (0.012 + share * 0.017) * (glow > 0.5 ? 3.6 : 1.0);
}`;
const FRAGMENT = `
precision mediump float;
uniform mediump float glow;
varying vec4 ink;
void main() {
  float away = length(gl_PointCoord - 0.5) * 2.0;
  float a = ink.a * (glow > 0.5 ? pow(max(0.0, 1.0 - away), 1.4) : 1.0 - smoothstep(0.86, 1.0, away));
  // The glow only adds light, so its own opacity is nothing.
  gl_FragColor = vec4(ink.rgb * a, glow > 0.5 ? 0.0 : a);
}`;

/**
 * The giant lantern. It runs through every pattern, then clears a disc in the middle
 * (`hole`, as a share of the radius) for the name and keeps turning slowly around it.
 */
export function LightShow({ hole, openAt }: { hole: number; openAt: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const gl = canvas.getContext('webgl', { antialias: false });
    // Without it the name still shows, on its own bright disc.
    if (!gl) return;
    const program = gl.createProgram()!;
    for (const [kind, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('Light show:', gl.getProgramInfoLog(program));
      return;
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, BULBS, gl.STATIC_DRAW);
    const bulb = gl.getAttribLocation(program, 'bulb');
    gl.enableVertexAttribArray(bulb);
    gl.vertexAttribPointer(bulb, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    const at = (name: string) => gl.getUniformLocation(program, name);
    const u = { t: at('t'), turn: at('turn'), grown: at('grown'), hole: at('hole'), size: at('size'), glow: at('glow') };
    gl.uniform3fv(at('inks'), INKS.flatMap((ink) => [1, 3, 5].map((k) => parseInt(ink.slice(k, k + 2), 16) / 255)));

    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now();
    let raf = 0;

    const draw = (now: number) => {
      const t = still ? 99 : (now - start) / 1000;
      const opened = Math.min(1, Math.max(0, (t - openAt) / 0.6));
      const pace = still ? 0 : opened < 1 ? t : openAt + 0.6 + (t - openAt - 0.6) * 0.3;
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(u.t, pace);
      gl.uniform1f(u.turn, Math.floor(pace / 0.72) % 4);
      gl.uniform1f(u.grown, Math.min(1, t / 0.7));
      gl.uniform1f(u.hole, hole * opened);
      for (const glow of [1, 0]) {
        gl.uniform1f(u.glow, glow);
        gl.blendFunc(gl.ONE, glow ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
        gl.drawArrays(gl.POINTS, 0, BULBS.length / 2);
      }
      if (!still) raf = requestAnimationFrame(draw);
    };

    const fit = () => {
      canvas.width = canvas.height = canvas.clientWidth * Math.min(devicePixelRatio, 2);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(u.size, canvas.width);
      if (still) draw(0);
    };
    const watch = new ResizeObserver(fit);
    watch.observe(canvas);
    fit();
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
    };
  }, [hole, openAt]);

  return <canvas ref={ref} className="show-canvas" aria-hidden />;
}

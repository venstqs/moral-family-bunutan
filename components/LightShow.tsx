'use client';

import { useEffect, useRef } from 'react';

const INKS = ['#FF3D77', '#FFC83D', '#FFF6DF', '#33D6A0', '#5FD3E8', '#F0532D'];
const RINGS = 15;
const FOLD = 12;

type Bulb = { ring: number; angle: number };
const BULBS: Bulb[] = Array.from({ length: RINGS }, (_, ring) => {
  const count = FOLD * Math.max(1, Math.round((ring + 3) / 3));
  return Array.from({ length: count }, (_, k) => ({ ring, angle: ((k + (ring % 2) / 2) / count) * Math.PI * 2 }));
}).flat();

/** Which color step a bulb is on. Each pattern keeps the twelve-way symmetry of a San Fernando lantern. */
const PATTERNS: ((b: Bulb, t: number) => number)[] = [
  (b, t) => b.ring - t * 9,
  (b, t) => Math.cos(b.angle * (FOLD / 2)) * 2.4 + b.ring * 0.7 - t * 6,
  (b, t) => (b.angle * FOLD) / (Math.PI * 2) + b.ring * 0.5 - t * 5,
  (b, t) => Math.abs(Math.sin(b.angle * (FOLD / 4))) * 5 - b.ring * 0.6 + t * 6,
];

/**
 * The giant lantern. It runs through every pattern, then clears a disc in the middle
 * (`hole`, as a share of the radius) for the name and keeps turning slowly around it.
 */
export function LightShow({ hole, openAt }: { hole: number; openAt: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const c = canvas.getContext('2d');
    if (!c) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let size = 0;
    let raf = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const t = still ? 99 : (now - start) / 1000;
      const opened = Math.min(1, Math.max(0, (t - openAt) / 0.6));
      const R = size / 2;
      c.clearRect(0, 0, size, size);
      const pace = still ? 0 : opened < 1 ? t : openAt + 0.6 + (t - openAt - 0.6) * 0.3;
      const step = Math.floor(pace / 0.72);
      const pattern = PATTERNS[step % PATTERNS.length];
      const grown = Math.min(1, t / 0.7);
      for (const b of BULBS) {
        const share = (b.ring + 1) / (RINGS + 0.6);
        if (share > grown || share < hole * opened) continue;
        const v = pattern(b, pace);
        const at = ((Math.floor(v) % INKS.length) + INKS.length) % INKS.length;
        const bright = 0.35 + 0.65 * Math.abs(Math.sin((v - Math.floor(v)) * Math.PI));
        const x = R + Math.cos(b.angle) * share * R * 0.96;
        const y = R + Math.sin(b.angle) * share * R * 0.96;
        const r = R * (0.012 + share * 0.017);
        c.fillStyle = INKS[at];
        // Glows add up where they overlap, like real light.
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = bright * 0.22;
        c.beginPath();
        c.arc(x, y, r * 2.3, 0, 7);
        c.fill();
        c.globalCompositeOperation = 'source-over';
        c.globalAlpha = bright;
        c.beginPath();
        c.arc(x, y, r, 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
      if (!still) raf = requestAnimationFrame(draw);
    };

    const fit = () => {
      const scale = Math.min(devicePixelRatio, 2);
      size = canvas.clientWidth;
      canvas.width = canvas.height = size * scale;
      c.setTransform(scale, 0, 0, scale, 0, 0);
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

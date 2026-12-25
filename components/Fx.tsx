'use client';

import { useEffect, useRef, type RefObject } from 'react';

export type Fx = {
  /** A rocket climbs to a point on the screen and bursts there. */
  rocket: (x: number, y: number, fromX?: number, fromY?: number) => void;
  coins: () => void;
};

type Bit = {
  x: number; y: number; vx: number; vy: number;
  life: number; full: number; ink: string; size: number;
  fall: number; drag: number;
  kind: 'spark' | 'flash' | 'rocket' | 'coin';
  boom?: () => void;
};

const INKS = [['#FF5C8A', '#FFF6DF'], ['#FFC83D', '#F0532D'], ['#33D6A0', '#FFF6DF'], ['#5FD3E8', '#FF5C8A'], ['#FFC83D', '#FFF6DF']];
const MOST = 1100;

/** Outlines that a burst flies out into, as points around the middle. */
const SHAPES: ((share: number) => [number, number])[] = [
  // A parol.
  (s) => {
    const at = s * 10;
    const corner = (k: number) => {
      const r = k % 2 ? 0.45 : 1.1;
      const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
      return [r * Math.cos(a), r * Math.sin(a)];
    };
    const [ax, ay] = corner(Math.floor(at));
    const [bx, by] = corner(Math.floor(at) + 1);
    const t = at % 1;
    return [ax + (bx - ax) * t, ay + (by - ay) * t];
  },
  // A heart.
  (s) => {
    const a = s * Math.PI * 2;
    return [Math.sin(a) ** 3, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16];
  },
  // Two rings.
  (s) => {
    const a = s * Math.PI * 4;
    const r = s < 0.5 ? 1.1 : 0.6;
    return [r * Math.cos(a), r * Math.sin(a)];
  },
];

function makeFx(canvas: HTMLCanvasElement): Fx & { stop: () => void } {
  const c = canvas.getContext('2d')!;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let bits: Bit[] = [];
  let raf = 0;
  let last = 0;
  let turn = Math.floor(Math.random() * 4);
  let w = 0;
  let h = 0;

  const fit = () => {
    const scale = Math.min(devicePixelRatio, 1.5);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * scale;
    canvas.height = h * scale;
    c.setTransform(scale, 0, 0, scale, 0, 0);
  };

  const add = (b: Partial<Bit> & Pick<Bit, 'x' | 'y' | 'life' | 'kind'>) => {
    if (bits.length < MOST) bits.push({ vx: 0, vy: 0, ink: '#FFF6DF', size: 2.4, fall: 0, drag: 0, full: b.life, ...b });
  };

  function burst(x: number, y: number) {
    const inks = INKS[Math.floor(Math.random() * INKS.length)];
    const reach = Math.min(1, 0.55 + w / 1800);
    const shape = SHAPES[turn++ % 4];
    add({ x, y, life: 0.35, kind: 'flash', ink: inks[0], size: 170 * reach });
    if (shape) {
      for (let k = 0; k < 120; k++) {
        // Two nested outlines, so the shape reads as solid light.
        const [sx, sy] = shape(((k * 2) % 120) / 120);
        const v = (k < 60 ? 320 : 235) * reach;
        add({ x, y, vx: sx * v, vy: sy * v, life: 1.15 + Math.random() * 0.35, kind: 'spark', ink: inks[k < 60 ? 0 : 1], size: 3, fall: 60, drag: 2.5 });
      }
      for (let k = 0; k < 16; k++) {
        const a = Math.random() * 7;
        const v = Math.random() * 130 * reach;
        add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.9, kind: 'spark', ink: inks[1], fall: 60, drag: 2 });
      }
    } else {
      // A golden willow, trailing down.
      for (let k = 0; k < 84; k++) {
        const a = Math.random() * 7;
        const v = (0.35 + Math.random() * 0.65) * 300 * reach;
        add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.5 + Math.random() * 0.8, kind: 'spark', ink: '#FFC83D', size: 2.2, fall: 130, drag: 1.7 });
      }
    }
  }

  const frame = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.034);
    last = now;
    c.clearRect(0, 0, w, h);
    c.lineCap = 'round';
    const landed: (() => void)[] = [];
    for (const b of bits) {
      b.life -= dt;
      const slow = Math.exp(-b.drag * dt);
      b.vx *= slow;
      b.vy = b.vy * slow + b.fall * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.life <= 0) { if (b.boom) landed.push(b.boom); continue; }
      const left = b.life / b.full;
      c.globalAlpha = Math.min(1, left * 2);
      if (b.kind === 'flash') {
        const r = b.size * (1.3 - left * 0.6);
        const glow = c.createRadialGradient(b.x, b.y, 0, b.x, b.y, r);
        glow.addColorStop(0, b.ink);
        glow.addColorStop(1, `${b.ink}00`);
        c.globalAlpha = left * 0.6;
        c.fillStyle = glow;
        c.fillRect(b.x - r, b.y - r, r * 2, r * 2);
      } else if (b.kind === 'coin') {
        // Spinning: the coin narrows and widens.
        c.fillStyle = b.ink;
        c.beginPath();
        c.ellipse(b.x, b.y, Math.max(1, b.size * Math.abs(Math.cos(b.life * 7 + b.size))), b.size, 0, 0, 7);
        c.fill();
      } else {
        const tail = b.kind === 'rocket' ? 0.09 : 0.075;
        c.strokeStyle = b.ink;
        c.lineWidth = b.size;
        c.beginPath();
        c.moveTo(b.x, b.y);
        c.lineTo(b.x - b.vx * tail, b.y - b.vy * tail);
        c.stroke();
      }
    }
    c.globalAlpha = 1;
    bits = bits.filter((b) => b.life > 0);
    landed.forEach((f) => f());
    // Nothing left to draw: rest until the next one.
    raf = bits.length ? requestAnimationFrame(frame) : 0;
    if (!raf) c.clearRect(0, 0, w, h);
  };

  const go = () => {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };

  const watch = new ResizeObserver(fit);
  watch.observe(canvas);
  fit();

  return {
    rocket(x, y, fromX = x + (Math.random() - 0.5) * 60, fromY = h) {
      if (calm) return;
      const time = 0.55;
      add({ x: fromX, y: fromY, vx: (x - fromX) / time, vy: (y - fromY) / time, life: time, kind: 'rocket', ink: '#FFE2A0', size: 3, boom: () => burst(x, y) });
      go();
    },
    coins() {
      if (calm) return;
      for (let k = 0; k < 90; k++) {
        add({ x: Math.random() * w, y: -20 - Math.random() * h * 0.8, vx: (Math.random() - 0.5) * 40, vy: 120, life: 3.6, kind: 'coin', ink: k % 3 ? '#FFC83D' : '#FFE9A8', size: 6 + Math.random() * 6, fall: 220 });
      }
      go();
    },
    stop() { cancelAnimationFrame(raf); watch.disconnect(); },
  };
}

/** A see-through layer over the whole screen. It draws only while something is in the air. */
export function FxLayer({ fx }: { fx: RefObject<Fx | null> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const made = makeFx(canvas.current!);
    fx.current = made;
    return () => { made.stop(); fx.current = null; };
  }, [fx]);
  return <canvas ref={canvas} className="fx" aria-hidden />;
}

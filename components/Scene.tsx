'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { BoardCluster } from '@/lib/types';
import type { Fx } from './Fx';
import { ParolArt, parolColors } from './ParolArt';
import { chime, firework, horn, snap } from './sound';
import { Street } from './Street';

/** Pixels of pull before the string snaps. */
const SNAP_AT = 78;

type Hung = {
  row: number;
  ax: number; ay: number; // where the string meets the wire
  angle: number; spin: number; // the swing
  ox: number; oy: number; vx: number; vy: number; // how far it is dragged from rest
  rang: number;
};
type Spark = { x: number; y: number; vx: number; vy: number; life: number; ink: string };
type Row = { y: number; from: number; to: number };

const columnsFor = (width: number) => (width < 560 ? 5 : width < 960 ? 7 : 9);
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export type Pick = { ticket: number; from: DOMRect };

export function Scene({ total, lit, mine, picked, canPull, paused, party, clusters, news, fx, fruit, onPick, children }: {
  total: number; lit: ReadonlySet<number>; mine?: number; picked?: number;
  canPull: boolean; paused: boolean; party: number;
  clusters: BoardCluster[]; news: { id: number; text: string } | null;
  fx: React.RefObject<Fx | null>; fruit: (n: number) => React.ReactNode;
  onPick: (p: Pick) => void; children: React.ReactNode;
}) {
  const area = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const els = useRef<(HTMLButtonElement | null)[]>([]);
  const hung = useRef<Hung[]>([]);
  const rows = useRef<Row[]>([]);
  const sparks = useRef<Spark[]>([]);
  const held = useRef<{ i: number; x: number; y: number; moved: boolean } | null>(null);
  const skipClick = useRef(false);
  const pointer = useRef<{ x: number; y: number; at: number } | null>(null);
  const tilt = useRef(0);
  const [columns, setColumns] = useState(5);
  const [ready, setReady] = useState(false);
  const rowCount = Math.ceil(total / columns);

  // Values the animation loop reads without restarting.
  const now = useRef({ picked, paused });
  now.current = { picked, paused };

  // Hang everything. Runs again when the screen or the family changes size.
  useLayoutEffect(() => {
    const box = area.current!;
    const hang = () => {
      const w = box.clientWidth;
      const h = box.clientHeight;
      const cols = columnsFor(w);
      setColumns(cols);
      const count = Math.ceil(total / cols);
      const rowH = h / count;
      const colW = w / cols;
      const sag = w < 560 ? 16 : 38;
      const size = Math.min(colW * 0.9, (rowH - sag * 0.4) * 0.66, 118);
      box.style.setProperty('--d', `${size}px`);
      rows.current = [];
      hung.current = Array.from({ length: total }, (_, i) => {
        const row = Math.floor(i / cols);
        const inRow = Math.min(cols, total - row * cols);
        const k = i - row * cols;
        const ax = w / 2 + (k - (inRow - 1) / 2) * colW;
        const t = ax / w;
        const y = row * rowH + 6;
        rows.current[row] ??= { y, from: row * cols, to: row * cols + inRow - 1 };
        const old = hung.current[i];
        return {
          row, ax, ay: y + sag * 4 * t * (1 - t),
          // First time, they swing in as if just hung.
          angle: old?.angle ?? (calm() ? 0 : (i % 2 ? 0.5 : -0.5)), spin: old?.spin ?? 0,
          ox: 0, oy: old || calm() ? 0 : -h * 0.5 - i * 14, vx: 0, vy: 0, rang: 0,
        };
      });
      const c = canvas.current!;
      const scale = Math.min(devicePixelRatio, 2);
      c.width = w * scale;
      c.height = h * scale;
      c.getContext('2d')?.setTransform(scale, 0, 0, scale, 0, 0);
      setReady(true);
    };
    hang();
    const watch = new ResizeObserver(hang);
    watch.observe(box);
    return () => watch.disconnect();
  }, [total]);

  // The one animation loop: swing, stretch, wires, sparks.
  useEffect(() => {
    const c = canvas.current!.getContext('2d')!;
    const still = calm();
    let raf = 0;
    let last = performance.now();

    const frame = (time: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((time - last) / 1000, 0.032);
      last = time;
      if (now.current.paused) return;
      const box = area.current!;
      // Scrolled past: rest, and save the battery.
      if (box.getBoundingClientRect().bottom < 0) return;
      const w = box.clientWidth;
      const h = box.clientHeight;
      const size = parseFloat(box.style.getPropertyValue('--d'));
      const string = size * 0.2;
      const list = hung.current;
      const grip = held.current;
      c.clearRect(0, 0, w, h);

      // A held parol drags its wire down, and its neighbours with it.
      const dip = (i: number) => {
        if (!grip || list[grip.i]?.row !== list[i].row) return 0;
        return Math.max(0, list[grip.i].oy) * 0.24 / (1 + 0.7 * (i - grip.i) ** 2);
      };

      c.strokeStyle = '#021722';
      c.lineWidth = 2.5;
      for (const r of rows.current) {
        c.beginPath();
        c.moveTo(-10, r.y);
        let px = -10;
        let py = r.y;
        for (let i = r.from; i <= r.to; i++) {
          const x = list[i].ax;
          const y = list[i].ay + dip(i);
          c.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
          px = x;
          py = y;
        }
        c.quadraticCurveTo(px, py, (px + w + 10) / 2, (py + r.y) / 2);
        c.lineTo(w + 10, r.y);
        c.stroke();
      }

      c.lineWidth = 1.5;
      c.strokeStyle = '#FFF6DF';
      list.forEach((p, i) => {
        if (grip?.i === i) {
          p.angle += (-p.ox * 0.003 - p.angle) * 0.25;
          p.spin = 0;
        } else {
          const breeze = still ? 0 : 0.05 * Math.sin(time / 1100 + p.ax * 0.012) + tilt.current;
          p.spin += (-(p.angle - breeze) * 24 - p.spin * 1.15) * dt;
          p.angle += p.spin * dt;
          p.vx += (-p.ox * 170 - p.vx * 9) * dt;
          p.vy += (-p.oy * 170 - p.vy * 9) * dt;
          p.ox += p.vx * dt;
          p.oy += p.vy * dt;
        }
        const el = els.current[i];
        if (!el) return;
        const x = p.ax + p.ox + string * Math.sin(p.angle);
        const y = p.ay + dip(i) + p.oy + string * Math.cos(p.angle);
        el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(-p.angle).toFixed(3)}rad)`;
        if (now.current.picked === i + 1) return;
        c.beginPath();
        c.moveTo(p.ax, p.ay + dip(i));
        c.lineTo(x, y);
        c.stroke();
      });

      sparks.current = sparks.current.filter((s) => s.life > 0);
      for (const s of sparks.current) {
        s.vy += 260 * dt;
        s.vx *= 1 - 1.6 * dt;
        s.vy *= 1 - 1.6 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= dt;
        c.globalAlpha = Math.min(1, s.life * 1.6);
        c.fillStyle = s.ink;
        c.beginPath();
        c.arc(s.x, s.y, 2.6, 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
    };
    raf = requestAnimationFrame(frame);

    // Tilting a phone makes them lean. Phones that ask permission for this simply skip it.
    const lean = (e: DeviceOrientationEvent) => {
      if (e.gamma !== null && !still) tilt.current = Math.max(-0.45, Math.min(0.45, e.gamma / 80));
    };
    addEventListener('deviceorientation', lean);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('deviceorientation', lean);
    };
  }, []);

  // Everyone has pulled, or it is midnight: this many fireworks by themselves.
  useEffect(() => {
    let left = party;
    const timer = setInterval(() => {
      if (left <= 0) return clearInterval(timer);
      if (now.current.paused || document.visibilityState !== 'visible') return;
      left--;
      fx.current?.rocket(innerWidth * (0.1 + Math.random() * 0.8), innerHeight * (0.12 + Math.random() * 0.45));
    }, 900);
    return () => clearInterval(timer);
  }, [party, fx]);

  function burst(x: number, y: number, i: number, count = 30) {
    if (calm()) return;
    const inks = [...parolColors(i), '#FFF6DF'];
    for (let k = 0; k < count; k++) {
      const a = (k / count) * Math.PI * 2;
      const v = 120 + Math.random() * 190;
      sparks.current.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.7 + Math.random() * 0.5, ink: inks[k % 3] });
    }
  }

  // Someone pulled, here or on another phone: light it up and shake its neighbours.
  const wasLit = useRef(lit);
  useEffect(() => {
    const fresh = [...lit].filter((n) => !wasLit.current.has(n));
    wasLit.current = lit;
    const size = parseFloat(area.current!.style.getPropertyValue('--d')) || 60;
    for (const n of fresh) {
      const p = hung.current[n - 1];
      if (!p) continue;
      burst(p.ax, p.ay + size * 0.7, n - 1);
      chime(n - 1, 0.16);
      if (!calm()) hung.current.forEach((q) => { q.spin += (6 * Math.sign(q.ax - p.ax || 1)) / (1 + Math.hypot(q.ax - p.ax, q.ay - p.ay) / 70); });
    }
  }, [lit]);

  function sweep(e: React.PointerEvent) {
    const box = area.current!.getBoundingClientRect();
    const x = e.clientX - box.left;
    const y = e.clientY - box.top;
    const before = pointer.current;
    pointer.current = { x, y, at: e.timeStamp };
    if (held.current || !before || calm()) return;
    const ms = e.timeStamp - before.at;
    if (ms <= 0 || ms > 120) return;
    const speed = Math.max(-2.5, Math.min(2.5, (x - before.x) / ms));
    if (Math.abs(speed) < 0.12) return;
    const size = parseFloat(area.current!.style.getPropertyValue('--d'));
    hung.current.forEach((p, i) => {
      // Check the whole path since the last event, so fast swipes do not skip any.
      const cy = p.ay + size * 0.75;
      const low = Math.min(x, before.x) - size * 0.4;
      const high = Math.max(x, before.x) + size * 0.4;
      if (p.ax < low || p.ax > high || Math.abs(y - cy) > size * 0.6) return;
      p.spin += speed * 1.5;
      if (e.timeStamp - p.rang > 260) {
        p.rang = e.timeStamp;
        chime(i, 0.05 + Math.min(0.09, Math.abs(speed) * 0.05));
      }
    });
  }

  function pluck(i: number) {
    held.current = null;
    snap();
    navigator.vibrate?.(35);
    if (!calm()) hung.current.forEach((q) => { if (q.row === hung.current[i].row) q.vy -= 260; });
    onPick({ ticket: i + 1, from: els.current[i]!.getBoundingClientRect() });
  }

  function letGo() {
    if (!held.current) return;
    // A real drag that stopped short is a change of mind, not a tap.
    skipClick.current = held.current.moved;
    chime(held.current.i);
    held.current = null;
  }

  return (
    <section className="scene" aria-labelledby="title" onPointerMove={sweep}
      onClick={(e) => {
        // Any bit of sky.
        if ((e.target as Element).closest('button')) return;
        firework();
        fx.current?.rocket(e.clientX, e.clientY);
      }}>
      <Sky />
      {children}
      <div ref={area} className={ready ? 'wires ready' : 'wires'} style={{ '--rows': rowCount } as React.CSSProperties}>
        <canvas ref={canvas} aria-hidden />
        <ol>
          {Array.from({ length: total }, (_, i) => {
            const n = i + 1;
            const on = lit.has(n);
            const open = canPull && !on;
            const state = `${on ? ' lit' : ''}${open ? ' open' : ''}${n === mine ? ' mine' : ''}${n === picked ? ' away' : ''}`;
            return (
              <li key={n}>
                <button ref={(el) => { els.current[i] = el; }} className={`lantern${state}`}
                  style={{ '--c': parolColors(i)[0] } as React.CSSProperties}
                  aria-disabled={!open} aria-label={on ? `Parol ${n}, ${n === mine ? 'yours' : 'already pulled'}` : `Pull parol ${n}`}
                  onPointerDown={(e) => {
                    skipClick.current = false;
                    if (!open || e.button !== 0) return;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    held.current = { i, x: e.clientX, y: e.clientY, moved: false };
                  }}
                  onPointerMove={(e) => {
                    const grip = held.current;
                    if (grip?.i !== i) return;
                    const dx = e.clientX - grip.x;
                    const dy = e.clientY - grip.y;
                    if (Math.hypot(dx, dy) > 8) grip.moved = true;
                    const p = hung.current[i];
                    p.ox = dx * 0.6;
                    p.oy = Math.max(-20, dy * 0.75);
                    p.vx = p.vy = 0;
                    if (dy > SNAP_AT || Math.hypot(dx, dy) > SNAP_AT * 1.6) {
                      skipClick.current = true;
                      pluck(i);
                    }
                  }}
                  onPointerUp={letGo}
                  onPointerCancel={letGo}
                  onClick={() => {
                    if (skipClick.current) { skipClick.current = false; return; }
                    if (open) return pluck(i);
                    if (!calm()) hung.current[i].spin += 4;
                    chime(i);
                  }}>
                  <span className="halo" />
                  <ParolArt i={i} label={n} />
                  {n === mine && <span className="yours" aria-hidden>Yours</span>}
                </button>
              </li>
            );
          })}
        </ol>
      </div>
      <Street clusters={clusters} fruit={fruit} launch={(el) => {
        const r = el.getBoundingClientRect();
        firework();
        fx.current?.rocket(innerWidth * (0.2 + Math.random() * 0.6), Math.max(70, r.top - 260 - Math.random() * 160), r.left + r.width / 2, r.top + 10);
      }} />
      {news && <Jeepney key={news.id} text={news.text} />}
    </section>
  );
}

export function Sky() {
  return (
    <div className="sky" aria-hidden>
      <div className="stars" />
      <div className="dawn" />
      <div className="meteor" />
      <div className="cloud" />
      <div className="cloud low" />
      <svg viewBox="0 0 1200 400" preserveAspectRatio="xMidYMax slice">
        <circle className="moon" cx="600" cy="330" r="210" />
        <path className="hill far" d="M0 290Q150 190 330 262T640 236T930 250T1200 200V400H0z" />
        <path className="hill" d="M0 330Q220 262 460 316T860 304T1200 286V400H0z" />
        <g className="palms">
          {[[455, 318, 1], [748, 312, -1], [120, 322, 1], [1080, 300, -1]].map(([x, y, s]) => (
            <g key={x} transform={`translate(${x} ${y}) scale(${s} 1)`}>
              <path d="M-4 40Q6 -20 14 -72l5 1Q14 -20 8 40z" />
              <path d="M17 -72q-34 -22 -56 6q26 -10 56 -6zq-20 -36 -46 -30q26 8 46 30zq2 -38 30 -40q-20 14 -30 40zq32 -26 56 0q-28 -8 -56 0zq30 4 34 36q-12 -24 -34 -36zq-28 8 -28 40q8 -26 28 -40z" />
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}

function Jeepney({ text }: { text: string }) {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const t = setTimeout(horn, 1500);
    return () => clearTimeout(t);
  }, []);
  if (gone) return null;
  return (
    <div className="jeep" onAnimationEnd={(e) => { if (e.target === e.currentTarget) setGone(true); }}>
      <p className="jeep-sign">{text}</p>
      <svg viewBox="0 0 220 84" aria-hidden>
        <path d="M6 16q0 -8 8 -8h126q10 0 14 9l9 19h36q13 0 15 13l2 17H6z" fill="#D3123A" />
        <path d="M6 44h157l36 2q9 1 11 10l1 10H6z" fill="#FFC83D" />
        <path d="M6 52h206v5H6z" fill="#33B679" />
        <path d="M14 16h26v20H14zM46 16h26v20H46zM78 16h26v20H78zM110 16h26l13 20h-39z" fill="#BFF0F5" />
        <path d="M22 36a8 8 0 0 1 16 0zM55 36a8 8 0 0 1 16 0zM84 36a8 8 0 0 1 16 0z" fill="#021722" />
        <path d="M0 2h148v7H0z" fill="#FFF6DF" />
        <path d="M178 36q2 -14 10 -10l4 4 6 -2 -4 8z" fill="#E6F2F4" />
        <circle cx="211" cy="52" r="5" fill="#FFF6DF" />
        {[44, 176].map((x) => (
          <g key={x} className="wheel" style={{ transformOrigin: `${x}px 68px` }}>
            <circle cx={x} cy="68" r="14" fill="#021722" />
            <circle cx={x} cy="68" r="6" fill="#E6F2F4" />
            <path d={`M${x - 6} 68h12M${x} 62v12`} stroke="#021722" strokeWidth="2" />
          </g>
        ))}
      </svg>
    </div>
  );
}

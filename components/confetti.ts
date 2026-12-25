const inks = ['#C9142F', '#FFBE2E', '#F9A3C4', '#FFFFFF', '#1E2266'];

/** One burst of paper scraps over the open dialog. Cleans up after itself. */
export function throwPaper() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'scraps';
  // Inside the dialog, because an open dialog is drawn above the rest of the page.
  (document.querySelector('dialog[open]') ?? document.body).append(canvas);
  const w = innerWidth;
  const h = innerHeight;
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas.remove();
  ctx.scale(scale, scale);
  const bits = Array.from({ length: 90 }, (_, i) => ({
    x: w / 2 + (Math.random() - 0.5) * 120,
    y: h * 0.4,
    vx: (Math.random() - 0.5) * 900,
    vy: -300 - Math.random() * 600,
    a: Math.random() * 6,
    spin: (Math.random() - 0.5) * 12,
    size: 6 + Math.random() * 8,
    ink: inks[i % inks.length],
  }));
  let last = performance.now();
  const end = last + 2600;
  const frame = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.04);
    last = now;
    ctx.clearRect(0, 0, w, h);
    for (const b of bits) {
      b.vy += 1100 * dt;
      b.vx *= 1 - 1.4 * dt;
      b.vy *= 1 - 0.9 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.a += b.spin * dt;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.a);
      ctx.fillStyle = b.ink;
      ctx.fillRect(-b.size / 2, -b.size * 0.8, b.size, b.size * 1.6 * Math.abs(Math.cos(b.a * 1.3)));
      ctx.restore();
    }
    if (now < end) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}

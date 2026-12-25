const POINTS = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 42 : 92;
  const a = (i * Math.PI) / 5 - Math.PI / 2;
  return [110 + r * Math.cos(a), 112 + r * Math.sin(a)] as const;
});
const at = (p: readonly [number, number]) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;

/** Bulbs spaced evenly around the star's outline. All ten sides are the same length. */
function bulb(i: number, total: number) {
  const along = (i / total) * POINTS.length;
  const side = Math.floor(along);
  const [x1, y1] = POINTS[side];
  const [x2, y2] = POINTS[(side + 1) % POINTS.length];
  const t = along - side;
  return { cx: (x1 + (x2 - x1) * t).toFixed(1), cy: (y1 + (y2 - y1) * t).toFixed(1) };
}

/** A Christmas star lantern with one bulb per person. A bulb lights when that person pulls. */
export function Parol({ lit }: { lit: boolean[] }) {
  const count = lit.filter(Boolean).length;
  const full = lit.length > 0 && count === lit.length;
  return (
    // The key restarts the swing each time a bulb lights.
    <svg key={count} className={full ? 'parol full' : 'parol'} viewBox="0 0 220 262" role="img"
      aria-label={`Parol with ${count} of ${lit.length} bulbs lit`}>
      <path className="parol-string" d="M110 0V20" />
      {[POINTS[4], POINTS[6]].map((p) => (
        <path key={p[0]} className="parol-tail" d={`M${at(p)}l-9 64l9 -10l9 10z`} />
      ))}
      {POINTS.map((p, i) => (
        <polygon key={i} className={i % 2 ? 'facet odd' : 'facet'} points={`110,112 ${at(p)} ${at(POINTS[(i + 1) % 10])}`} />
      ))}
      <circle className="parol-heart" cx="110" cy="112" r="17" />
      {lit.map((on, i) => (
        <circle key={i} className={on ? 'bulb on' : 'bulb'} r={on ? 7 : 4.5} {...bulb(i, lit.length)}
          style={{ '--i': i } as React.CSSProperties} />
      ))}
    </svg>
  );
}

/** Capiz colors, as pairs. Five shapes times five pairs gives 25 different parols. */
const PAIRS = [
  ['#FF5C8A', '#D3123A'],
  ['#FFC83D', '#F0532D'],
  ['#FFF6DF', '#33B679'],
  ['#5FD3E8', '#FFF6DF'],
  ['#FFC83D', '#FF5C8A'],
] as const;

export const parolColors = (i: number) => PAIRS[((i % 5) * 3 + Math.floor(i / 5)) % 5];

const f = (n: number) => n.toFixed(1);
const polar = (r: number, turn: number) => {
  const a = turn * Math.PI * 2 - Math.PI / 2;
  return `${f(50 + r * Math.cos(a))},${f(50 + r * Math.sin(a))}`;
};

/** A star of folded facets, light and dark side by side, the way a bamboo parol catches light. */
function Star({ points, outer, inner, a, b }: { points: number; outer: number; inner: number; a: string; b: string }) {
  return Array.from({ length: points * 2 }, (_, k) => {
    const r = (n: number) => (n % 2 ? inner : outer);
    const step = 1 / (points * 2);
    return <polygon key={k} fill={k % 2 ? a : b} points={`50,50 ${polar(r(k), k * step)} ${polar(r(k + 1), (k + 1) * step)}`} />;
  });
}

function Dots({ count, r, size, fill }: { count: number; r: number; size: number; fill: string }) {
  return Array.from({ length: count }, (_, k) => {
    const [cx, cy] = polar(r, k / count).split(',');
    return <circle key={k} className="dot" cx={cx} cy={cy} r={size} fill={fill} />;
  });
}

export function ParolArt({ i, label }: { i: number; label?: string | number }) {
  const [a, b] = parolColors(i);
  const kind = i % 5;
  return (
    <svg className="art" viewBox="0 0 100 128" aria-hidden>
      <g className="tails" fill={a}>
        <path d="M30 78l-6 46 6-6 6 6zM70 78l-6 46 6-6 6 6z" />
        <path d="M30 78l-6 46 6-6zM70 78l-6 46 6-6z" fill={b} />
      </g>
      {kind === 0 && <Star points={5} outer={50} inner={22} a={a} b={b} />}
      {kind === 1 && (
        <>
          <circle cx="50" cy="50" r="44" fill="none" stroke={a} strokeWidth="5" />
          <Star points={5} outer={47} inner={20} a={a} b={b} />
          <Dots count={10} r={44} size={3.4} fill="#FFF6DF" />
        </>
      )}
      {kind === 2 && (
        <>
          <Dots count={12} r={37} size={12} fill={b} />
          <Dots count={12} r={25} size={8.5} fill={a} />
          <circle cx="50" cy="50" r="23" fill={a} />
          <Star points={6} outer={24} inner={14} a={b} b={a} />
        </>
      )}
      {kind === 3 && (
        <>
          <Star points={8} outer={49} inner={29} a={a} b={b} />
          <Star points={8} outer={29} inner={17} a={b} b={a} />
        </>
      )}
      {kind === 4 && (
        <>
          <Star points={6} outer={49} inner={27} a={a} b={b} />
          <Dots count={6} r={41} size={4} fill="#FFF6DF" />
          <Dots count={6} r={16} size={8} fill={b} />
        </>
      )}
      {label !== undefined && (
        <>
          <circle cx="50" cy="50" r="15" fill="#FFF6DF" />
          <text x="50" y="56.5" textAnchor="middle">{label}</text>
        </>
      )}
    </svg>
  );
}

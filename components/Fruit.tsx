'use client';

/** Twelve round fruits on the table at New Year, for a year of plenty. */
export const FRUITS = ['Orange', 'Apple', 'Grapes', 'Watermelon', 'Melon', 'Pomelo', 'Lanzones', 'Chico', 'Guava', 'Calamansi', 'Mangosteen', 'Longan'];
const SKINS = ['#FF9A2E', '#E0243F', '#8E4BB8', '#2E9E57', '#E8C978', '#C7DB5A', '#E6C68A', '#A8683A', '#9CCB4E', '#4FB548', '#6B2A5B', '#C99653'];

const KEY = 'bunutan-fruits';
export const savedFruits = (): number[] => {
  try { return (JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown[]).filter((n): n is number => Number.isInteger(n) && Number(n) >= 0 && Number(n) < 12); } catch { return []; }
};
export const saveFruits = (found: number[]) => {
  try { localStorage.setItem(KEY, JSON.stringify(found)); } catch { /* Private browsing: lasts until reload. */ }
};

export function FruitArt({ n }: { n: number }) {
  const skin = SKINS[n];
  return (
    <svg viewBox="0 0 32 34" aria-hidden>
      {n === 2 ? (
        [[10, 13], [22, 13], [16, 14], [12, 20], [20, 20], [16, 26]].map(([x, y]) => (
          <g key={`${x}${y}`}><circle cx={x} cy={y} r="6" fill={skin} /><circle cx={x - 2} cy={y - 2} r="1.5" fill="#FFF" opacity=".5" /></g>
        ))
      ) : <circle cx="16" cy="19" r="13" fill={skin} />}
      {n === 3 && <path d="M8 9q-4 10 0 20M13 6q-3 13 0 26M19 6q3 13 0 26M24 9q4 10 0 20" fill="none" stroke="#14532D" strokeWidth="2" />}
      {n === 4 && <path d="M5 13q11 5 22 0M3 20q13 5 26 0M10 8q-3 11 1 22M22 8q3 11-1 22" fill="none" stroke="#FFF6DF" strokeWidth="1.3" />}
      {n === 10 && <path d="M16 11q-9-6-9 0 0 4 9 3 9 1 9-3 0-6-9 0z" fill="#7FA845" />}
      {(n === 6 || n === 7 || n === 11) && <path d="M12 27h.1M20 24h.1M23 17h.1M17 29h.1" stroke="#6B3F1D" strokeWidth="2" strokeLinecap="round" />}
      {n !== 2 && <ellipse cx="11" cy="14" rx="4" ry="2.6" fill="#FFF" opacity=".45" transform="rotate(-35 11 14)" />}
      <path d="M15 8q0-4 2-7l2 1q-2 3-2 6z" fill="#6B3F1D" />
      {n !== 10 && <path d="M18 5q6-5 10-1-4 5-10 1z" fill="#33B679" />}
    </svg>
  );
}

export function LuckTray({ found, again }: { found: number[]; again: () => void }) {
  const all = found.length === 12;
  return (
    <section className="luck">
      <h2>{all ? 'Swerte! You found all 12' : 'Find the 12 round fruits'}</h2>
      <p>
        {all ? 'The table is full, and so is your new year.'
          : 'Round fruits at New Year bring good luck. Twelve are hiding on this page. Tap each one you spot.'}
      </p>
      <ol>
        {FRUITS.map((name, n) => (
          <li key={name} className={found.includes(n) ? 'got' : ''}>
            <FruitArt n={n} />
            <span className="sr">{name}, {found.includes(n) ? 'found' : 'still hiding'}</span>
          </li>
        ))}
      </ol>
      {all && <button className="link" onClick={again}>Hide them again</button>}
    </section>
  );
}

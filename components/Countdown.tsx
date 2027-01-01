'use client';

import { useEffect, useState } from 'react';
import { bigMoment, isNewYear } from '@/lib/season';

const DAY = 864e5;

/**
 * Counts down to the party. A party on December 31 counts down to midnight instead,
 * because that is the moment everyone is waiting for. Times are Manila time.
 */
export function Countdown({ date, onZero }: { date: string; onZero: () => void }) {
  const newYear = isNewYear(date);
  const target = bigMoment(date);
  // Empty on the server, whose clock is not this phone's clock.
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setLeft(target - Date.now());
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [target]);

  const over = left !== null && left <= 0;
  const recent = over && left > -DAY;
  useEffect(() => { if (recent) onZero(); }, [recent, onZero]);

  if (over) return recent ? <p className="zero">{newYear ? 'Manigong Bagong Taon!' : 'Today is the day!'}</p> : null;

  const s = Math.floor((left ?? 0) / 1000);
  const parts: [string, number][] = [['days', Math.floor(s / 86400)], ['hours', Math.floor(s / 3600) % 24], ['min', Math.floor(s / 60) % 60], ['sec', s % 60]];
  return (
    <div className={`countdown${left === null ? ' waiting' : ''}${s < 10 && left !== null ? ' last' : ''}`} role="timer">
      <p className="sr">{parts[0][1]} days {newYear ? 'until New Year' : 'until the party'}</p>
      <div className="clock" aria-hidden>
        {parts.map(([unit, n]) => (
          <span key={unit} className="tile">
            <b key={n}>{String(n).padStart(2, '0')}</b>
            <small>{unit}</small>
          </span>
        ))}
      </div>
      <p aria-hidden>{newYear ? 'until New Year' : 'until the party'}</p>
    </div>
  );
}

'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { bigMoment, daysLeft, isNewYear, manilaMonth } from '@/lib/season';
import { FxLayer, type Fx } from './Fx';
import { ParolArt } from './ParolArt';
import { Sky } from './Scene';
import { chime, firework } from './sound';
import { SoundSwitch } from './SoundSwitch';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** What everyone sees between parties. It needs no code, so it must never show names or the address. */
export function Closed({ date, serverNow, pulled }: { date: string; serverNow: number; pulled: number }) {
  // The server's clock first, so the first paint matches. This phone's clock after that.
  const [now, setNow] = useState(serverNow);
  const fx = useRef<Fx>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);

  const here = now >= bigMoment(date);
  const days = daysLeft(date, now);
  const month = manilaMonth(now);
  const day = new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

  // The day itself: the sky goes off by itself.
  useEffect(() => {
    if (!here) return;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') fx.current?.rocket(innerWidth * (0.1 + Math.random() * 0.8), innerHeight * (0.1 + Math.random() * 0.45));
    }, 900);
    return () => clearInterval(timer);
  }, [here]);

  return (
    <main className="gate closed" onClick={(e) => {
      if ((e.target as Element).closest('a, button')) return;
      firework();
      fx.current?.rocket(e.clientX, e.clientY);
    }}>
      <Sky />
      <h1>{here ? (isNewYear(date) ? 'Manigong Bagong Taon!' : 'Today is the day!') : 'See you next year!'}</h1>
      <div className="prize lit day-parol">
        <span className="halo" />
        <ParolArt i={3} />
        <p className="face"><b>{days}</b> {days === 1 ? 'day' : 'days'} to go</p>
      </div>
      <p className="until">The next Moral Family Bunutan is on {day}.</p>
      {pulled > 0 && <p>Salamat, pamilya! You lit {pulled} {pulled === 1 ? 'parol' : 'parols'} this time.</p>}
      <ol className="months" aria-label="One parol lights up each month">
        {MONTHS.map((name, i) => (
          <li key={name}>
            <button className={i <= month ? 'lit' : ''} aria-label={`${name}, ${i <= month ? 'lit' : 'not lit yet'}`} onClick={() => chime(i)}>
              <ParolArt i={i} />
              <span aria-hidden>{name}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="foot">
        <SoundSwitch />
        <Link className="link" href="/admin">Organizer</Link>
      </div>
      <FxLayer fx={fx} />
    </main>
  );
}

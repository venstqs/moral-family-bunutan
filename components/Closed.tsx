'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { bigMoment, daysLeft, isNewYear } from '@/lib/season';
import { ParolArt } from './ParolArt';
import { Sky } from './Scene';
import { SoundSwitch } from './SoundSwitch';

/** What everyone sees between parties. It needs no code, so it must never show names or the address. */
export function Closed({ date, serverNow, pulled }: { date: string; serverNow: number; pulled: number }) {
  // The server's clock first, so the first paint matches. This phone's clock after that.
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);

  const here = now >= bigMoment(date);
  const days = daysLeft(date, now);
  const day = new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

  return (
    <main className="gate closed">
      <Sky />
      <h1>{here ? (isNewYear(date) ? 'Manigong Bagong Taon!' : 'Today is the day!') : 'See you next year!'}</h1>
      <div className="prize lit day-parol">
        <span className="halo" />
        <ParolArt i={3} />
        <p className="face"><b>{days}</b> {days === 1 ? 'day' : 'days'} to go</p>
      </div>
      <p className="until">The next Moral Family Bunutan is on {day}.</p>
      {pulled > 0 && <p>Salamat, pamilya! You lit {pulled} {pulled === 1 ? 'parol' : 'parols'} this time.</p>}
      <div className="foot">
        <SoundSwitch />
        <Link className="link" href="/admin">Organizer</Link>
      </div>
    </main>
  );
}

'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { saveWishlist, signOut } from '@/app/actions';
import type { Board, EventInfo, Me } from '@/lib/types';
import { PullDialog, type DialogMode } from './PullDialog';
import { Scene } from './Scene';
import { setSound, soundOn } from './sound';

const REFRESH_MS = 8000;

export function Bunutan({ initialBoard, initialMe }: { initialBoard: Board; initialMe: Me | null }) {
  const [board, setBoard] = useState(initialBoard);
  const [me, setMe] = useState(initialMe);
  const [dialog, setDialog] = useState<DialogMode | null>(null);
  const [news, setNews] = useState<{ id: number; text: string } | null>(null);
  const before = useRef(initialBoard);

  const refresh = useCallback(async () => {
    try {
      const r = await fetch('/api/board', { cache: 'no-store' });
      if (r.status === 401) location.reload();
      else if (r.ok) setBoard(await r.json());
    } catch { /* Offline for a moment: keep what is on screen and try again next time. */ }
  }, []);

  useEffect(() => {
    const tick = () => { if (document.visibilityState === 'visible') void refresh(); };
    const timer = setInterval(tick, REFRESH_MS);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, [refresh]);

  const people = board.clusters.flatMap((c) => c.members);
  const pulled = people.filter((p) => p.hasPulled).length;
  const done = people.length > 0 && pulled === people.length;
  const total = Math.max(people.length, ...board.tickets);
  const canPull = board.event.is_open && !me?.bunot;
  const mine = me?.bunot?.ticket;
  // Scene compares sets to spot new lights, so only build a new one when the tickets change.
  const key = [...new Set([...board.tickets, ...(mine && !dialog ? [mine] : [])])].sort((a, b) => a - b).join();
  const lit = useMemo(() => new Set(key ? key.split(',').map(Number) : []), [key]);

  // The jeepney carries the news when someone else pulls.
  useEffect(() => {
    const had = new Set(before.current.clusters.flatMap((c) => c.members).filter((m) => m.hasPulled).map((m) => m.id));
    before.current = board;
    const names = board.clusters.flatMap((c) => c.members)
      .filter((m) => m.hasPulled && !had.has(m.id) && m.id !== me?.id).map((m) => m.name);
    if (names.length) setNews({ id: Date.now(), text: `${new Intl.ListFormat('en').format(names)} just pulled!` });
  }, [board, me?.id]);

  let line = 'Grab an unlit parol and pull it down. Inside is who you give a gift to.';
  if (!people.length) line = 'The family list is not in yet. Check back soon.';
  else if (done) line = 'Every parol is lit. Everyone has someone to shop for!';
  else if (mine) line = `Parol ${mine} is yours. Keep the name to yourself!`;
  else if (!board.event.is_open) line = 'The draw is not open yet. You can write your wishlist now.';

  return (
    <main className="home" style={{ '--glow': people.length ? pulled / people.length : 0 } as React.CSSProperties}>
      <Scene total={total} lit={lit} mine={mine} picked={dialog?.kind === 'pull' ? dialog.ticket : undefined}
        canPull={canPull} paused={dialog !== null} done={done} clusters={board.clusters} news={dialog ? null : news}
        onPick={(p) => setDialog({ kind: 'pull', ...p })}>
        <header className="sign">
          <h1 id="title">{board.event.title}</h1>
          <Details event={board.event} />
          <p className="line">{line}</p>
        </header>
      </Scene>
      <p className="sr" role="status">{news?.text}</p>

      <div className="below">
        {me ? (
          <Mine me={me} setMe={setMe} showBunot={() => setDialog({ kind: 'again' })} />
        ) : people.length > 0 && (
          <section className="who">
            <h2>{pulled ? 'Already pulled?' : 'Got a wishlist?'}</h2>
            <p>Pick your name to {pulled ? 'see your bunot again or ' : ''}write your wishlist.</p>
            <button className="btn" onClick={() => setDialog({ kind: 'signin' })}>Pick my name</button>
          </section>
        )}

        {people.length > 0 && (
          <section className="roll">
            <h2>{pulled} of {people.length} have pulled</h2>
            {board.clusters.filter((c) => c.members.length).map((c) => (
              <div key={c.id} className="roll-cluster">
                <h3>{c.name}</h3>
                <ul>
                  {c.members.map((m) => (
                    <li key={m.id} className={m.hasPulled ? 'has-pulled' : ''}>
                      {m.name}{m.hasPulled && <span className="sr"> has pulled</span>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        )}
        <SoundSwitch />
      </div>

      {dialog && (
        <PullDialog mode={dialog} board={board} me={me} setMe={setMe} refresh={refresh}
          onClose={() => { setDialog(null); void refresh(); }} />
      )}
    </main>
  );
}

function SoundSwitch() {
  const [on, setOn] = useState(true);
  useEffect(() => setOn(soundOn()), []);
  return (
    <button className="link sound" onClick={() => { setSound(!on); setOn(!on); }}>
      {on ? 'Turn sound off' : 'Turn sound on'}
    </button>
  );
}

function Details({ event }: { event: EventInfo }) {
  const date = event.event_date
    ? new Date(`${event.event_date}T00:00:00Z`).toLocaleDateString('en-US', {
        weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC',
      })
    : '';
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });
  const days = event.event_date ? Math.round((Date.parse(event.event_date) - Date.parse(today)) / 864e5) : -1;
  const when = [date, event.event_time].filter(Boolean).join(', ');
  const left = days === 0 ? 'Today!' : days === 1 ? 'Tomorrow' : days > 1 ? `${days} days to go` : '';
  if (!when && !event.place && !event.budget && !event.note) return null;
  return (
    <div className="details">
      <dl>
        {when && <div><dt>When</dt><dd>{when}{left && <em suppressHydrationWarning>{left}</em>}</dd></div>}
        {event.place && <div><dt>Where</dt><dd>{event.place}</dd></div>}
        {event.budget && <div><dt>Budget</dt><dd>{event.budget}</dd></div>}
      </dl>
      {event.note && <p>{event.note}</p>}
    </div>
  );
}

function Mine({ me, setMe, showBunot }: { me: Me; setMe: (m: Me | null) => void; showBunot: () => void }) {
  const [busy, start] = useTransition();
  const [status, setStatus] = useState('');
  const box = useRef<HTMLTextAreaElement>(null);

  const save = () => start(async () => {
    const r = await saveWishlist(box.current?.value ?? '');
    if (r.ok) { setMe(r.data); setStatus('Wishlist saved'); return; }
    setStatus(r.error);
    if (r.code === 'signed_out') setMe(null);
  });

  return (
    <section className="mine-panel">
      <h2>Hi, {me.name}!</h2>
      {me.bunot && (
        <div className="my-bunot">
          <button className="btn" onClick={showBunot}>Show my bunot</button>
          <p className="hint">Check that nobody is looking over your shoulder.</p>
        </div>
      )}
      <form onSubmit={(e) => { e.preventDefault(); save(); }}>
        <label htmlFor="wish">Your wishlist</label>
        <p className="hint" id="wish-hint">Only the person who pulls your name can read this. Sizes and colors help.</p>
        <textarea id="wish" ref={box} key={me.id} defaultValue={me.wishlist} maxLength={500} rows={4}
          aria-describedby="wish-hint" onChange={() => setStatus('')} />
        <div className="row">
          <button className="btn quiet" disabled={busy}>{busy ? 'Saving' : 'Save wishlist'}</button>
          <span role="status">{status}</span>
        </div>
      </form>
      <button className="link" onClick={() => start(async () => { await signOut(); setMe(null); })}>
        Not {me.name}? Switch person
      </button>
    </section>
  );
}

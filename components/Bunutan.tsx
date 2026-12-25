'use client';

import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { saveWishlist, signOut } from '@/app/actions';
import type { Board, EventInfo, Me } from '@/lib/types';
import { Parol } from './Parol';
import { PullDialog, type DialogMode } from './PullDialog';
import { setSound, soundOn } from './sound';
import { Wishlist } from './Wishlist';

const REFRESH_MS = 8000;

export function Bunutan({ initialBoard, initialMe }: { initialBoard: Board; initialMe: Me | null }) {
  const [board, setBoard] = useState(initialBoard);
  const [me, setMe] = useState(initialMe);
  const [dialog, setDialog] = useState<DialogMode | null>(null);
  const [falling, setFalling] = useState<ReadonlySet<number>>(new Set());
  const [news, setNews] = useState('');
  const before = useRef(initialBoard);

  // When a refresh brings new pulls, tear those tabs off here too and say who it was.
  useEffect(() => {
    const old = before.current;
    before.current = board;
    const torn = board.tickets.filter((t) => !old.tickets.includes(t));
    if (!torn.length) return;
    setFalling((f) => new Set([...f, ...torn]));
    const had = new Set(old.clusters.flatMap((c) => c.members).filter((m) => m.hasPulled).map((m) => m.id));
    const names = board.clusters.flatMap((c) => c.members)
      .filter((m) => m.hasPulled && !had.has(m.id) && m.id !== me?.id).map((m) => m.name);
    if (names.length) setNews(`${names.join(' and ')} just pulled a tab`);
  }, [board, me?.id]);

  useEffect(() => {
    if (!news) return;
    const timer = setTimeout(() => setNews(''), 5000);
    return () => clearTimeout(timer);
  }, [news]);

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
  const taken = new Set(board.tickets);
  const tabs = Math.max(people.length, ...board.tickets);
  const canPull = board.event.is_open && !me?.bunot;

  let line = 'Pick any tab and pull. The name inside is who you give a gift to.';
  if (!people.length) line = 'The family list is not in yet. Check back soon.';
  else if (done) line = 'Every tab is pulled. Everyone has someone to shop for.';
  else if (me?.bunot) line = `You pulled tab ${me.bunot.ticket}. Keep the name to yourself.`;
  else if (!board.event.is_open) line = 'The draw is not open yet. You can write your wishlist now.';

  return (
    <main className="page">
      <section className="card board-card" aria-labelledby="title">
        <header className="card-head">
          <h1 id="title">{board.event.title}</h1>
          <Details event={board.event} />
        </header>
        <div className="board">
          <p className="board-line">{line}</p>
          <ol className="tabs">
            {Array.from({ length: tabs }, (_, i) => i + 1).map((n) => {
              const mine = me?.bunot?.ticket === n;
              return (
                <li key={n} style={{ '--i': n } as React.CSSProperties}>
                  {falling.has(n) && <span className="tab falling" aria-hidden><span>{n}</span></span>}
                  {taken.has(n) || mine ? (
                    <span className={mine ? 'tab gone mine' : 'tab gone'}>
                      <span className="sr">Tab {n}, {mine ? 'yours' : 'pulled'}</span>
                      {mine && <span className="mine-mark" aria-hidden>Yours</span>}
                    </span>
                  ) : (
                    <button className="tab" disabled={!canPull} aria-label={`Pull tab ${n}`}
                      onClick={() => setDialog({ kind: 'pull', ticket: n })}>
                      <span>{n}</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
          <SoundSwitch />
        </div>
      </section>

      <div className="side">
        {me ? (
          <Mine me={me} setMe={setMe} />
        ) : people.length > 0 && (
          <section className="who">
            <h2>{pulled ? 'Already pulled?' : 'Got a wishlist?'}</h2>
            <p>Pick your name to {pulled ? 'see your bunot again or ' : ''}write your wishlist.</p>
            <button className="btn" onClick={() => setDialog({ kind: 'signin' })}>Pick my name</button>
          </section>
        )}

        {people.length > 0 && (
          <section className="roll">
            <Parol lit={people.map((p) => p.hasPulled)} />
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
      </div>

      <p className={news && !dialog ? 'toast news' : 'toast empty'} role="status">{!dialog && news}</p>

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

function Mine({ me, setMe }: { me: Me; setMe: (m: Me | null) => void }) {
  const [shown, setShown] = useState(false);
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
      <h2>Hi, {me.name}</h2>
      {me.bunot && (
        <div className="my-bunot">
          <button className="btn" aria-expanded={shown} onClick={() => setShown(!shown)}>
            {shown ? 'Hide my bunot' : 'Show my bunot'}
          </button>
          {shown ? (
            <div className="slip">
              <p className="fold">You are giving to</p>
              <p className="fold slip-name">{me.bunot.name}</p>
              <p className="fold">{me.bunot.cluster}</p>
              <div className="fold"><Wishlist name={me.bunot.name} text={me.bunot.wishlist} /></div>
            </div>
          ) : <p className="hint">Check that nobody is looking over your shoulder.</p>}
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

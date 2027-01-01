'use client';

import { useState } from 'react';
import { seasonOver } from '@/lib/season';
import type { Board, People } from '@/lib/types';
import { ParolArt } from './ParolArt';

type View = 'all' | 'latest' | 'waiting' | 'wishes';

const when = (iso: string) => new Date(iso).toLocaleString('en-US', {
  month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Manila',
  // Some browsers put a special narrow space before AM and PM.
}).replace(/\u202f/g, ' ');

export function Dashboard({ board, people, names, setNames, peeked, peek, busy, say }: {
  board: Board; people: People;
  names: boolean; setNames: (on: boolean) => void;
  /** People whose bunot was opened one at a time: member id to who they got. */
  peeked: Record<string, string>; peek: (id: string) => void;
  busy: boolean; say: (ok: boolean, text: string) => void;
}) {
  const [view, setView] = useState<View>('all');

  const everyone = board.clusters.flatMap((c, i) => c.members.map((m) => ({ ...m, ...people[m.id], cluster: c.name, house: i % 5 })));
  const byId = new Map(everyone.map((p) => [p.id, p]));
  const pickedBy = new Map(everyone.filter((p) => p.givesTo).map((p) => [p.givesTo!, p]));
  const pulled = everyone.filter((p) => p.pulledAt).sort((a, b) => Date.parse(b.pulledAt!) - Date.parse(a.pulledAt!));
  const waiting = everyone.filter((p) => !p.pulledAt);
  const wishers = everyone.filter((p) => p.wishlist);
  const byTicket = new Map(pulled.map((p) => [p.ticket, p]));
  const closed = seasonOver(board.event.event_date, Date.now());
  const parols = Math.max(everyone.length, ...board.tickets);

  if (!everyone.length) return <section><p>Nobody is on the family list yet. Add them under Family.</p></section>;

  async function remind() {
    const list = new Intl.ListFormat('en').format(waiting.map((p) => p.name));
    const text = `${board.event.title}: still waiting for ${list} to pull a parol! ${location.origin}`;
    try {
      await navigator.clipboard.writeText(text);
      say(true, 'Reminder copied. Paste it in the group chat.');
    } catch {
      say(false, 'Copying did not work in this browser.');
    }
  }

  const row = (p: (typeof everyone)[number], showCluster: boolean) => {
    const got = p.givesTo ? byId.get(p.givesTo) : undefined;
    const giver = pickedBy.get(p.id);
    const seen = got ? `${got.name}, ${got.cluster}` : peeked[p.id];
    return (
      <li key={p.id} className={p.pulledAt ? 'pulled' : ''}>
        <span className="who-cell"><b>{p.name}</b>{showCluster && <small>{p.cluster}</small>}</span>
        <span className="state">
          <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden>
            {p.pulledAt
              ? <><circle cx="10" cy="10" r="10" fill="#1B7A4B" /><path d="M5.5 10.5l3 3 6-7" fill="none" stroke="#FFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></>
              : <circle cx="10" cy="10" r="8.5" fill="none" stroke="#6B8791" strokeWidth="2" strokeDasharray={p.hasPin ? undefined : '3.4 3.4'} />}
          </svg>
          <span>{p.pulledAt ? <>Pulled parol {p.ticket}<small>{when(p.pulledAt)}</small></> : p.hasPin ? 'Has a PIN, not pulled yet' : 'Not started'}</span>
        </span>
        <span className="wishes">{p.wishlist ? 'Wishlist written' : 'No wishlist yet'}</span>
        <span className="secret">
          {p.pulledAt && (seen
            ? <span>Gives to <b>{seen}</b></span>
            : <button className="link" disabled={busy} onClick={() => peek(p.id)} aria-label={`Show who ${p.name} gives to`}>Show who they got</button>)}
          {names && <span>{giver ? <>Picked by <b>{giver.name}</b></> : 'Not picked yet'}</span>}
        </span>
        {p.wishlist && <p className="wish-text"><b>Wants:</b> {p.wishlist}</p>}
      </li>
    );
  };

  return (
    <>
      <section className="progress">
        {closed && <p><b>The site is closed until the next party.</b> The family sees a countdown. To open it again, go to Event, reset the draw, set the new date, then open the draw.</p>}
        {!closed && !board.event.is_open && <p><b>The draw is closed.</b> Nobody can pull until you open it under Event.</p>}
        <p className="figure"><strong>{pulled.length}</strong> of {everyone.length} have pulled</p>
        <ol aria-hidden>
          {Array.from({ length: parols }, (_, i) => {
            const by = byTicket.get(i + 1);
            return <li key={i} className={by ? 'lit' : ''} title={by ? `Parol ${i + 1}: ${by.name}` : `Parol ${i + 1}: still on the wire`}><ParolArt i={i} label={i + 1} /></li>;
          })}
        </ol>
        <p>
          {pulled[0] ? `Latest: ${pulled[0].name}, ${when(pulled[0].pulledAt!)}. ` : 'Nobody has pulled yet. '}
          {wishers.length} of {everyone.length} wrote a wishlist.
        </p>
        {waiting.length > 0 && board.event.is_open && !closed && (
          <button className="btn" onClick={remind}>Copy a reminder for {waiting.length === 1 ? waiting[0].name : `the ${waiting.length} left`}</button>
        )}
      </section>

      <section>
        <div className="people-head">
          <h2>Who got whom</h2>
          <button className={names ? 'btn quiet' : 'btn'} disabled={busy || (!names && !pulled.length)} onClick={() => setNames(!names)}>
            {names ? 'Hide the names' : 'Show all the names'}
          </button>
        </div>
        <p className="hint">
          {names ? 'Everyone’s bunot is showing, including yours. Mind who is behind you.'
            : 'Hidden for now, so you do not spoil your own surprise. You can also open one person at a time.'}
        </p>
        <div className="views" role="group" aria-label="Show">
          {([['all', 'By cluster'], ['latest', 'Latest pulls'], ['waiting', `Not yet pulled (${waiting.length})`], ['wishes', `Wishlists (${wishers.length})`]] as const).map(([v, label]) => (
            <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>{label}</button>
          ))}
        </div>

        {view === 'all' && board.clusters.filter((c) => c.members.length).map((c) => {
          const members = everyone.filter((p) => p.cluster === c.name);
          return (
            <div key={c.id} className={`people roll-cluster house-${members[0].house}`}>
              <h3>{c.name}<small>{members.filter((p) => p.pulledAt).length} of {members.length} pulled</small></h3>
              <ul>{members.map((p) => row(p, false))}</ul>
            </div>
          );
        })}
        {view === 'latest' && (pulled.length
          ? <div className="people"><ul>{pulled.map((p) => row(p, true))}</ul></div>
          : <p>Nobody has pulled yet. New pulls show up here by themselves.</p>)}
        {view === 'waiting' && (waiting.length
          ? <div className="people"><ul>{waiting.map((p) => row(p, true))}</ul></div>
          : <p>Everyone has pulled!</p>)}
        {view === 'wishes' && (wishers.length
          ? <div className="people"><ul>{wishers.map((p) => row(p, true))}</ul></div>
          : <p>Nobody has written a wishlist yet.</p>)}
      </section>
    </>
  );
}

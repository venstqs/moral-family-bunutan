'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState, useTransition } from 'react';
import {
  addPeople, getPairs, leaveAdmin, remove, rename, resetDraw, resetPin, saveEvent, setOpen,
} from '@/app/admin/actions';
import { parseFamily } from '@/lib/parse';
import type { Board, Pair, Result } from '@/lib/types';

export function Admin({ initial }: { initial: Board }) {
  const router = useRouter();
  const [board, setBoard] = useState(initial);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [text, setText] = useState('');
  const [pairs, setPairs] = useState<Pair[] | null>(null);
  const [busy, start] = useTransition();

  const act = (work: () => Promise<Result<Board>>, done: string, then?: () => void) => start(async () => {
    const r = await work();
    if (r.ok) {
      setBoard(r.data);
      setMessage({ ok: true, text: done });
      then?.();
    } else {
      setMessage({ ok: false, text: r.error });
      if (r.code === 'no_admin') router.refresh();
    }
  });

  const people = board.clusters.flatMap((c) => c.members);
  const pulled = board.tickets.length;
  const tooBig = board.clusters.find((c) => c.members.length * 2 > people.length);
  const preview = useMemo(() => parseFamily(text), [text]);
  const previewCount = preview.reduce((n, c) => n + c.members.length, 0);
  const open = board.event.is_open;

  let advice = '';
  if (!pulled && tooBig) advice = `${tooBig.name} has more people than all the other clusters combined, so the draw cannot work yet.`;
  else if (!open && people.length > 1) advice = 'Open it when the family list is complete.';

  function togglePairs() {
    if (pairs) return setPairs(null);
    if (!confirm('Show every pair, including your own?')) return;
    start(async () => {
      const r = await getPairs();
      if (r.ok) setPairs(r.data);
      else setMessage({ ok: false, text: r.error });
    });
  }

  return (
    <main className="admin">
      <header>
        <h1>Organizer</h1>
        <nav>
          <Link href="/">See the board</Link>
          <button className="link" onClick={() => start(async () => { await leaveAdmin(); router.refresh(); })}>Sign out</button>
        </nav>
      </header>

      <section className="admin-draw">
        <h2>{open ? 'The draw is open' : 'The draw is closed'}</h2>
        <p>{pulled} of {people.length} have pulled. {advice}</p>
        <div className="row">
          <button className="btn" disabled={busy || (!open && (people.length < 2 || !board.feasible))}
            onClick={() => act(() => setOpen(!open), open ? 'Draw closed' : 'Draw opened')}>
            {open ? 'Close the draw' : 'Open the draw'}
          </button>
          {pulled > 0 && (
            <button className="btn danger" disabled={busy} onClick={() => {
              if (confirm(`Erase all ${pulled} pulls and close the draw? Everyone will need to pull again.`)) {
                act(resetDraw, 'Draw reset', () => setPairs(null));
              }
            }}>Reset the draw</button>
          )}
        </div>
      </section>

      <section>
        <h2>Event details</h2>
        <form className="event-form" onSubmit={(e) => {
          e.preventDefault();
          const form = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
          act(() => saveEvent(form), 'Event details saved');
        }}>
          <label>Title<input name="title" defaultValue={board.event.title} maxLength={60} required /></label>
          <label>Date<input name="event_date" type="date" defaultValue={board.event.event_date ?? ''} /></label>
          <label>Time<input name="event_time" defaultValue={board.event.event_time} maxLength={40} placeholder="6:00 PM" /></label>
          <label>Place<input name="place" defaultValue={board.event.place} maxLength={120} /></label>
          <label>Budget<input name="budget" defaultValue={board.event.budget} maxLength={40} placeholder="₱500" /></label>
          <label className="wide">Note for everyone<input name="note" defaultValue={board.event.note} maxLength={300} /></label>
          <button className="btn" disabled={busy}>Save details</button>
        </form>
      </section>

      <section>
        <h2>Add family</h2>
        <form onSubmit={(e) => {
          e.preventDefault();
          act(() => addPeople(text), 'Family list updated', () => setText(''));
        }}>
          <label htmlFor="paste">Clusters and names</label>
          <p className="hint" id="paste-hint">
            One cluster per line, with a colon after its name. People in the same cluster never pull each other.
          </p>
          <textarea id="paste" rows={6} value={text} onChange={(e) => setText(e.target.value)} aria-describedby="paste-hint"
            placeholder={'Cluster one: Ana, Ben, Carlo\nCluster two: Dina, Efren'} />
          {preview.length > 0 && (
            <ul className="preview">
              {preview.map((c) => <li key={c.name}><b>{c.name}</b> {c.members.join(', ') || 'no names yet'}</li>)}
            </ul>
          )}
          <button className="btn" disabled={busy || !preview.length}>
            {previewCount ? `Add ${previewCount} ${previewCount === 1 ? 'person' : 'people'}` : 'Add family'}
          </button>
        </form>
      </section>

      <section>
        <h2>Family list</h2>
        {!board.clusters.length && <p>Nobody here yet. Paste the names above.</p>}
        <div className="admin-clusters">
          {board.clusters.map((c) => (
            <div key={c.id}>
              <div className="admin-cluster-head">
                <h3>{c.name} ({c.members.length})</h3>
                <RowButtons busy={busy} name={c.name}
                  onRename={(to) => act(() => rename('cluster', c.id, to), 'Renamed')}
                  onRemove={() => {
                    if (confirm(`Remove ${c.name} and everyone in it?`)) act(() => remove('cluster', c.id), `${c.name} removed`);
                  }} />
              </div>
              <ul>
                {c.members.map((m) => (
                  <li key={m.id}>
                    <span>{m.name}<small>{m.hasPulled ? 'Pulled' : m.hasPin ? 'PIN set' : 'Not started'}</small></span>
                    <span className="row">
                      {m.hasPin && (
                        <button className="link" disabled={busy} onClick={() => {
                          if (confirm(`Reset the PIN for ${m.name}? The next person to pick that name sets a new one, so do this with ${m.name} beside you.`)) {
                            act(() => resetPin(m.id), `PIN reset for ${m.name}`);
                          }
                        }}>Reset PIN</button>
                      )}
                      <RowButtons busy={busy} name={m.name}
                        onRename={(to) => act(() => rename('member', m.id, to), 'Renamed')}
                        onRemove={() => {
                          if (confirm(`Remove ${m.name}?`)) act(() => remove('member', m.id), `${m.name} removed`);
                        }} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {pulled > 0 && (
        <section>
          <h2>Who has whom</h2>
          <p>For emergencies. If you are joining the exchange, this will spoil it for you too.</p>
          <button className="btn quiet" disabled={busy} onClick={togglePairs}>{pairs ? 'Hide pairs' : 'Show pairs'}</button>
          {pairs && (
            <table>
              <thead><tr><th>Giver</th><th>Gives to</th></tr></thead>
              <tbody>
                {pairs.map((p) => (
                  <tr key={`${p.giverCluster}/${p.giver}`}>
                    <td>{p.giver} <small>{p.giverCluster}</small></td>
                    <td>{p.receiver} <small>{p.receiverCluster}</small></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      <p className={message ? `toast ${message.ok ? '' : 'bad'}` : 'toast empty'} role="status">
        {message?.text}
        {message && <button className="link" onClick={() => setMessage(null)}>Dismiss</button>}
      </p>
    </main>
  );
}

function RowButtons({ name, busy, onRename, onRemove }: {
  name: string; busy: boolean; onRename: (to: string) => void; onRemove: () => void;
}) {
  return (
    <span className="row">
      <button className="link" disabled={busy} aria-label={`Rename ${name}`} onClick={() => {
        const to = prompt('New name', name)?.trim();
        if (to && to !== name) onRename(to);
      }}>Rename</button>
      <button className="link" disabled={busy} aria-label={`Remove ${name}`} onClick={onRemove}>Remove</button>
    </span>
  );
}

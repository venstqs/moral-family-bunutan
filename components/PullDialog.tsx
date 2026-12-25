'use client';

import { useEffect, useRef, useState } from 'react';
import { pullTab, signInAs } from '@/app/actions';
import type { Board, BoardMember, Me } from '@/lib/types';
import { throwPaper } from './confetti';
import { cheer } from './sound';
import { Strip } from './Strip';
import { Wishlist } from './Wishlist';

export type DialogMode = { kind: 'pull'; ticket: number } | { kind: 'signin' };
type Step = 'who' | 'pin' | 'strip' | 'folded' | 'reveal';

export function PullDialog({ mode, board, me, setMe, refresh, onClose }: {
  mode: DialogMode; board: Board; me: Me | null; setMe: (m: Me | null) => void;
  refresh: () => Promise<void>; onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState<Step>(me ? 'strip' : 'who');
  const [who, setWho] = useState<BoardMember | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [fresh, setFresh] = useState(false);

  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
  }, []);

  // Each step replaces the last, so move focus to its heading for screen readers.
  useEffect(() => { ref.current?.querySelector<HTMLElement>('[data-focus]')?.focus(); }, [step]);

  function closeToWishlist() {
    ref.current?.close();
    // Wait for the dialog to go, or it would take focus back.
    setTimeout(() => document.getElementById('wish')?.focus(), 50);
  }

  async function submitPin(pin: string) {
    if (!who) return;
    setBusy(true);
    setError('');
    const r = await signInAs(who.id, pin);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setMe(r.data);
    if (r.data.bunot) setStep('reveal');
    else if (mode.kind === 'pull') setStep('strip');
    else closeToWishlist();
  }

  async function tear(): Promise<boolean> {
    if (mode.kind !== 'pull') return false;
    setError('');
    const [r] = await Promise.all([pullTab(mode.ticket), new Promise((f) => setTimeout(f, 650))]);
    if (!r.ok) {
      setError(r.error);
      if (r.code === 'signed_out') { setMe(null); setStep('who'); }
      void refresh();
      return false;
    }
    setMe(r.data);
    setFresh(true);
    setStep('folded');
    return true;
  }

  function unfold() {
    setStep('reveal');
    cheer();
    throwPaper();
  }

  return (
    <dialog ref={ref} className={`pull step-${step}`} onClose={onClose} aria-label="Your bunot">
      <button className="close" onClick={() => ref.current?.close()} aria-label="Close">
        <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden>
          <path d="M4 4l12 12M16 4L4 16" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </button>

      {step === 'who' && (
        <>
          <h2 tabIndex={-1} data-focus>Who are you?</h2>
          <p className="error" role="alert">{error}</p>
          <div className="names">
            {board.clusters.filter((c) => c.members.length).map((c) => (
              <div key={c.id}>
                <h3>{c.name}</h3>
                <ul>
                  {c.members.map((m) => (
                    <li key={m.id}>
                      <button onClick={() => { setWho(m); setError(''); setStep('pin'); }}>{m.name}</button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </>
      )}

      {step === 'pin' && who && (
        <form className="pin" onSubmit={(e) => {
          e.preventDefault();
          void submitPin(String(new FormData(e.currentTarget).get('pin') ?? ''));
        }}>
          <h2>{who.hasPin ? `Welcome back, ${who.name}` : `Hi, ${who.name}`}</h2>
          <label htmlFor="pin">{who.hasPin ? 'Your 4-digit PIN' : 'Make a 4-digit PIN'}</label>
          <p className="hint" id="pin-hint">
            {who.hasPin ? 'Forgot it? The organizer can reset it for you.'
              : 'It keeps your bunot secret. You will need it to look again on another phone.'}
          </p>
          <input id="pin" name="pin" data-focus inputMode="numeric" pattern="[0-9]{4}" maxLength={4} required
            type="password" autoComplete="off" title="4 digits" aria-describedby="pin-hint pin-error" />
          <p className="error" id="pin-error" role="alert">{error}</p>
          <button className="btn" disabled={busy}>{busy ? 'Checking' : 'Continue'}</button>
          <button type="button" className="link" onClick={() => { setError(''); setStep('who'); }}>
            I am not {who.name}
          </button>
        </form>
      )}

      {step === 'strip' && mode.kind === 'pull' && (
        <>
          <h2 tabIndex={-1} data-focus>Pull it down</h2>
          <Strip ticket={mode.ticket} onTear={tear} />
          <p className="error" role="alert">{error}</p>
          {error && <button className="btn quiet" onClick={() => ref.current?.close()}>Back to the board</button>}
        </>
      )}

      {step === 'folded' && mode.kind === 'pull' && (
        <div className="folded">
          <h2>Nobody looking?</h2>
          <button className="packet" onClick={unfold} data-focus aria-label="Open the slip">
            <span>{mode.ticket}</span>
          </button>
          <button className="btn" onClick={unfold}>Open it</button>
        </div>
      )}

      {step === 'reveal' && me?.bunot && (
        <>
          <h2 tabIndex={-1} data-focus className="sr">You are giving to {me.bunot.name}, {me.bunot.cluster}</h2>
          <div className="slip big">
            <p className="fold">{fresh ? `Tab ${me.bunot.ticket} says you are giving to` : 'You are giving to'}</p>
            <p className="fold slip-name" aria-hidden>
              {[...me.bunot.name].map((ch, i) => (
                <span key={i} className="ink" style={{ '--i': i } as React.CSSProperties}>{ch}</span>
              ))}
            </p>
            <p className="fold">{me.bunot.cluster}</p>
          </div>
          <div className="after">
            <Wishlist name={me.bunot.name} text={me.bunot.wishlist} />
            <button className="btn" onClick={() => (fresh && !me.wishlist ? closeToWishlist() : ref.current?.close())}>
              {fresh && !me.wishlist ? 'Now write my wishlist' : 'Done'}
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}

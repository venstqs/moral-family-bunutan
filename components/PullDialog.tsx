'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { pullTab, signInAs } from '@/app/actions';
import type { Board, BoardMember, Me } from '@/lib/types';
import { FxLayer, type Fx } from './Fx';
import { LightShow } from './LightShow';
import { ParolArt, parolColors } from './ParolArt';
import type { Pick } from './Scene';
import { firework, powerUp, showTune } from './sound';
import { Wishlist } from './Wishlist';

export type DialogMode = ({ kind: 'pull' } & Pick) | { kind: 'signin' } | { kind: 'again' };
type Step = 'who' | 'pin' | 'light' | 'reveal';

const POWER_UP_MS = 1200;
/** Seconds of light show before the name. Matches the four bars of the tune. */
const NAME_AT = 2.9;
/** Share of the lantern that opens up for the name. */
const HOLE = 0.6;

export function PullDialog({ mode, board, me, setMe, refresh, onClose }: {
  mode: DialogMode; board: Board; me: Me | null; setMe: (m: Me | null) => void;
  refresh: () => Promise<void>; onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const parol = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<Step>(mode.kind === 'again' ? 'reveal' : me ? 'light' : 'who');
  const [who, setWho] = useState<BoardMember | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [fresh, setFresh] = useState(false);
  const [told, setTold] = useState('');
  const fx = useRef<Fx>(null);

  // Runs once, when the dialog opens.
  useLayoutEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    // The parol flies here from the wire it was pulled off.
    if (mode.kind !== 'pull' || !parol.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const to = parol.current.getBoundingClientRect();
    const x = mode.from.left + mode.from.width / 2 - (to.left + to.width / 2);
    const y = mode.from.top + mode.from.height / 2 - (to.top + to.height / 2);
    parol.current.animate(
      [
        { transform: `translate(${x}px, ${y}px) scale(${mode.from.width / to.width})` },
        { transform: `translate(${x * 0.4}px, ${y * 0.4 + 40}px) scale(.8) rotate(-24deg)`, offset: 0.45 },
        { transform: 'none' },
      ],
      { duration: 650, easing: 'cubic-bezier(.2, .9, .3, 1.15)' },
    );
  }, []);

  // Each step replaces the last, so move focus along for keyboards and screen readers.
  useEffect(() => { ref.current?.querySelector<HTMLElement>('[data-focus]')?.focus(); }, [step]);

  // Fireworks go off around the lantern as the name opens.
  useEffect(() => {
    if (step !== 'reveal') return;
    const at = (fresh ? NAME_AT : 0.5) * 1000 - 500;
    const spots = [[0.2, 0.16], [0.82, 0.2], [0.5, 0.09], [0.14, 0.42], [0.88, 0.5], [0.3, 0.1], [0.72, 0.12]];
    const timers = spots.slice(0, fresh ? 7 : 3).map(([x, y], k) => setTimeout(() => {
      if (fresh && k < 4) firework();
      fx.current?.rocket(innerWidth * x, innerHeight * y);
    }, at + k * 420));
    return () => timers.forEach(clearTimeout);
  }, [step, fresh]);

  const close = () => ref.current?.close();

  /** Says that they pulled, never who. */
  async function tellEveryone() {
    const text = `I lit my parol! \u{1F31F} ${board.event.title}: ${location.origin}`;
    try {
      if (navigator.share) return await navigator.share({ text });
      await navigator.clipboard.writeText(text);
      setTold('Copied. Paste it in the group chat.');
    } catch (e) {
      if (!(e instanceof Error && e.name === 'AbortError')) setTold('Sharing did not work on this phone.');
    }
  }

  function closeToWishlist() {
    close();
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
    else if (mode.kind === 'pull') setStep('light');
    else closeToWishlist();
  }

  async function light() {
    if (mode.kind !== 'pull' || busy) return;
    setBusy(true);
    setError('');
    powerUp();
    const [r] = await Promise.all([pullTab(mode.ticket), new Promise((f) => setTimeout(f, POWER_UP_MS))]);
    setBusy(false);
    if (!r.ok) {
      setError(r.error);
      if (r.code === 'signed_out') { setMe(null); setStep('who'); }
      void refresh();
      return;
    }
    setMe(r.data);
    setFresh(true);
    setStep('reveal');
    showTune();
  }

  const bunot = me?.bunot;
  const openAt = fresh ? NAME_AT : 0.5;
  const longest = Math.max(4, ...(bunot?.name.split(/\s+/).map((w) => w.length) ?? []));

  return (
    <dialog ref={ref} className={`stage step-${step}`} onClose={onClose} aria-label="Your bunot">
      <FxLayer fx={fx} />
      <button className="close" onClick={close} aria-label="Close">
        <svg viewBox="0 0 20 20" width="22" height="22" aria-hidden>
          <path d="M4 4l12 12M16 4L4 16" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </button>

      {mode.kind === 'pull' && step !== 'reveal' && (
        <div ref={parol} className={busy && step === 'light' ? 'prize charging' : 'prize'}
          style={{ '--c': parolColors(mode.ticket - 1)[0] } as React.CSSProperties}>
          <span className="halo" />
          <ParolArt i={mode.ticket - 1} label={mode.ticket} />
        </div>
      )}

      {step === 'who' && (
        <div className="panel">
          <h2 tabIndex={-1} data-focus>{mode.kind === 'pull' ? 'Got it! Who are you?' : 'Who are you?'}</h2>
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
        </div>
      )}

      {step === 'pin' && who && (
        <form className="panel pin" onSubmit={(e) => {
          e.preventDefault();
          void submitPin(String(new FormData(e.currentTarget).get('pin') ?? ''));
        }}>
          <h2>{who.hasPin ? `Welcome back, ${who.name}` : `Hi, ${who.name}!`}</h2>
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

      {step === 'light' && mode.kind === 'pull' && (
        <div className="panel light-panel">
          <h2>Nobody looking?</h2>
          <p>The name shows up when you light it.</p>
          <p className="error" role="alert">{error}</p>
          {error
            ? <button className="btn" onClick={close}>Pick another parol</button>
            : <button className="btn big" data-focus disabled={busy} onClick={light}>{busy ? 'Lighting up' : 'Light my parol'}</button>}
        </div>
      )}

      {step === 'reveal' && bunot && (
        <div className="reveal" style={{ '--open': `${openAt}s` } as React.CSSProperties}>
          <h2 tabIndex={-1} data-focus className="sr">You are giving to {bunot.name}, {bunot.cluster}</h2>
          <div className="show">
            <div className="rays" />
            <LightShow hole={HOLE} openAt={openAt} />
            <div className="show-name" aria-hidden>
              <span>You are giving to</span>
              <strong style={{ '--letters': longest } as React.CSSProperties}>
                {bunot.name.split(' ').map((word, w) => (
                  <span key={w}><span className="word">
                    {[...word].map((letter, k) => <i key={k} style={{ '--n': k + w * 4 } as React.CSSProperties}>{letter}</i>)}
                  </span>{' '}</span>
                ))}
              </strong>
              <span>{bunot.cluster}</span>
            </div>
          </div>
          <div className="after">
            <Wishlist name={bunot.name} text={bunot.wishlist} />
            <button className="btn big" onClick={() => (fresh && !me.wishlist ? closeToWishlist() : close())}>
              {fresh && !me.wishlist ? 'Now write my wishlist' : 'Done'}
            </button>
            <button className="link" onClick={tellEveryone}>Tell the group chat I pulled</button>
            <p className="hint" role="status">{told || 'It never says who you got.'}</p>
          </div>
        </div>
      )}
    </dialog>
  );
}

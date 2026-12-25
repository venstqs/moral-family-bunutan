'use client';

import { useRef, useState } from 'react';
import { rip } from './sound';

const TEAR_AT = 120;

/** One paper tab, big enough to drag. Past TEAR_AT pixels the perforation gives way. */
export function Strip({ ticket, onTear }: { ticket: number; onTear: () => Promise<boolean> }) {
  const paper = useRef<HTMLDivElement>(null);
  const startY = useRef<number | null>(null);
  const [state, setState] = useState<'idle' | 'held' | 'torn'>('idle');

  const move = (y: number) => paper.current?.style.setProperty('--pull', `${y}px`);

  async function tear() {
    if (state === 'torn') return;
    startY.current = null;
    setState('torn');
    rip();
    navigator.vibrate?.(35);
    if (!(await onTear())) {
      move(0);
      setState('idle');
    }
  }

  function letGo() {
    if (startY.current === null) return;
    startY.current = null;
    move(0);
    setState('idle');
  }

  return (
    <div className="strip-area">
      <div className="pocket">
        <div ref={paper} className={`strip ${state}`}
          onPointerDown={(e) => {
            if (state === 'torn') return;
            e.currentTarget.setPointerCapture(e.pointerId);
            startY.current = e.clientY;
            setState('held');
          }}
          onPointerMove={(e) => {
            if (startY.current === null) return;
            const y = Math.max(0, e.clientY - startY.current);
            // The paper resists: it moves less than the finger until it tears.
            move(y * 0.45);
            if (y > TEAR_AT) void tear();
          }}
          onPointerUp={letGo}
          onPointerCancel={letGo}
        >
          <span className="strip-number">{ticket}</span>
          <svg className="strip-arrow" viewBox="0 0 24 40" aria-hidden>
            <path d="M12 2v32M3 25l9 10 9-10" fill="none" stroke="currentColor" strokeWidth="3.5"
              strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
      <button className="btn" disabled={state === 'torn'} onClick={() => { move(40); void tear(); }}>
        {state === 'torn' ? 'Unfolding' : `Pull tab ${ticket}`}
      </button>
    </div>
  );
}

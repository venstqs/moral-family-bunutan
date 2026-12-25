'use client';

import { useEffect, useState } from 'react';
import type { BoardCluster } from '@/lib/types';
import { bark, bells, carol, knock, sizzle } from './sound';

/** Something on the street that reacts when tapped: it moves (class `go`) and may say something. */
function Tap({ className, label, says, ms = 1800, onTap, children }: {
  className: string; label: string; says?: string; ms?: number; onTap: (el: HTMLElement) => void; children: React.ReactNode;
}) {
  const [run, setRun] = useState(0);
  useEffect(() => {
    if (!run) return;
    const t = setTimeout(() => setRun(0), ms);
    return () => clearTimeout(t);
  }, [run, ms]);
  return (
    <button className={`tap ${className}${run ? ' go' : ''}`} aria-label={label}
      onClick={(e) => { onTap(e.currentTarget); setRun((n) => n + 1); }}>
      {children}
      {run > 0 && says && <span key={run} className="say" role="status">{says}</span>}
    </button>
  );
}

export function Street({ clusters, fruit, launch }: {
  clusters: BoardCluster[]; fruit: (n: number) => React.ReactNode; launch: (el: HTMLElement) => void;
}) {
  return (
    <div className="street">
      <Bunting />
      <div className="houses">
        <Church />
        {clusters.filter((c) => c.members.length).map((c, i) => {
          const pulled = c.members.filter((m) => m.hasPulled).length;
          return (
            <Tap key={c.id} className={`house house-${i % 5}`} label={`${c.name}: ${pulled} of ${c.members.length} have pulled`}
              says={pulled === c.members.length ? 'All done!' : `${pulled} of ${c.members.length} pulled`} onTap={knock}>
              {/* One window per person. It lights when that person has pulled. */}
              <span className="roof" />
              <span className="wall">
                {c.members.map((m) => <span key={m.id} className={m.hasPulled ? 'window on' : 'window'} />)}
              </span>
              <span className="ground"><span className="door" /></span>
              <span className="house-name">{c.name}</span>
            </Tap>
          );
        })}
        {fruit(0)}{fruit(1)}{fruit(2)}{fruit(3)}
      </div>
      <div className="plaza">
        <Carolers />
        <Stall />
        <Tap className="kwitis" label="Launch a firework" ms={700} onTap={launch}>
          <svg viewBox="0 0 40 90" aria-hidden>
            <path d="M12 52h16l3 8v24q0 4-4 4H13q-4 0-4-4V60z" fill="#33B679" />
            <path d="M14 64h5v18h-5z" fill="#8FE3BE" />
            <g className="stick">
              <path d="M19 30h2v52h-2z" fill="#C58B4A" />
              <path d="M14 14h12v24H14z" fill="#FF5C8A" />
              <path d="M14 20h12v4H14zM14 29h12v4H14z" fill="#FFF6DF" />
              <path d="M12 14 20 2l8 12z" fill="#FFC83D" />
            </g>
          </svg>
        </Tap>
        <Dog />
        {fruit(4)}{fruit(5)}{fruit(6)}{fruit(7)}
      </div>
      <p className="road">Tap around. Everything here does something, even the sky.</p>
    </div>
  );
}

/** Party flags strung over the street. One tile is one sagging string of seven. */
function Bunting() {
  const inks = ['#FF5C8A', '#FFC83D', '#5FD3E8', '#FFF6DF', '#33B679', '#F0532D', '#FFC83D'];
  const y = (x: number) => 4 + 22 * 4 * (x / 210) * (1 - x / 210);
  return (
    <svg className="bunting" aria-hidden>
      <pattern id="flags" width="210" height="60" patternUnits="userSpaceOnUse">
        <path d="M0 4Q105 48 210 4" fill="none" stroke="#021722" strokeWidth="2" />
        {inks.map((ink, k) => {
          const x = k * 30 + 4;
          return <path key={k} d={`M${x} ${y(x)}L${x + 22} ${y(x + 22)}L${x + 11} ${y(x + 11) + 24}z`} fill={ink} />;
        })}
      </pattern>
      <rect width="100%" height="60" fill="url(#flags)" />
    </svg>
  );
}

function Church() {
  return (
    <Tap className="church" label="Ring the church bells" says="Ding dong!" ms={3200} onTap={bells}>
      <svg viewBox="0 0 220 250" aria-hidden>
        {/* The nave front, with a curved top like the old stone churches. */}
        <path d="M78 250V120q0-10 10-12 16-4 18-22 2-20 34-20t34 20q2 18 18 22 10 2 10 12v130z" fill="#6A5A7E" />
        <path d="M78 250V120q0-10 10-12h104q10 2 10 12v5H86v125z" fill="#594A6E" />
        <path d="M84 158h112v6H84zM100 164h7v86h-7zM173 164h7v86h-7z" fill="#85749A" />
        <circle cx="140" cy="108" r="19" fill="#2D2442" />
        <g className="rose">
          {['#FF5C8A', '#FFC83D', '#5FD3E8', '#33D6A0', '#FF5C8A', '#FFC83D', '#5FD3E8', '#33D6A0'].map((ink, k) => (
            <path key={k} d="M140 108l-5-15q5-3 10 0z" fill={ink} transform={`rotate(${k * 45} 140 108)`} />
          ))}
        </g>
        <path d="M137 42h6v8h8v5h-8v13h-6V55h-8v-5h8z" fill="#FFE2A0" />
        {/* The bell tower. */}
        <path d="M22 250V96h52v154z" fill="#75648A" />
        <path d="M22 250V96h10v154z" fill="#594A6E" />
        <path d="M16 92h64v8H16zM18 150h60v6H18z" fill="#8F7DA5" />
        <path d="M24 92q0-34 24-42 24 8 24 42z" fill="#594A6E" />
        <path d="M46 26h4v7h7v4h-7v14h-4V37h-7v-4h7z" fill="#FFE2A0" />
        <path d="M32 146v-24q0-14 16-14t16 14v24z" fill="#2D2442" />
        <g className="bell">
          <path d="M47 110h2v6h-2z" fill="#A8631F" />
          <path d="M37 138q4-4 4-12 0-11 7-11t7 11q0 8 4 12z" fill="#FFC83D" />
          <circle cx="48" cy="140" r="3" fill="#A8631F" />
        </g>
      </svg>
    </Tap>
  );
}

/** Three kids out caroling, with a can for a drum and bottle caps for a tambourine. */
function Carolers() {
  const kids = [
    { x: 26, shirt: '#F0532D', skin: '#A86A42', hat: '#33B679' },
    { x: 68, shirt: '#FFC83D', skin: '#C08552', hat: '#D3123A' },
    { x: 110, shirt: '#5FD3E8', skin: '#9A5D38', hat: '#FF5C8A' },
  ];
  return (
    <Tap className="carolers" label="Hear the carolers" says="Namamasko po!" ms={4600} onTap={carol}>
      <svg viewBox="0 0 138 104" aria-hidden>
        {kids.map((k, i) => (
          <g key={k.x} className="kid" style={{ animationDelay: `${i * 0.12}s` }}>
            <path d={`M${k.x - 8} 82h6v18h-6zM${k.x + 2} 82h6v18h-6z`} fill={k.skin} />
            <path d={`M${k.x - 11} 100h10v4h-10zM${k.x + 1} 100h10v4h-10z`} fill="#021722" />
            <path d={`M${k.x - 12} 86q-1-32 12-32t12 32z`} fill={k.shirt} />
            <circle cx={k.x} cy="42" r="14" fill={k.skin} />
            <path d={`M${k.x - 14} 38q0-14 14-14t14 14q-14-6-28 0z`} fill="#021722" />
            <path d={`M${k.x - 13} 31q3-18 20-22-4 8 6 22-13-5-26 0z`} fill={k.hat} />
            <circle cx={k.x + 8} cy="9" r="4" fill="#FFF6DF" />
            <circle cx={k.x - 5} cy="42" r="1.8" fill="#021722" />
            <circle cx={k.x + 5} cy="42" r="1.8" fill="#021722" />
            <ellipse className="mouth" cx={k.x} cy="49" rx="3.4" ry="3" fill="#5B1020" />
          </g>
        ))}
        <g className="shake">
          <circle cx="47" cy="66" r="8" fill="none" stroke="#C58B4A" strokeWidth="3.5" />
          {[0, 90, 180, 270].map((a) => <circle key={a} cx="47" cy="58" r="2.4" fill="#E6F2F4" transform={`rotate(${a} 47 66)`} />)}
        </g>
        <path d="M99 66h22v18H99z" fill="#E6F2F4" />
        <path d="M99 71h22v7H99z" fill="#D3123A" />
        <g className="shake"><path d="M96 54l10 12M124 54l-10 12" stroke="#C58B4A" strokeWidth="3" strokeLinecap="round" /></g>
      </svg>
    </Tap>
  );
}

function Stall() {
  return (
    <Tap className="stall" label="Order a bibingka" says="Mainit pa!" ms={2600} onTap={sizzle}>
      <svg viewBox="0 0 150 124" aria-hidden>
        <path d="M18 40h6v80h-6zM126 40h6v80h-6z" fill="#8A5A2E" />
        <path d="M24 42h102v42H24z" fill="#3A1E22" />
        <circle cx="75" cy="54" r="26" fill="#FFC83D" opacity=".28" />
        <circle cx="75" cy="48" r="5" fill="#FFF6DF" />
        <path d="M74 38h2v7h-2z" fill="#021722" />
        {/* Clay ovens, coals above and below. */}
        {[48, 102].map((x) => (
          <g key={x}>
            <path d={`M${x - 14} 68h28l-4 16h-20z`} fill="#B4532A" />
            <path d={`M${x - 15} 64h30v5h-30z`} fill="#D9713C" />
            <path className="coal" d={`M${x - 10} 60h20v4h-20z`} fill="#FF7A2E" />
          </g>
        ))}
        <g className="cake">
          <ellipse cx="75" cy="80" rx="15" ry="5" fill="#2E8A4E" />
          <ellipse cx="75" cy="77" rx="12" ry="5" fill="#FFC83D" />
          <ellipse cx="75" cy="76" rx="8" ry="3" fill="#FFE9A8" />
        </g>
        <path d="M10 84h130v8H10z" fill="#C58B4A" />
        <path d="M14 92h122v28H14z" fill="#D3123A" />
        <text x="75" y="112" textAnchor="middle">Bibingka</text>
        <path d="M2 42 26 8h98l24 34q-6 5-12 0-6 5-12 0-6 5-12 0-6 5-12 0-6 5-12 0-6 5-12 0-6 5-12 0-6 5-12 0-6 5-12 0-6 5-12 0-6 5-12 0-6 5-12 0z" fill="#C58B4A" />
        <path d="M26 8h98l5 7H21zM16 23h118l5 6H11z" fill="#E0AE6C" />
        {[44, 74, 104].map((x, i) => (
          <path key={x} className="steam" style={{ animationDelay: `${i * 0.3}s` }} d={`M${x} 58q-7-8 0-16t0-16`} />
        ))}
      </svg>
    </Tap>
  );
}

function Dog() {
  return (
    <Tap className="dog" label="Pet the dog" says="Aw aw!" ms={1400} onTap={bark}>
      <svg viewBox="0 0 92 70" aria-hidden>
        <path className="tail" d="M20 40Q4 34 8 18" fill="none" stroke="#B87333" strokeWidth="6" strokeLinecap="round" />
        <path d="M22 44h7v24h-7zM33 46h7v22h-7zM52 46h7v22h-7zM62 44h7v24h-7z" fill="#9A5D28" />
        <path d="M16 42q0-12 14-12h28q14 0 14 14 0 8-10 8H28q-12 0-12-10z" fill="#B87333" />
        <path d="M34 52q12 5 26 0-4 5-13 5t-13-5z" fill="#FFF6DF" />
        <path d="M60 36h12v7H59z" fill="#D3123A" />
        <circle cx="66" cy="45" r="3" fill="#FFC83D" />
        <path d="M56 24q0-14 14-14 9 0 12 8l8 4q2 1 1 5-2 7-13 7-4 6-12 4-10-3-10-14z" fill="#B87333" />
        <path d="M80 24q10-2 11 3-2 7-13 7z" fill="#FFF6DF" />
        <path d="M58 14 54 0l14 10z" fill="#7A4519" />
        <path d="M68 11 71 0l7 13z" fill="#9A5D28" />
        <circle cx="74" cy="20" r="2.2" fill="#021722" />
        <circle cx="90" cy="24" r="2.6" fill="#021722" />
      </svg>
    </Tap>
  );
}

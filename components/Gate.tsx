'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { enterFamily } from '@/app/actions';
import { enterAdmin } from '@/app/admin/actions';

export function Gate({ kind }: { kind: 'family' | 'admin' }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, start] = useTransition();
  const family = kind === 'family';

  return (
    <main className="gate">
      <div className="card gate-card">
        <header className="card-head">
          <h1>{family ? 'Moral Family Bunutan' : 'Organizer'}</h1>
        </header>
        <form
          className="gate-form"
          // An action, not onSubmit: a tap before the page has loaded is held and sent
          // later, where a plain form would put the code in the web address.
          action={(form) => start(async () => {
            const r = await (family ? enterFamily : enterAdmin)(String(form.get('code') ?? ''));
            if (r.ok) router.refresh();
            else setError(r.error);
          })}
        >
          <label htmlFor="code">{family ? 'Family code' : 'Organizer code'}</label>
          <p className="hint" id="code-hint">
            {family ? 'It was sent in the family group chat.' : 'Only the person running the bunutan has this.'}
          </p>
          <input id="code" name="code" type={family ? 'text' : 'password'} required autoComplete="off"
            autoCapitalize="none" aria-describedby="code-hint code-error" />
          <p className="error" id="code-error" role="alert">{error}</p>
          <button className="btn" disabled={busy}>{busy ? 'Checking' : 'Open the bunutan'}</button>
        </form>
      </div>
    </main>
  );
}

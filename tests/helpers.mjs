import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { readdirSync, readFileSync } from 'node:fs';
import { after } from 'node:test';

const folder = new URL('../supabase/migrations/', import.meta.url);
const migration = readdirSync(folder).sort().map((file) => readFileSync(new URL(file, folder), 'utf8')).join('\n');

let shared;
after(() => shared?.close());

// Starting Postgres takes seconds, so each test file starts one and empties it between tests.
export async function freshDb() {
  if (!shared) {
    shared = new PGlite();
    await shared.exec('create role anon; create role authenticated; create role service_role bypassrls;');
    await shared.exec(migration);
  }
  const db = shared;
  await db.exec(`reset role;
    truncate public.bunutan_draws, public.bunutan_members, public.bunutan_clusters, public.bunutan_attempts;
    update public.bunutan_event set is_open = false;`);
  // Run as the role the real site uses, so missing grants show up here.
  await db.exec('set role service_role;');
  const call = async (fn, args = {}) => {
    const keys = Object.keys(args);
    const list = keys.map((k, i) => `${k} => $${i + 1}`).join(', ');
    const { rows } = await db.query(`select public.${fn}(${list}) as v`, keys.map((k) => args[k]));
    return rows[0].v;
  };
  // Stands in for autovacuum, which the embedded Postgres does not have.
  // Each statement goes on its own: VACUUM refuses to run in a transaction.
  const vacuum = async () => {
    await db.exec('reset role');
    await db.exec('vacuum public.bunutan_draws');
    await db.exec('vacuum public.bunutan_event');
    await db.exec('set role service_role');
  };
  return { db, call, vacuum };
}

export const family = (sizes) =>
  sizes.map((n, c) => ({ name: `C${c}`, members: Array.from({ length: n }, (_, i) => `c${c}p${i}`) }));

export const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export async function people(call) {
  const board = await call('bunutan_board');
  return board.clusters.flatMap((c) => c.members.map((m) => ({ ...m, cluster: c.name })));
}

// Plays the whole draw 25 times, in a random order each time.
export async function checkRoster(sizes) {
  const { call, vacuum } = await freshDb();
  await call('bunutan_add_people', { p: JSON.stringify(family(sizes)) });
  for (let round = 0; round < 25; round++) {
    await call('bunutan_set_open', { p_open: true });
    const all = shuffle(await people(call));
    const tickets = shuffle(all.map((_, i) => i + 1));
    for (const [i, p] of all.entries()) {
      await call('bunutan_draw', { p_giver: p.id, p_ticket: tickets[i] });
    }
    const pairs = await call('bunutan_pairs');
    assert.equal(pairs.length, all.length);
    assert.equal(new Set(pairs.map((p) => p.receiverCluster + p.receiver)).size, all.length);
    for (const p of pairs) assert.notEqual(p.giverCluster, p.receiverCluster);
    await call('bunutan_reset_draw');
    await vacuum();
  }
}

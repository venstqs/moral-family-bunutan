import test from 'node:test';
import assert from 'node:assert/strict';
import { freshDb, family, people } from './helpers.mjs';

test('names are spread evenly for the first person to pull', async () => {
  const { call, vacuum } = await freshDb();
  await call('bunutan_add_people', { p: JSON.stringify(family([2, 2, 2])) });
  const me = (await people(call))[0];
  const seen = {};
  const rounds = 800;
  for (let i = 0; i < rounds; i++) {
    await call('bunutan_set_open', { p_open: true });
    const r = await call('bunutan_draw', { p_giver: me.id, p_ticket: 1 });
    seen[r.bunot.name] = (seen[r.bunot.name] ?? 0) + 1;
    await call('bunutan_reset_draw');
    if (i % 25 === 0) await vacuum();
  }
  assert.equal(Object.keys(seen).length, 4);
  // Expected 200 each, standard deviation about 12.
  for (const n of Object.values(seen)) assert.ok(n > 135 && n < 265, JSON.stringify(seen));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { freshDb, family, people } from './helpers.mjs';

const setup = async (sizes, open = true) => {
  const ctx = await freshDb();
  await ctx.call('bunutan_add_people', { p: JSON.stringify(family(sizes)) });
  if (open) await ctx.call('bunutan_set_open', { p_open: true });
  return { ...ctx, all: await people(ctx.call) };
};

test('nobody can pull before the draw opens', async () => {
  const { call, all } = await setup([2, 2], false);
  await assert.rejects(call('bunutan_draw', { p_giver: all[0].id, p_ticket: 1 }), /bunutan:closed/);
});

test('pulling twice returns the same name; a used tab is refused', async () => {
  const { call, all } = await setup([2, 2]);
  const a = await call('bunutan_draw', { p_giver: all[0].id, p_ticket: 3 });
  const b = await call('bunutan_draw', { p_giver: all[0].id, p_ticket: 4 });
  assert.deepEqual(a, b);
  await assert.rejects(call('bunutan_draw', { p_giver: all[1].id, p_ticket: 3 }), /bunutan:ticket_taken/);
  await assert.rejects(call('bunutan_draw', { p_giver: all[1].id, p_ticket: 5 }), /bunutan:bad_ticket/);
});

test('a cluster bigger than the rest of the family cannot open', async () => {
  const { call } = await setup([4, 2, 1], false);
  await assert.rejects(call('bunutan_set_open', { p_open: true }), /bunutan:cannot_open/);
});

test('late changes are allowed only if the draw can still finish', async () => {
  const { call, all } = await setup([2, 2]);
  await assert.rejects(call('bunutan_add_people', { p: JSON.stringify([{ name: 'C0', members: ['extra'] }]) }), /would_break_draw/);
  assert.equal((await people(call)).length, 4, 'refused change was undone');
  await call('bunutan_add_people', { p: JSON.stringify([{ name: 'New', members: ['late'] }]) });
  await call('bunutan_draw', { p_giver: all[0].id, p_ticket: 1 });
  await assert.rejects(call('bunutan_remove', { p_kind: 'member', p_id: all[0].id }), /in_draw/);
});

test('the board does not leak who got whom', async () => {
  const { call, all } = await setup([2, 2]);
  await call('bunutan_draw', { p_giver: all[0].id, p_ticket: 2 });
  const board = await call('bunutan_board');
  assert.deepEqual(board.tickets, [2]);
  assert.doesNotMatch(JSON.stringify(board), /receiver|bunot"|wishlist|pin_hash|pinHash/);
});

test('a PIN can be claimed once, until the organizer resets it', async () => {
  const { call, all } = await setup([1, 1]);
  const id = all[0].id;
  assert.equal(await call('bunutan_claim', { p_member: id, p_hash: 'x' }), true);
  assert.equal(await call('bunutan_claim', { p_member: id, p_hash: 'y' }), false);
  await call('bunutan_reset_pin', { p_member: id });
  assert.equal(await call('bunutan_claim', { p_member: id, p_hash: 'y' }), true);
});

test('names keep the order they were typed in', async () => {
  const { call } = await freshDb();
  await call('bunutan_add_people', { p: JSON.stringify([{ name: 'Z', members: ['Zeny', 'Boyet', 'Mina', 'Ana'] }, { name: 'B', members: ['Lito'] }]) });
  assert.deepEqual((await people(call)).map((p) => p.name), ['Zeny', 'Boyet', 'Mina', 'Ana', 'Lito']);
});

test('guesses run out', async () => {
  const { call } = await freshDb();
  const t = () => call('bunutan_take_attempt', { p_key: 'k', p_max: 2, p_minutes: 5 });
  assert.deepEqual([await t(), await t(), await t()], [true, true, false]);
  await call('bunutan_clear_attempts', { p_key: 'k' });
  assert.equal(await t(), true);
});

test('the dashboard keeps who got whom hidden until asked', async () => {
  const { call } = await setup([2, 2]);
  const all = await people(call);
  await call('bunutan_set_open', { p_open: true });
  await call('bunutan_save_wishlist', { p_member: all[1].id, p_text: 'Socks' });
  const got = await call('bunutan_draw', { p_giver: all[0].id, p_ticket: 3 });

  const hidden = await call('bunutan_dashboard', { p_names: false });
  assert.equal(Object.keys(hidden).length, 4);
  assert.equal(hidden[all[0].id].ticket, 3);
  assert.ok(Date.parse(hidden[all[0].id].pulledAt) > 0);
  assert.equal(hidden[all[1].id].pulledAt, null);
  assert.equal(hidden[all[1].id].wishlist, 'Socks');
  assert.equal(hidden[all[0].id].wishlist, '');
  // The family page's own data must not carry wishlists.
  assert.ok(!JSON.stringify(await call('bunutan_board')).includes('Socks'));
  // Nothing about the person who was picked may differ from someone who was not.
  const receiver = all.find((p) => p.name === got.bunot.name);
  const other = all.find((p) => p.cluster === receiver.cluster && p.id !== receiver.id);
  assert.deepEqual(hidden[receiver.id], hidden[other.id]);
  assert.ok(Object.values(hidden).every((p) => p.givesTo === null));

  const shown = await call('bunutan_dashboard', { p_names: true });
  assert.equal(shown[all[0].id].givesTo, receiver.id);
});

test('Supabase public roles cannot read tables or run functions', async () => {
  const { db } = await setup([1, 1]);
  for (const role of ['anon', 'authenticated']) {
    await db.exec(`reset role; set role ${role};`);
    await assert.rejects(db.query('select * from public.bunutan_draws'), /permission denied/);
    await assert.rejects(db.query('select public.bunutan_pairs()'), /permission denied/);
    await assert.rejects(db.query('select public.bunutan_board()'), /permission denied/);
    await assert.rejects(db.query('select public.bunutan_dashboard(true)'), /permission denied/);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { bigMoment, daysLeft, manilaMonth, nextParty, seasonOver } from '../lib/season.ts';

const at = (text) => Date.parse(`${text}+08:00`);

test('a New Year party counts down to midnight, any other to its own day', () => {
  assert.equal(bigMoment('2026-12-31'), at('2027-01-01T00:00:00'));
  assert.equal(bigMoment('2026-12-24'), at('2026-12-24T00:00:00'));
});

test('the site stays open through January 1, then closes', () => {
  assert.equal(seasonOver('2026-12-31', at('2026-12-31T20:00:00')), false);
  assert.equal(seasonOver('2026-12-31', at('2027-01-01T23:59:59')), false);
  assert.equal(seasonOver('2026-12-31', at('2027-01-02T00:00:00')), true);
  assert.equal(seasonOver(null, at('2027-01-02T00:00:00')), false);
  assert.equal(seasonOver('', at('2027-01-02T00:00:00')), false);
});

test('setting next year’s date opens the site again', () => {
  assert.equal(seasonOver('2027-12-31', at('2027-01-02T00:00:00')), false);
});

test('the next party is the same day, in a year still to come', () => {
  assert.equal(nextParty('2026-12-31', at('2027-01-02T00:00:00')), '2027-12-31');
  assert.equal(nextParty('2026-12-31', at('2029-06-01T00:00:00')), '2029-12-31');
  assert.equal(nextParty('2028-02-29', at('2028-03-05T00:00:00')), '2029-03-01');
});

test('364 days to go on January 2, 1 on the last day, never less than 0', () => {
  assert.equal(daysLeft('2027-12-31', at('2027-01-02T00:00:00')), 364);
  assert.equal(daysLeft('2027-12-31', at('2027-01-02T23:59:00')), 364);
  assert.equal(daysLeft('2027-12-31', at('2027-12-31T23:59:00')), 1);
  assert.equal(daysLeft('2027-12-31', at('2028-01-01T05:00:00')), 0);
});

test('the month follows Manila, not London', () => {
  assert.equal(manilaMonth(at('2027-02-01T00:30:00')), 1);
  assert.equal(manilaMonth(at('2027-01-31T23:30:00')), 0);
});

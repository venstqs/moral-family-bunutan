import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFamily } from '../lib/parse.ts';

test('reads both list styles, bullets and repeats', () => {
  assert.deepEqual(parseFamily('Lolo Ben: Ana, Niño ,ana\n\nTita Rose\n1. Carl\n- Dee\n\nLolo Ben:\nEve'), [
    { name: 'Lolo Ben', members: ['Ana', 'Niño', 'Eve'] },
    { name: 'Tita Rose', members: ['Carl', 'Dee'] },
  ]);
  assert.deepEqual(parseFamily('  \n'), []);
});

import test from 'node:test';
import { checkRoster } from './helpers.mjs';

// The tightest rosters possible: one cluster is exactly half the family.
for (const sizes of [[1, 1], [2, 1, 1], [3, 3], [5, 2, 2, 1], [10, 4, 3, 3]]) {
  test(`everyone gets a name from another cluster: ${sizes.join('+')}`, () => checkRoster(sizes));
}

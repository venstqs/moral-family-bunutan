import test from 'node:test';
import { checkRoster } from './helpers.mjs';

// The first roster is the real family: 25 people in 5 clusters.
for (const sizes of [[7, 4, 4, 6, 4], [4, 4, 4], [6, 5, 4, 3, 2], [1, 1, 1, 1, 1]]) {
  test(`everyone gets a name from another cluster: ${sizes.join('+')}`, () => checkRoster(sizes));
}

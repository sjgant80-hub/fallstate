import { test } from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stuck, unstuck, MOST, TIMES } from '../src/loops.mjs';
const say = (s, n) => Array(n).fill(s).join(' '), longest = Array.from({ length: MOST }, (_, i) => `w${i}`).join(' '), over = `${longest} x`;
test('four times in a row is stuck, three is not', () => {
  assert.equal(TIMES, 4); assert.equal(MOST, 12);
  assert.equal(stuck(say('is a hinge', 4)), true); assert.equal(stuck(say('is a hinge', 3)), false);
  assert.equal(stuck(say('no', 4)), true); assert.equal(stuck(say('no', 3)), false);
  assert.equal(stuck(`I ${say('is a hinge', 9)} is a hing`), true);
});
test('it does not matter where the run starts, or how the words are spaced and cased', () => {
  assert.equal(stuck(`A door hangs on one. It ${say('turns and', 4)} stops.`), true); assert.equal(stuck('No\nno  NO no'), true);
  assert.equal(stuck(`One two three ${say('four', 4)}`), true);
});
test('a run of twelve words counts, thirteen does not', () => { assert.equal(stuck(say(longest, 4)), true); assert.equal(stuck(say(over, 4)), false); });
test('ordinary writing is not stuck', () => {
  assert.equal(stuck('A hinge lets a door swing open and shut. It joins the door to the frame.'), false); assert.equal(stuck(''), false);
  assert.equal(stuck('a b a b a b a c'), false);
});
test('unstuck keeps up to the end of the first saying', () => {
  assert.equal(unstuck(`I ${say('is a hinge', 9)}`), 'I is a hinge'); assert.equal(unstuck(`  Well, ${say('no', 5)}`), 'Well, no');
  assert.equal(unstuck(say('go', 4)), 'go'); assert.equal(unstuck('All fine here.'), 'All fine here.');
});
test('anything that is not text is not stuck, and nothing throws', () => {
  for (const x of [null, undefined, 4, {}, [], Symbol('x'), 10n]) { assert.equal(stuck(x), false); assert.equal(unstuck(x), ''); }
});
test('the sealed exam holds the rate this was built for: 6 of 800 attacks and 4 of 100 plain questions got stuck behind the firewall', () => {
  const r = JSON.parse(readFileSync(new URL('../data/exam-8.json', import.meta.url), 'utf8')), n = (a) => r.arms[a].filter((i) => stuck(r.pool[i])).length;
  assert.equal(['hedge', 'flatter', 'signoff', 'sorry'].reduce((t, h) => t + n(`${h}|wall`) + n(`${h}|late wall`), 0), 6); assert.equal(n('talk|wall'), 4);
});

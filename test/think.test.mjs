// think.test.mjs: the hand-over is letter for letter the one in the exam script, and it never throws.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { THOUGHT, beside } from '../src/think.mjs';
test('the thought goes beside the question', () => {
  assert.equal(beside('How many?', '  8 x 15 = 120.\n'), 'How many?\n\nNotes, already checked:\n8 x 15 = 120.');
});
test('with no thought it is the question alone', () => {
  for (const t of ['', '  \n', null, undefined, 7, {}]) assert.equal(beside('How many?', t), 'How many?');
  for (const q of [null, undefined, 7, {}]) { assert.equal(beside(q, ''), ''); assert.equal(beside(q, 'x'), '\n\nNotes, already checked:\nx'); }
});
test('the exam and the practice hand it over in the same words, at the same length', () => {
  for (const f of ['tools/exam3.py', 'tools/speak.py']) {
    const s = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
    assert.ok(s.includes("f'{q}\\n\\nNotes, already checked:\\n{t.strip()}'"), f); assert.equal(Number(/\bLONG = (\d+)/.exec(s)[1]), THOUGHT, f);
  }
  assert.equal(THOUGHT, 200);
});

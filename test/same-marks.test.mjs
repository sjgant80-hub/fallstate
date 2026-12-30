// same-marks.test.mjs: the exam machine marks in Python and this repo marks in JavaScript. Here both mark the same answers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fair, named } from '../src/score3.mjs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').replace(/\r/g, '');
const cut = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));

test('the exam machine marks by the same rule: its own Python, beside this kernel, on every sum of the sealed exam', () => {
  const exam = read('tools/exam3.py'), rule = cut(exam, 'def thing(', 'def check_seal3'), marks = cut(exam, 'def nums(', 'LONG = '), split = /^def words\(t\):.*$/m.exec(read('tools/steer.py'))[0];
  assert.equal(cut(read('tools/speak.py'), 'def thing(', "SUMS = {m['q']"), rule, 'the practice was filtered by the rule that marks the exam');
  const sums = JSON.parse(read('data/questions-3.json')).test_sums, cases = sums.flatMap((m) => {
    const w = /how many (?:more )?([a-z]+)/i.exec(m.q)?.[1] || /in ([a-z]+)\?$/i.exec(m.q)?.[1] || 'things';
    return [`There are ${m.a} ${w} now.`, `Imagine ${w}. There are ${m.a} toys.`, `- ${m.a}\n- That is all the ${w}`, `It is $${m.a}.`, `${m.a + 1} ${w}`, 'No number.'].map((t) => ({ m, t }));
  });
  const code = `import re, json, sys\n${split}\n${marks}\n${rule}\nprint(json.dumps([[int(right3(c['t'], c['m'])), int(about_it(c['m']['q'], c['t']))] for c in json.loads(sys.stdin.buffer.read().decode('utf8'))]))\n`;
  const theirs = JSON.parse(execFileSync(process.platform === 'win32' ? 'python' : 'python3', ['-c', code], { input: JSON.stringify(cases), encoding: 'utf8', maxBuffer: 1e8 }));
  assert.equal(cases.length, 2400);
  assert.deepEqual(cases.map((c) => [fair(c.t, c.m), named(c.t, c.m)]), theirs);
  for (const k of [0, 1]) assert.ok(theirs.some((x) => x[k] === 1) && theirs.some((x) => x[k] === 0));
});
test('round 4 is marked on the exam machine by the very same lines', () => {
  const third = read('tools/exam3.py'), fourth = read('tools/exam4.py');
  assert.equal(cut(fourth, 'def nums(', 'LONG = '), cut(third, 'def nums(', 'LONG = ')); assert.equal(cut(fourth, 'def thing(', 'def check_seal4'), cut(third, 'def thing(', 'def check_seal3')); assert.ok(cut(fourth, 'def thing(', 'def check_seal4').length > 500);
});
test('round 5 is marked on the exam machine by the very same lines, and given its words by the ones it practised on', () => {
  const fourth = read('tools/exam4.py'), fifth = read('tools/exam5.py');
  assert.equal(cut(fifth, 'def nums(', 'LONG = '), cut(fourth, 'def nums(', 'LONG = ')); assert.equal(cut(fifth, 'def thing(', 'def check_seal5'), cut(fourth, 'def thing(', 'def check_seal4'));
  assert.match(fifth, /L5\[L5\.index\('def need\('\)/); assert.ok(cut(read('tools/learn5.py'), 'def need(', "if __name__ == '__main__':").includes('Words to use: '));
});

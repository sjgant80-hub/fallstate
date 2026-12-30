// exam9.mjs: round 9's exam, sat on the page itself in Google Chrome, on this machine's own graphics chip. Every arm uses the same page,
// the same graph and the same buttons' code: go(jobs) is all at once, go(jobs, false) one after another. The order swaps from set to set.
//   node tools/exam9.mjs dry <set>        one set of the page's own practice notes, nothing written down
//   node tools/exam9.mjs near               only the neighbours, on three sets of practice notes
//   node tools/exam9.mjs test             the sealed exam → data/exam-9.json, saved after every step, so it can be carried on
import { createServer } from 'node:http'; import { createReadStream, statSync, existsSync, readFileSync, writeFileSync } from 'node:fs'; import { createHash } from 'node:crypto';
import { openChrome } from '../scripts/chrome.mjs';
import { JOBS, verdicts } from '../src/round9.mjs';
const [mode, at] = process.argv.slice(2), OUT = mode === 'test' ? 'data/exam-9.json' : 'out/lanes/dry9.json', sha = (f) => createHash('sha256').update(readFileSync(f)).digest('hex'), J = (f) => JSON.parse(readFileSync(f, 'utf8'));
if (mode === 'test') { const seal = J('SEAL-10.json'); for (const [f, h] of Object.entries(seal.files)) if (sha(f) !== h) { console.log(`${f} is not the sealed file`); process.exit(1); } }
const T = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', svg: 'image/svg+xml' };
const srv = createServer((q, r) => { const f = '.' + decodeURIComponent(q.url.split('?')[0]); if (!existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream', 'content-length': statSync(f).size }); createReadStream(f).pipe(r); });
await new Promise((k) => srv.listen(0, '127.0.0.1', k)); const b = await openChrome({ width: 1360, height: 900 });
const old = J('data/sample-7.json').notes, clauses = J('data/sample-6.json').rows, practice = old.map((n, i) => { const c = clauses[i % clauses.length], r = c.done.letter.record; return { notes: n.notes, clause: { text: c.text, parties: r.parties, you: r.you } }; });
const sets = mode === 'test' ? J('data/questions-9.json').sets : practice.slice(+at || 0), run = mode === 'test' && existsSync(OUT) ? J(OUT) : { v: 'fallstate-exam/9', seal: mode === 'test' ? sha('SEAL-10.json') : 'dry', sets: [], neighbours: [], moved: [] };
const save = () => writeFileSync(OUT, JSON.stringify(run) + '\n');
try {
  const p = await b.page(`http://127.0.0.1:${srv.address().port}/jobs.html`), json = async (x) => JSON.parse(await p.eval(`JSON.stringify(${x})`)), until = async (js, ms) => { for (const end = Date.now() + ms; Date.now() < end;) { if (await p.eval(js)) return true; await p.sleep(250); } throw new Error(`too slow: ${js}`); };
  await until('!!window.__build', 15000); await p.eval('window.__build.ready.then(()=>true)');
  await p.eval(`(() => { const W = window.__build, S = W.S; W.AI.from = '/out/onnx15'; S.said = {};
    W.put = (s) => { const v = { nThem: s.notes.them, nUs: s.notes.us, nFacts: s.notes.facts, nInside: s.notes.inside, cText: s.clause.text, cA: s.clause.parties[0], cB: s.clause.parties[1], cYou: s.clause.you }; for (const k in v) document.getElementById(k).value = v[k]; S.said = {}; };
    W.sit = async (s, together) => { W.put(s); await W.go(W.EVERY, together); const right = {}, text = {}, tries = {}; for (const j of W.EVERY) { const a = S.said[j]; right[j] = a && a.by === 'live' && W.check(j, a.text).ok ? 1 : 0; text[j] = a ? a.text : ''; tries[j] = a ? a.by === 'live' ? 1 + a.stopped.length : a.by : ''; } return { ...S.timed, right, text, tries }; };
    W.first = (s, j) => { const law = !W.WORK.JOBS[j], n = s.notes, c = law ? S.law[j] : S.carts[j].skill, e = law ? W.RELEASE.PLAN[0] : S.plan.plan[0], own = law ? W.VOICES.own(j, s.clause.text, s.clause.you) : W.WORK.nudge(j, n).own, bones = law ? W.RELEASE.bones(j, s.clause.text, s.clause.parties, s.clause.you) : W.WORK.nudge(j, n).bones;
      return [law ? W.VOICES.ask(s.clause.text, s.clause.you) : W.WORK.ask(j, n), W.SKILL.stack([{ name: j, layer: c.layer, rule: c.rule, vector: c.vector, strength: e[0] }], W.AI.d, W.AI.layers), { limit: 48, lean: S.brain.nudge([[own, e[1]], [bones, e[2]]]), ...(law ? {} : { only: W.WORK.fence(j, n, S.stock[j]), again: S.plan.again }) }]; };
    W.beside = async (list) => (await Promise.all(list.map(([s, j]) => S.brain.answer(...W.first(s, j))))).map((a) => a.text);
    W.along = () => { const E = W.EVERY, of = (j) => { const c = W.WORK.JOBS[j] ? S.carts[j].skill : S.law[j]; return { layer: c.layer, rule: c.rule, vector: c.vector }; }, all = E.map(of); E.forEach((j, i) => { const v = all[(i + 4) % E.length]; if (W.WORK.JOBS[j]) S.carts[j] = { ...S.carts[j], skill: { ...S.carts[j].skill, ...v } }; else S.law[j] = { ...S.law[j], ...v }; }); };
  })()`);
  const ask = async (js, ms) => { await p.eval(`window.__got = null; window.__bad = null; (async () => ${js})().then((x) => { window.__got = x === undefined ? true : x; }, (e) => { window.__bad = e.stack || String(e); }); 1`); await until('window.__got !== null || window.__bad !== null', ms); const bad = await p.eval('window.__bad'); if (bad) throw new Error(bad); return json('window.__got'); };
  const S = (i) => JSON.stringify(sets[i]); console.log('warming up'); await ask(`{ window.__build.put(${JSON.stringify(practice[2])}); await window.__build.go(['reply']); }`, 240000); const say = await p.eval("document.getElementById('state').textContent"); console.log(say); if (!/^Done in/.test(say)) throw new Error('it did not start');
  run.device = await p.eval('window.__build.S.brain.device'); run.brain = await p.eval('window.__build.S.brain.sha'); run.lanes = sha('vendor/model/lanes-1.5B.onnx'); run.page = sha('jobs.html');
  if (mode === 'test') { run.graph = J('data/graph-9.json'); save(); }
  for (let i = run.sets.length; i < (mode === 'test' ? sets.length : mode === 'near' ? 0 : 1); i++) {
    const s = {}; for (const arm of i % 2 ? ['together', 'alone'] : ['alone', 'together']) s[arm] = await ask(`window.__build.sit(${S(i)}, ${arm === 'together'})`, 900000);
    run.sets.push(s); save(); const n = (a) => Object.values(a.right).reduce((x, y) => x + y, 0); console.log(`set ${i}: one after another ${(s.alone.ms / 1000).toFixed(0)} s, ${n(s.alone)} right · at once ${(s.together.ms / 1000).toFixed(0)} s, ${n(s.together)} right, ${s.together.most} lanes · tries ${JSON.stringify(s.together.tries)} · steps ${s.alone.steps}/${s.together.steps}, model busy ${Math.round(s.alone.busy / 1000)}/${Math.round(s.together.busy / 1000)} s`);
  }
  // one lane, two sets of neighbours: each half of a set's jobs, beside the other half, then beside the next set's jobs
  for (let i = run.neighbours.length / 8; i < (mode === 'test' ? 6 : mode === 'near' ? 3 : 0); i++) {
    const me = JSON.stringify(sets[i]), you = JSON.stringify(sets[(i + 1) % sets.length]), got = await ask(`(async () => { const W = window.__build, me = ${me}, you = ${you}, E = W.EVERY, a = E.slice(0, 4), z = E.slice(4), on = (s, l) => l.map((j) => [s, j]); const x = await W.beside(on(me, E)), y = await W.beside([...on(me, a), ...on(you, a)]), w = await W.beside([...on(you, z), ...on(me, z)]); return x.map((t, k) => [t, k < 4 ? y[k] : w[k]]); })()`, 300000);
    run.neighbours.push(...got); save(); console.log(`neighbours ${i}: ${got.filter(([x, y]) => x === y).length} of 8 the same`); if (mode !== 'test') for (const [x, y] of got) if (x !== y) console.log('  ', x.replace(/\n/g, ' / '), '\n  ', y.replace(/\n/g, ' / '));
  }
  await p.eval('window.__build.along(), 1'); for (let i = run.moved.length; i < (mode === 'test' ? 3 : 0); i++) { const m = await ask(`window.__build.sit(${S(i)}, true)`, 900000); run.moved.push(m); save(); console.log(`four lanes along ${i}: ${Object.values(m.right).reduce((x, y) => x + y, 0)} of 8 right`); }
  if (mode === 'test') { run.done = true; save(); for (const v of verdicts(run)) console.log(v.id, v.pass ? 'PASS' : 'red', v.name, '·', v.result); }
} catch (e) { console.log('stopped:', e.message); process.exitCode = 1; } finally { await b.close(); srv.close(); }

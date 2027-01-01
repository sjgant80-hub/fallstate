// round11.mjs: the eleventh round's claims, each a verdict worked out from the recorded exam and nothing else. Jobs no one practised, each known by six finished
// examples, are read once into a file (a skill of 256 numbers, and the frame of words its examples share) and written by three AIs. The bars are the ones in CLAIMS-12.md.
//   mark(run, FORM)  → the run with every answer marked again: form = it matches the examiner's own pattern for that job; ok = and every figure and name in it is from the notes
//   sums(run)        → { of, fresh, ais: { home, other, little: { arms: { arm: { form, ok } } } }, jobs: [{ name, form: { home, other, little } }], page }
//   verdicts(run)    → [{ id, name, bar, pass, result }], pass null while the exam has not been sat
//   receipts(run), wins(sums)
// run = { jobs: [{ name, check, examples, fresh }], ais: { ai: { name, arms: { arm: [{ job, fresh, text, form, ok }] } } }, page: { same, of, seconds: [...], bytes } }. Pure and total.
export const AIS = Object.freeze(['home', 'other', 'little']);
// [name here, what the exam machine calls it, what it is]. +f: written inside the job's own frame. +o: the same frame, with the skill of another job in it
export const ARMS = Object.freeze([['bare', 'bare', 'The AI on its own'], ['rule', 'rule', 'Told the form in a sentence'], ['ruled', 'rule+f', 'Told the form in a sentence, inside the frame'], ['frame', 'openonly+f', 'The frame, and no skill'], ['swapped', 'swapped-6+o', 'The frame, with another job’s skill'], ['practised', 'practised-6+f', 'The frame, with a skill practised for 220 steps on Qwen 1.5B'], ['shown', 'shown-6', 'All six examples put in front of every question'], ['made', 'made-6+f', 'The file: read once, skill and frame']]);
export const BARS = Object.freeze({ of: 160, home: 125, other: 120, little: 120, full: 100, lift: 15, near: 90, seconds: 15 });
const list = (x) => (Array.isArray(x) ? x : []), dict = (x) => (x !== null && typeof x === 'object' ? x : {}), str = (x) => (typeof x === 'string' ? x : '');
const fits = (check, text) => { try { return new RegExp(check, 'u').test(str(text).trim()); } catch { try { return new RegExp(check).test(str(text).trim()); } catch { return false; } } };
export function mark(run, FORM) {
  const R = dict(run), J = list(R.jobs).map((j) => ({ ...dict(j), made: FORM.learn(list(dict(j).examples)) }));
  const one = (r) => { const j = dict(J[dict(r).job]), n = dict(list(j.fresh)[dict(r).fresh]), form = Boolean(j.check) && fits(j.check, r.text), f = dict(j.made).form, why = f ? FORM.judge(f, n.in, r.text).why : ['?'], shape = f ? FORM.shaped(f, r.text).why : ''; return { ...r, form, ok: form && why.every((w) => w === shape) }; };
  return { ...R, ais: Object.fromEntries(Object.entries(dict(R.ais)).map(([k, a]) => [k, { ...a, arms: Object.fromEntries(Object.entries(dict(dict(a).arms)).map(([arm, rows]) => [arm, list(rows).map(one)])) }])) };
}
const count = (rows, k, job) => list(rows).filter((r) => dict(r)[k] === true && (job === undefined || r.job === job)).length, mid = (v) => { const s = list(v).filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };
export function sums(run) {
  const R = dict(run), J = list(R.jobs).map(dict), ais = Object.fromEntries(AIS.map((k) => { const A = dict(dict(dict(R.ais)[k]).arms); return [k, { name: str(dict(dict(R.ais)[k]).name), arms: Object.fromEntries(Object.entries(A).filter(([, rows]) => list(rows).length).map(([arm, rows]) => [arm, { of: rows.length, form: count(rows, 'form'), ok: count(rows, 'ok') }])) }]; })), P = dict(R.page);
  return { of: dict(ais.home.arms.made).of || 0, fresh: list(dict(J[0]).fresh).length, ais, jobs: J.map((j, i) => ({ name: str(j.name), form: Object.fromEntries(AIS.map((k) => [k, count(dict(dict(dict(R.ais)[k]).arms).made, 'form', i)])), ok: Object.fromEntries(AIS.map((k) => [k, count(dict(dict(dict(R.ais)[k]).arms).made, 'ok', i)])) })), page: { same: P.same || 0, of: P.of || 0, seconds: mid(P.seconds), bytes: P.bytes || 0 } };
}
const arm = (S, k, a) => dict(dict(dict(dict(S.ais)[k]).arms)[a]), of = (S, a, f = 'form') => AIS.map((k) => arm(S, k, a)[f] || 0), add = (v) => v.reduce((s, x) => s + x, 0), say = (S, a, f) => of(S, a, f).join(', ');
export function verdicts(run) {
  const sat = Boolean(run), S = sums(run), B = BARS, one = (id, name, bar, pass, result) => ({ id, name, bar, pass: sat ? pass : null, result: sat ? result : 'Not sat yet.' }), every = (f) => AIS.every(f), P = S.page;
  return [
    one('M1', 'Six examples in, a working skill out', `of ${B.of} fresh notes on jobs it has never seen, at least ${B.home} in the right form in Qwen 1.5B, with no training`, arm(S, 'home', 'made').form >= B.home, `${arm(S, 'home', 'made').form || 0} of ${S.of}.`),
    one('M2', 'One file, three AIs', `the same file, at least ${B.other} in Llama 1B and ${B.little} in Qwen 0.5B`, arm(S, 'other', 'made').form >= B.other && arm(S, 'little', 'made').form >= B.little, `${arm(S, 'other', 'made').form || 0} and ${arm(S, 'little', 'made').form || 0} of ${S.of}.`),
    one('M3', 'The skill does the thinking', `inside the same frame, over the three AIs, the right skill gives at least ${B.lift} in every ${B.of} more answers right in form and every fact than no skill does, and more than another job’s skill does`, add(of(S, 'made', 'ok')) - add(of(S, 'frame', 'ok')) >= 3 * B.lift && add(of(S, 'made', 'ok')) > add(of(S, 'swapped', 'ok')), `The right skill: ${say(S, 'made', 'ok')}. No skill: ${say(S, 'frame', 'ok')}. Another job’s: ${say(S, 'swapped', 'ok')}.`),
    one('M4', 'It beats telling the AI', 'over the three AIs, more answers right in form and every fact than the same AIs told the form in a sentence, with the frame or without it', add(of(S, 'made', 'ok')) > Math.max(add(of(S, 'rule', 'ok')), add(of(S, 'ruled', 'ok'))), `${add(of(S, 'made', 'ok'))} against ${add(of(S, 'rule', 'ok'))} told, and ${add(of(S, 'ruled', 'ok'))} told inside the frame, of ${3 * S.of}.`),
    one('M5', 'It stands in for the examples', `over the three AIs, at least ${B.near} in every 100 of the right forms that all six examples in front of every question give, with not one word added to the question`, add(of(S, 'made')) > 0 && add(of(S, 'made')) * 100 >= B.near * add(of(S, 'shown')), `${add(of(S, 'made'))} against ${add(of(S, 'shown'))}.`),
    one('M6', 'The facts stay yours', `in Qwen 1.5B, at least ${B.full} of ${B.of} right in form with every figure and name from the notes`, arm(S, 'home', 'made').ok >= B.full, `${arm(S, 'home', 'made').ok || 0} of ${S.of}.`),
    one('M7', 'It works in your browser', `the page’s own file for every job picks out the same skill as the exam machine’s, and six examples take ${B.seconds} seconds or less to read`, P.of > 0 && P.same === P.of && P.seconds <= B.seconds, `${P.same} of ${P.of} the same. ${P.seconds.toFixed(1)} seconds.`),
  ];
}
export function wins(S) { const s = dict(S); if (!s.of) return { winForm: '·', winTime: '·', winSize: '·' }; return { winForm: `${arm(s, 'home', 'made').form} of ${s.of}`, winTime: `${Math.round(s.page.seconds)} s`, winSize: `${(s.page.bytes / 1024).toFixed(1)} KB` }; }
export function receipts(run) {
  const S = sums(run); if (!S.of) return []; const per = (k, a) => `${arm(S, k, a).form || 0} of ${S.of}`;
  return [['home', 'Qwen 1.5B'], ['other', 'Llama 1B'], ['little', 'Qwen 0.5B']].map(([k, n]) => ({ was: per(k, 'bare'), now: per(k, 'made'), label: `${n}: answers in the right form, on its own and with the skill in it` }));
}

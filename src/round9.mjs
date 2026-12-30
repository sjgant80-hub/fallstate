// round9.mjs: the ninth round's claims, each a verdict worked out from the recorded exam and nothing else. Eight cartridges, eight lanes, one
// AI, one go. The bars are the ones in CLAIMS-10.md.
//   verdicts(run) → [{ id, name, bar, pass, result }], pass null while the exam has not been sat
//   sums(run)     → { sets, alone, together, faster, rightAlone, rightTogether, of, most, words, same, pairs, own, moved, lanes }
//   receipts(run) → [{ was, now, label }]
// run.sets = [{ alone: arm, together: arm }], arm = { ms, most, right: { reply: 1, ... } }: 1 when the AI's own wording passed that job's checker.
// run.neighbours = [[text, text], ...]: one lane's words beside one set of neighbours, then beside another. run.moved = [{ right }]: the same eight
// jobs with every cartridge four lanes along. run.graph = { scores, largest }: one lane, nothing in, against the published AI. Pure and total.
export const JOBS = Object.freeze(['reply', 'complaint', 'text', 'board', 'todo', 'letter', 'note', 'plain']);
export const BARS = Object.freeze({ sets: 12, faster: 2, lost: 3, pairs: 48, same: 48, movedSets: 3, moved: 0.5 });
const list = (x) => (Array.isArray(x) ? x : []), dict = (x) => (x !== null && typeof x === 'object' ? x : {}), num = (x) => (Number.isFinite(x) ? x : 0), add = (a) => a.reduce((t, x) => t + x, 0);
const right = (arm) => add(JOBS.map((j) => (dict(dict(arm).right)[j] === 1 ? 1 : 0)));
export function sums(run) {
  const R = dict(run), S = list(R.sets).map(dict), P = list(R.neighbours).filter((p) => Array.isArray(p) && typeof p[0] === 'string' && p[0] !== '' && typeof p[1] === 'string'), M = list(R.moved), ms = (k) => add(S.map((s) => num(dict(s[k]).ms))), alone = ms('alone'), together = ms('together');
  return { sets: S.length, alone, together, faster: together > 0 ? alone / together : 0, rightAlone: add(S.map((s) => right(s.alone))), rightTogether: add(S.map((s) => right(s.together))), of: S.length * JOBS.length, most: S.length ? Math.min(...S.map((s) => num(dict(s.together).most))) : 0, same: P.filter(([a, b]) => a === b).length, pairs: P.length, own: add(S.slice(0, M.length).map((s) => right(s.together))), moved: add(M.map(right)), lanes: M.length * JOBS.length };
}
export function verdicts(run) {
  const s = sums(run), g = dict(dict(run).graph), sat = s.sets > 0, sec = (ms) => Math.round(ms / 1000), whole = s.sets === BARS.sets;
  const C = [
    ['H1', 'Eight at once', `All eight lanes are writing at once in every one of ${BARS.sets} sets, and the eight jobs are done at least ${BARS.faster} times sooner than one after another`, whole && s.most === JOBS.length && s.faster >= BARS.faster, `${s.faster.toFixed(1)} times sooner: ${sec(s.alone)} seconds became ${sec(s.together)}`, sat],
    ['H2', 'Nothing lost', `Of ${BARS.sets * JOBS.length} jobs, the AI's own wording passes the checker as often as it does one after another, give or take ${BARS.lost}`, whole && s.rightTogether >= s.rightAlone - BARS.lost, `${s.rightTogether} right at once, ${s.rightAlone} one after another, of ${s.of}`, sat],
    ['H3', 'No lane touches another', `Change the neighbours and a lane writes the same words, letter for letter, ${BARS.same} times in ${BARS.pairs}`, s.pairs === BARS.pairs && s.same >= BARS.same, `${s.same} of ${s.pairs} the same`, s.pairs > 0],
    ['H4', 'Every lane has its own cartridge', `Move every cartridge four lanes along, and the jobs done right fall to half or less of what they were`, s.lanes === BARS.movedSets * JOBS.length && s.moved <= s.own * BARS.moved, `${s.own} right with each cartridge in its own lane, ${s.moved} four lanes along, of ${s.lanes}`, s.lanes > 0],
    ['H5', 'The same AI', 'With one lane and nothing in it, every score is the published AI\'s, to the last digit', num(g.scores) > 1e6 && g.largest === 0, `largest difference in ${num(g.scores).toLocaleString('en-GB')} scores: ${g.largest}`, num(g.scores) > 0],
  ];
  return C.map(([id, name, bar, ok, result, done]) => ({ id, name, bar, pass: done ? ok : null, result: done ? result : 'the exam has not been sat' }));
}
export function receipts(run) {
  const s = sums(run); if (!s.sets) return [];
  return [{ was: `${Math.round(s.alone / s.sets / 1000)} s`, now: `${Math.round(s.together / s.sets / 1000)} s`, label: 'eight finished jobs, on a laptop with no graphics card of its own' }, { was: String(s.rightAlone), now: String(s.rightTogether), label: `right of ${s.of}, one after another and then all at once` }, { was: '1', now: String(s.most), label: 'answers written at the same time by one AI' }];
}
export default { JOBS, BARS, sums, verdicts, receipts };

// redline.mjs: what the checker cannot read, a person must see. It sets the new wording beside the clause and names every word
// that carries meaning and has changed: the ones that are new, and the ones that are gone. "replace" said as "repair" moves no
// number and no must, so no rule of facts can catch it; here both words are lit.
//   redline(before, after, parties, you) → { fresh: [[start, end], ...] places in after, gone: ['replace', ...] words of before, of: how many such words before has }
// One "not" more than the clause has is lit too.
// Left unlit: small words, the parties, numbers in any form (src/facts.mjs reads those), the same word in another form
// (pay, paid, payment), and a short list of plain-English swaps (SAME) that change no meaning.
// Pure and total.
const str = (x) => (typeof x === 'string' ? x : ''), list = (x) => (Array.isArray(x) ? x : []);
const SMALL = new Set(`a an the of to in on at by for from with and or as is are was were be been being am it its they them their he she his her you your we our us this that these those which who whom whose what there here
 has have had do does did will would shall must may can could should cannot not no never without except so then than but if unless until when while once also such same any each every either both neither nor own up out off into over under within per about
 party parties agreement contract clause way case thing things one time client our`.split(/\s+/));
const COUNTS = new Set('two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million twice half'.split(' '));
const SAME = [
  ['commence begin start'], ['terminate end finish cease expire stop'], ['notify notification notice tell inform inforce'], ['receipt receive get got'], ['sum amount money'], ['premises property'], ['provide give supply'], ['obtain get'], ['purchase buy bought'], ['retain keep kept hold withhold'], ['remit pay'],
  ['invoice bill'], ['endeavour endeavor effort try'], ['prior before'], ['subsequent after following'], ['assist help'], ['require need'], ['request ask'], ['breach break broke broken'], ['consent agree approve permission approval'], ['liable liability responsible responsibility'], ['remedy fix repair good'], ['fail failure miss'], ['deduct take'], ['permit allow let'], ['residue rest'], ['written writing write'], ['complete completion finish'], ['return back'], ['maintain keep'], ['additional extra more'], ['immediately once straight away'], ['sufficient enough'], ['delay late'], ['defect defective fault faulty'], ['price cost'], ['exceed more over above'], ['annual yearly year'], ['least minimum fewer less'], ['most maximum limit cap'],
].map(([w]) => w.split(' '));
const stem = (w) => { let s = w; for (const [end, put] of [['ies', 'y'], ['ments', ''], ['ment', ''], ['ings', ''], ['ing', ''], ['ied', 'y'], ['ed', ''], ['es', ''], ['s', ''], ['ly', ''], ['e', '']]) if (s.endsWith(end) && s.length - end.length >= 3 && !s.endsWith('ss')) { s = s.slice(0, s.length - end.length) + put; break; } return s.replace(/(.)\1$/u, '$1'); };
const ODD = { paid: 'pay', gave: 'give', given: 'give', held: 'hold', kept: 'keep', made: 'make', sent: 'send', sold: 'sell', told: 'tell', left: 'leave', found: 'find', lent: 'lend', took: 'take', taken: 'take', begun: 'begin', began: 'begin', written: 'write', brought: 'bring', bought: 'buy', said: 'say', met: 'meet', chosen: 'choose', chose: 'choose', done: 'do', gone: 'go', went: 'go' };
const root = (w) => stem(stem(Object.hasOwn(ODD, w) ? ODD[w] : w)), GROUP = new Map();
SAME.forEach((g, i) => g.forEach((w) => { const r = root(w); GROUP.set(r, [...(GROUP.get(r) || []), i]); }));
const near = (a, b) => a.slice(0, 5) === b.slice(0, 5) || (GROUP.get(a) || []).some((g) => (GROUP.get(b) || []).includes(g));
function words(text, names) {
  return [...str(text).matchAll(/\p{L}[\p{L}\p{M}]*(?:['’]\p{L}+)?/gu)].filter((m) => !/n['’]t$/iu.test(m[0])).map((m) => { const w = m[0].toLowerCase().replace(/['’].*$/u, ''); return { w, at: m.index, end: m.index + w.length, root: root(w) }; })
    .filter(({ w }) => w.length > 1 && !SMALL.has(w) && !COUNTS.has(w) && !names.has(w));
}
const nots = (text) => [...str(text).matchAll(/\b(?:not|no|never|cannot|without|unless|except|neither|nor)\b|n['’]t\b/giu)].map((m) => [m.index, m.index + m[0].length]);
export function redline(before, after, parties, you) {
  const names = new Set([...list(parties), you].flatMap((x) => str(x).toLowerCase().split(/\s+/))), a = words(before, names), b = words(after, names);
  return { fresh: b.filter((x) => !a.some((y) => near(x.root, y.root))).map((x) => [x.at, x.end]).concat(nots(after).slice(nots(before).length)).sort((x, y) => x[0] - y[0]), gone: [...new Set(a.filter((x) => !b.some((y) => near(x.root, y.root))).map((x) => x.w))], of: new Set(a.map((x) => x.w)).size };
}
export default { redline };

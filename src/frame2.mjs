// frame2.mjs: the frame, second edition. frame.mjs sat the first blind exam of the studio and stays as it was sealed. That exam named what was missing, and it is here: brackets are set words; a gap
// that only ever copied from the notes goes on copying; a full gap never glues words together; a day in capitals is found in the notes; an answer keeps to its examples' alphabet.
// The exact words every example has, in order, with a gap wherever they differ. A skill's sense goes into an AI as a place; its set words go as words.
//   learn(answers, notes)        → { ok, runs: [text, ...], gaps: [{ least, most, caps, plain, head, shape, exact, long, space, marks }, ...], open, shut } | { ok: false, why }
//        runs are the set words in order, each with the space or line break it starts with. gaps[i] is what comes before runs[i], and the last gap comes after the last run.
//        open: every answer starts with runs[0]. shut: every answer ends with the last run.
//        a gap knows its length in words (least, most), whether it is always in capitals (caps), always one sentence (plain), always starting with a capital or a figure (head), always one shape such as AB12 CDE (shape, and exact to the letter or not), its longest in letters (long), whether it starts with a space, and the marks it may hold (marks)
//        and, when the notes of each example are given, what it has only ever taken from them (copy): every word, or the names and figures, or the figures. up: how many words it starts with in capitals. latin: no other alphabet
//   next(frame, text, notes)     → { want, sure, end }   where an answer written this far stands
//        want = the set words still to come here, or ''. sure: it must be those (a start already made, or a gap longer than any example's).  end: it may stop here
//   fits(frame, text, piece, notes)   → may this piece come next? A code or a figure that always has one shape is copied from the notes when they hold one
//   finish(frame, text)   → the answer, cut where the frame ends, with a gap put in capitals where every example's was
//   show(frame)           → 'Hats off to ▢, who ▢. Coached by ▢.'
// The AI takes its own best word that fits. It chooses when a gap is full; the frame says what comes after it. Pure and total: garbage in gives a reason or an open frame, never a throw.
import { content, SMALL } from './truth.mjs';
export const LEAST = 3, GAP = '▢';
const no = (why) => ({ ok: false, why }), list = (x) => (Array.isArray(x) ? x : []), str = (x) => (typeof x === 'string' ? x : ''), words = (t) => (t.match(/[\p{L}\p{N}]+(?:[.,'’:][\p{L}\p{N}]+)*/gu) || []).length;
// a full stop that ends a sentence: not the one in 3.15, and not the one after Mr or p.m.
const STOP = /(?<!(?:^|[^\p{L}\p{N}])(?:Mr|Mrs|Ms|Dr|St|No|\p{L}))[.!?]/u, ends = (t) => { for (const { index: at } of t.matchAll(/[.!?]/g)) if (!/\p{N}/u.test(t[at + 1] || '') && STOP.test(t.slice(Math.max(0, at - 5), at + 1))) return at; return -1; };
const code = (t) => t.trim().replace(/\p{Lu}/gu, 'A').replace(/\p{Ll}+/gu, 'a').replace(/\p{N}/gu, '9'), loose = (t) => code(t).replace(/A+/g, 'A').replace(/9+/g, '9'), shape = (G, t) => (G.exact ? code(t) : loose(t)), FREE = ",'’- ", HINGE = /^ (?:on|until|by|from|at|before|after|because|while|unless|who|which)$/u, first = (t) => (/^\p{Lu}/u.test(t.trim()) ? 'A' : /^\p{N}/u.test(t.trim()) ? '9' : ''), odd = (t) => [...t].filter((c) => !/[\p{L}\p{N}\p{M} ]/u.test(c) && !'.!?'.includes(c));
const units = (t) => t.match(/\n|[^\S\n]*(?:[\p{L}\p{N}]+(?:['’]\p{L}+|(?<=\p{N})[.,:]\p{N}+)*|[^\s\p{L}\p{N}])/gu) || [], lines = (t) => t.trim().split(/\s*\n\s*/).join('\n');
const weight = (u) => (u.includes('\n') ? 4 : content(u).length ? 3 : /[|•:?£$€()[\]–—-]/.test(u) || HINGE.test(u) ? 2 : 1);
// the heaviest list of units that both hold, in order, as places in each
function both(a, b) {
  const T = Array.from({ length: a.length + 1 }, () => new Float64Array(b.length + 1)), take = (i, j) => (a[i] === b[j] ? weight(a[i]) + (a[i + 1] === b[j + 1] ? 0.01 : 0) + T[i + 1][j + 1] : 0);   // neighbours in both are worth a little more
  for (let i = a.length - 1; i >= 0; i -= 1) for (let j = b.length - 1; j >= 0; j -= 1) T[i][j] = Math.max(T[i + 1][j], T[i][j + 1], take(i, j));
  const out = []; let i = 0, j = 0; while (T[i][j]) { if (T[i][j] === take(i, j)) { out.push([i, j]); i += 1; j += 1; } else if (T[i][j] === T[i + 1][j]) i += 1; else j += 1; } return out;
}
const tokens = (t) => t.match(/[\p{L}\p{N}]+(?:['’.,:][\p{L}\p{N}]+)*/gu) || [], alien = /(?!\p{Script=Latin})\p{L}/u, FIGURE = /\p{N}/u, NAME = /^\p{Lu}/u;
const LEVELS = ['words', 'names', 'figures'], due = (copy, w, first) => (copy === 'words' ? !SMALL.has(w.toLowerCase()) : copy !== '' && (FIGURE.test(w) || (copy === 'names' && !first && NAME.test(w))));   // must this word be one from the notes?
let last = ['', new Set()]; const known = (notes) => { if (last[0] !== notes) last = [notes, new Set(tokens(notes).map((w) => w.toLowerCase()))]; return last[1]; };
const loud = (t) => { const w = tokens(t), i = w.findIndex((x) => !/^(?:\p{Lu}['’]?){2,}$/u.test(x)); return i < 0 ? w.length : i; };
export function learn(answers, notes) {
  const A = list(answers).filter((a) => typeof a === 'string' && a.trim()).map((a) => units(lines(a))), N = list(notes).map(str); if (A.length < LEAST) return no(`it needs at least ${LEAST} finished answers`);
  let same = A[0]; for (const a of A.slice(1)) same = both(same, a).map(([i]) => same[i]);
  const at = A.map((a) => both(same, a)); if (at.some((p) => p.length !== same.length)) return no('the set words do not line up');
  // side by side in every answer: one run of set words
  const runs = []; same.forEach((u, i) => { const on = i > 0 && at.every((p) => p[i][1] === p[i - 1][1] + 1); if (on) runs.at(-1).push(i); else runs.push([i]); });
  const last = (r) => at.every((p, k) => p[r.at(-1)][1] === A[k].length - 1), text = (k, from, to) => A[k].slice(from, to).join(''), by = (r, q) => A.every((_, k) => words(text(k, at[k][r.at(-1)][1] + 1, at[k][q[0]][1])) < 2),   // no more than a word between them, every time
    close = runs.map((r, i) => i + 1 < runs.length && [r, runs[i + 1]].some((x) => /\p{L}/u.test(same[x[0]])) && by(r, runs[i + 1])), kept = runs.filter((r, i) => last(r) || r.length > 1 || weight(same[r[0]]) > 1 || close[i] || close[i - 1]);
  const gaps = Array.from({ length: kept.length + 1 }, (_, g) => { const T = A.map((a, k) => text(k, g ? at[k][kept[g - 1].at(-1)][1] + 1 : 0, g < kept.length ? at[k][kept[g][0]][1] : a.length)), n = T.map(words); return { least: Math.min(...n), most: Math.max(...n), caps: T.every((t) => /\p{L}{2}/u.test(t) && t === t.toUpperCase()), plain: T.every((t) => ends(t) === -1), head: T.every((t) => first(t) && first(t) === first(T[0])) ? first(T[0]) : '', exact: T.every((t) => code(t) === code(T[0])), shape: T.length > LEAST && /9/.test(code(T[0])) && T.every((t) => loose(t) === loose(T[0])) ? (T.every((t) => code(t) === code(T[0])) ? code : loose)(T[0]) : '', long: 2 * Math.max(...T.map((t) => t.length)) + 6, space: T.every((t) => t.startsWith(' ')), marks: [...new Set(T.flatMap(odd))].join(''), copy: N.length === T.length ? LEVELS.find((c) => T.every((t, k) => tokens(t).every((w, i) => !due(c, w, i === 0) || known(N[k]).has(w.toLowerCase())))) ?? '' : '', up: Math.min(...T.map(loud)), latin: !T.some((t) => alien.test(t)) }; });
  return { ok: true, runs: kept.map((r) => r.map((i) => same[i]).join('')), gaps, open: kept.length > 0 && at.every((p) => p[kept[0][0]][1] === 0), shut: kept.length > 0 && last(kept.at(-1)) };
}
const good = (f) => Array.isArray(f?.runs) && Array.isArray(f.gaps) && f.gaps.length === f.runs.length + 1 && f.runs.every((r) => typeof r === 'string' && r) && f.gaps.every((g) => typeof g?.marks === 'string' && typeof g.shape === 'string');
const INSIDE = /[\p{L}\p{N}]▢[\p{L}\p{N}]|\p{N}▢[.,:]|\p{N}[.,:]▢\p{N}/u;   // part way through a word or a figure
const mark = (r) => !/[\p{L}\p{N}\n|]/u.test(r);   // set words that are only a full stop or the like: seen in many places, so never taken for the run's start on their own
// where the set words next stand in what is written, or -1. A run that is only a full stop is one that ends a sentence
function find(run, text, from) { if (!mark(run) || !/^[.!?]/.test(run)) return text.indexOf(run, from); const i = ends(text.slice(from)); return i === -1 || !text.startsWith(run, from + i) || (from + i + 1 === text.length && /\p{N}[.]$/u.test(text)) ? -1 : from + i; }   // 7. may yet be 7.30
function stand(f, text) {
  let from = 0, k = 0; for (const run of f.runs) { const i = k === 0 && f.open ? (text.startsWith(run) ? 0 : -1) : find(run, text, from); if (i < 0) break; from = i + run.length; k += 1; } return { k, gap: text.slice(from) };
}
const begun = (run, gap) => { let had = Math.min(run.length, gap.length); while (had && (!gap.endsWith(run.slice(0, had)) || run.slice(0, had) === ' ')) had -= 1; return had; };   // a space alone is the start of anything
// what the notes hold of a gap's own shape: number plates, references, figures. A date is looked up the same way
const held = (G, notes) => (!G.shape ? [] : (str(notes).match(new RegExp(`(?<![\\p{L}\\p{N}])${G.shape.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&').replace(/a/g, '\\p{Ll}+').replace(/A/g, G.exact ? '\\p{Lu}' : G.caps ? '\\p{Lu}[\\p{Lu}\\p{Ll}]*' : '\\p{Lu}+').replace(/9/g, G.exact ? '\\p{N}' : '\\p{N}+')}(?![\\p{L}\\p{N}])`, 'gu')) || []).map((o) => (G.caps ? o.toUpperCase() : o)));
const WORD = /[\p{L}\p{N}]+(?:['’.,:][\p{L}\p{N}]+)*['’.,:]?$/u, opens = (has, w) => has.has(w) || [...has].some((x) => x.startsWith(w));
// a full gap may finish the word it is on, and not run another into it
const grows = (gap, p, notes) => { const has = known(notes), was = (gap.match(WORD) || [''])[0].toLowerCase(), now = ((gap + p).match(WORD) || [''])[0].toLowerCase(); return !has.has(was) || opens(has, now); };
export function next(frame, written, notes = '') {
  const text = str(written); if (!good(frame)) return { want: '', sure: false, end: true }; const { k, gap } = stand(frame, text), run = frame.runs[k], G = frame.gaps[k], n = words(gap), most = /(?:^|[^\p{L}])(?:Mr|Mrs|Ms|Dr|St)\.?$/u.test(gap) ? Infinity : Math.max(1, Math.floor(G.most * 1.5));
  const own = k === 0 && frame.open ? [] : held(G, notes), so = gap.trim(), from = own.includes(so) ? undefined : so ? own.find((o) => o.startsWith(so)) : own.every((o) => o === own[0]) ? own[0] : undefined;   // a code that is begun is copied to its end
  if (from) return { want: (G.space && !gap ? ' ' : '') + from.slice(so.length), sure: false, end: false };
  if (run === undefined) return { want: '', sure: frame.shut || n >= most || gap.length > G.long, end: frame.shut || n >= Math.max(1, G.least) };
  if (k === 0 && frame.open) return { want: run.startsWith(text) ? run.slice(text.length) : run, sure: true, end: false };
  const had = begun(run, gap), on = Boolean(had) && ((!mark(run.slice(0, had)) && !(run.slice(0, had) === '\n' && G.marks.includes('\n'))) || (G.plain && ends(gap) === gap.length - had && !/\p{N}[.]$/u.test(gap)));
  return { want: had || n >= Math.max(1, G.least) ? run.slice(had || Number(gap.endsWith(' ') && run.startsWith(' '))) : '', sure: on || n >= most || gap.length > G.long, over: !on, end: frame.shut && k === frame.runs.length - 1 && gap.endsWith(run) && /\p{N}[.]$/u.test(gap) };
}
// every word that must come from the notes does, and the one still being written may yet
const taken = (G, body, done, notes) => { if (!G.copy || !notes) return true; const has = known(notes), part = done ? '' : (body.match(WORD) || [''])[0], all = tokens(body.slice(0, body.length - part.length)); return all.every((w, i) => !due(G.copy, w, i === 0) || has.has(w.toLowerCase())) && (!part || !due(G.copy, part.replace(/['’.,:]$/u, ''), all.length === 0) || opens(has, part.toLowerCase()) || has.has(part.toLowerCase().replace(/['’.,:]$/u, '')) || (G.copy === 'words' && [...SMALL].some((x) => x.startsWith(part.toLowerCase())))); };
// may a gap hold this much, so far?
const may = (G, run, gap, own, notes) => holds(G, run, gap, gap.slice(0, gap.length - begun(run, gap)), own, notes) || (/\p{N}[.]$/u.test(gap) && holds(G, run, gap, gap, own, notes));   // a dot after a figure may be the end, or the middle of 4.50
function holds(G, run, gap, body, own, notes) {
  if (odd(body).some((c) => !G.marks.includes(c) && !FREE.includes(c))) return false;
  if (G.plain && ends(/\p{N}[.]$/u.test(body) ? body.slice(0, -1) : body) >= 0) return false; if ((body !== gap && body.endsWith(' ')) || (G.latin && alien.test(body)) || !taken(G, body, body !== gap, notes)) return false; if (/ {2}|(?:^|[^\p{L}\p{M}])\p{M}/u.test(body) || (G.space && gap && !gap.startsWith(' ') && !run.startsWith(gap))) return false; if (G.head && body.trim() && first(body) !== G.head && !/^[^\p{L}\p{N}]+$/u.test(body)) return false; if (!G.shape) return true;
  const s = shape(G, body); return G.shape.startsWith(s) && (body === gap || s === G.shape) && (!own.length || own.some((o) => (body === gap ? o.startsWith(body.trim()) : o === body.trim())));
}
export function fits(frame, written, piece, notes = '') {
  const text = str(written), p = str(piece); if (!good(frame)) return true; if (!p) return false; const a = next(frame, text, notes), A = stand(frame, text), G = frame.gaps[A.k], run = frame.runs[A.k] ?? '', own = held(G, notes); const met = a.over && run !== '' && a.want === '' && A.gap.endsWith(run);   // the set words are all there, and a figure’s dot left it open
  if (a.sure && !met && !(a.over && A.gap.length <= G.long && INSIDE.test(`${A.gap.slice(-2)}▢${p}`) && grows(A.gap, p, str(notes)))) return Boolean(a.want) && (a.want.startsWith(p) || p.startsWith(a.want)) && (!a.over || taken(G, A.gap, true, str(notes)));
  const B = stand(frame, text + p); if (B.k > A.k) { const full = (text + p).slice(text.length - A.gap.length, find(run, text + p, text.length - A.gap.length)); if ((G.least > 0 && !words(full)) || (G.shape && shape(G, full) !== G.shape) || (G.space && !full.startsWith(' ')) || full.endsWith(' ') || !taken(G, full, true, str(notes)) || (own.length && !own.includes(full.trim()))) return false; }
  return !B.gap || ((B.k < frame.runs.length || !frame.shut) && may(frame.gaps[B.k], frame.runs[B.k] ?? '', B.gap, held(frame.gaps[B.k], notes), str(notes)));
}
export function finish(frame, written) {
  const text = str(written).trim(); if (!good(frame)) return text; let out = '', from = 0;
  for (let k = 0; k <= frame.runs.length; k += 1) { const run = frame.runs[k], i = run === undefined ? -1 : find(run, text, from), gap = text.slice(from, i < 0 ? undefined : i); if (run === undefined && frame.shut) break; let n = frame.gaps[k].caps ? Infinity : frame.gaps[k].up || 0; out += gap.replace(/[\p{L}\p{N}]+(?:['’.,:][\p{L}\p{N}]+)*/gu, (w) => (n-- > 0 ? w.toUpperCase() : w)); if (i < 0) break; out += run; from = i + run.length; }
  return out.trim();
}
export const show = (f) => (good(f) ? f.gaps.map((g, i) => `${i === 0 && f.open ? '' : i === f.runs.length && f.shut ? '' : ` ${GAP}`}${f.runs[i] ?? ''}`).join('').trim() : '');
export default { LEAST, GAP, learn, next, fits, finish, show };

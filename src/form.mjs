// form.mjs: what kind of thing is being made? Read off a few finished examples, by rule, with no AI in it. The maker gives the AI the skill;
// this gives the page a way to tell whether what it wrote really is one, for a job nobody has seen before.
//   learn(examples)            → { ok, form } | { ok: false, why }   examples = [{ in, out }], 3 to 12 of them
//       form = { lines: [least, most], rows: [{ open, close, mark, end, caps }], rest: the same for any later line, words: [least, most],
//                says: { we, i, you }: 'always' | 'never' | '', stock: the set words that are in no notes, keeps: the kinds of fact every example kept,
//                fresh: the largest share of its own words an example brought, turns: may it put in a "not", or leave one out }
//   shaped(form, text)         → { ok, why }                         is it that kind of thing?
//   judge(form, notes, text)   → { ok, why, look, lit, shape }       and is every fact in it from these notes? why = what makes it wrong; look = worth a second look
//   opens(form)                → what each line always begins with, for the cartridge's own openings
//   sheet(text)                → [[notes, answer], ...]                 two columns pasted from a spreadsheet, or a CSV file, with quotes and new lines inside a cell
//   tell(form)                 → ['It is 3 lines.', ...]                the rules it found, in plain words
// Only what EVERY example does is a rule. Pure and total: garbage in gives a reason, never a throw.
import { read } from './facts.mjs';
import { weigh, content, near } from './truth.mjs';
export const LEAST = 3, MOST = 12, LONG = 1200;
const str = (x) => (typeof x === 'string' ? x : ''), list = (x) => (Array.isArray(x) ? x : []), obj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x), no = (why) => ({ ok: false, why });
export const rows = (t) => str(t).split('\n').map((l) => l.trim()).filter(Boolean);
const count = (t) => (str(t).match(/[\p{L}\p{N}£$€%][\p{L}\p{N}£$€%.,'’-]*/gu) || []).length, kind = (f) => f.split(' ')[0];
// how a line starts, when it starts with a mark and not a word, and how it ends
const mark = (l) => (/^[-–—*•+>#~=]+(?= )/u.exec(l) || [/^\(?\d+[.):](?= )/u.test(l) ? '1' : /^\[[ x]?\]/u.test(l) ? '[ ]' : ''])[0], end = (l) => (/[.!?:;,]$/u.exec(l) || [''])[0], caps = (l) => /\p{Lu}{2}/u.test(l) && !/\p{Ll}/u.test(l);
const SAYS = { we: /\b(?:we|us|our|ours)\b/iu, i: /\bI\b|\b(?:me|my|mine)\b/u, you: /\b(?:you|your|yours)\b/iu };
const all = (v) => (v.every((x) => x === v[0]) ? v[0] : null);
// what every one of these lines begins with, or ends with, in whole words
function shared(lines, back) {
  const W = lines.map((l) => { const w = l.split(' '); return back ? w.reverse() : w; }), n = W[0].findIndex((x, i) => !W.every((w) => w[i] === x)), w = n < 0 ? W[0] : W[0].slice(0, n); return (back ? w.reverse() : w).join(' ');
}
const label = (o) => o.replace(/^(.*:) (.+)$/u, (all, a, b) => (content(b).length ? all : a));   // "FOR: A" is the label FOR:, and an accident
const row = (L) => ({ open: label(shared(L, false)), close: shared(L, true), mark: all(L.map(mark)), end: all(L.map(end)), caps: L.every(caps) });
export function learn(examples) {
  const E = list(examples).filter((e) => obj(e) && str(e.in).trim() && str(e.out).trim());
  if (E.length < LEAST) return no(`give it at least ${LEAST} finished examples, each with its notes`);
  if (E.length > MOST) return no(`${MOST} examples are the most it reads`);
  if (E.some((e) => e.in.length > LONG || e.out.length > LONG)) return no(`keep each example under ${LONG} letters`);
  if (new Set(E.map((e) => e.out.trim())).size < E.length) return no('two of the examples have the same answer');
  const R = E.map((e) => rows(e.out)), n = R.map((r) => r.length), least = Math.min(...n), most = Math.max(...n), later = R.flatMap((r) => r.slice(least)), size = E.map((e) => count(e.out));
  // a set word is in two answers or more, and in neither of their notes
  const seen = new Map(); for (const e of E) { const from = content(e.in).map((w) => w.root); for (const w of new Map(content(e.out).map((x) => [x.w, x])).values()) if (!from.some((f) => near(f, w.root))) seen.set(w.w, (seen.get(w.w) || 0) + 1); }
  const kinds = new Set(E.flatMap((e) => read(e.in)).map(kind)), keeps = [...kinds].filter((k) => k !== 'not' && E.filter((e) => read(e.in).some((f) => kind(f) === k)).length >= LEAST && E.every((e) => { const got = read(e.out); return read(e.in).filter((f) => kind(f) === k).every((f) => got.includes(f)); })).sort();
  const stock = [...seen].filter(([, c]) => c > 1).map(([w]) => w).sort(), W = E.map((e) => weigh({ source: e.in, text: e.out, stock, need: e.in, keepsNot: true }));
  return { ok: true, form: { lines: [least, most], rows: Array.from({ length: least }, (_, i) => row(R.map((r) => r[i]))), rest: later.length ? row(later) : null, words: [Math.min(...size), Math.max(...size)], says: Object.fromEntries(Object.entries(SAYS).map(([k, re]) => { const y = E.filter((e) => re.test(e.out)).length; return [k, y === E.length ? 'always' : y ? '' : 'never']; })), stock, keeps,
    fresh: Math.max(...E.map((e, i) => W[i].lit.length / Math.max(1, content(e.out).length))), turns: { added: W.some((w) => w.why.includes('added not')), lost: W.some((w) => w.why.some((x) => x.startsWith('lost not'))) } } };
}
const good = (f) => obj(f) && list(f.lines).length === 2 && Array.isArray(f.rows) && f.rows.every(obj) && list(f.words).length === 2 && obj(f.says) && Array.isArray(f.stock) && Array.isArray(f.keeps);
const WHO = { we: 'us', i: 'the writer', you: 'the reader' };
export function shaped(form, text) {
  if (!good(form)) return no('this job has no examples yet');
  const t = str(text).trim(), R = rows(t), [a, b] = form.lines, n = count(t); if (!t) return no('nothing was written');
  if (/(?!\p{Script=Latin})\p{L}/u.test(t)) return no('it slipped into another alphabet');
  const spare = a === b ? 0 : 1; if (R.length < a - spare || R.length > b + spare) return no(a === b ? `your examples have ${a} ${a === 1 ? 'line' : 'lines'}, and this has ${R.length}` : `your examples have ${a} to ${b} lines, and this has ${R.length}`);
  for (const [i, l] of R.entries()) {
    const r = form.rows[i] || form.rest; if (!obj(r)) continue; const at = `line ${i + 1}`;
    if (str(r.open) && !(l === r.open || l.startsWith(`${r.open} `))) return no(`${at} should start “${r.open}”`);
    if (str(r.close) && !(l === r.close || l.endsWith(` ${r.close}`))) return no(`${at} should end “${r.close}”`);
    if (typeof r.mark === 'string' && mark(l) !== r.mark) return no(r.mark ? `${at} should start with “${r.mark === '1' ? 'a number' : r.mark}”` : `${at} should not start with a mark`);
    if (typeof r.end === 'string' && end(l) !== r.end) return no(r.end ? `${at} should end with “${r.end}”` : `${at} should end without a stop`);
    if (r.caps === true && !caps(l)) return no(`${at} should be in capitals`);
  }
  if (n < Math.floor(form.words[0] * 0.5)) return no('it is much shorter than your examples'); if (n > Math.ceil(form.words[1] * 1.6)) return no('it is much longer than your examples');
  for (const k of Object.keys(SAYS)) { const has = SAYS[k].test(t); if (form.says[k] === 'always' && !has) return no(`your examples always speak of ${WHO[k]}, and this does not`); if (form.says[k] === 'never' && has) return no(`your examples never speak of ${WHO[k]}, and this does`); }
  return { ok: true, why: '' };
}
const NAME = /^\p{Lu}\p{Ll}+$/u, opening = (t, at) => /(?:^|[.!?:\n]["'“‘]?\s*|[-•*]\s)$/u.test(t.slice(0, at));
export function judge(form, notes, text) {
  const s = shaped(form, text), t = str(text); if (!good(form)) return { ok: false, why: [s.why], look: [], lit: [], shape: false };
  const src = str(notes), w = weigh({ source: src, text: t, stock: form.stock, need: src, keepsNot: true }), got = read(t), lost = read(src).filter((f) => form.keeps.includes(kind(f)) && !got.includes(f)).map((f) => `lost ${f}`);
  const names = w.lit.filter(([a, b]) => NAME.test(t.slice(a, b)) && !opening(t, a)).map(([a, b]) => `“${t.slice(a, b)}” is not in your notes`), fresh = w.lit.length, size = content(t).length;
  const why = [...(s.ok ? [] : [s.why]), ...names, ...w.why.filter((x) => /^added (?!not$|“)/u.test(x) || (x === 'added not' && !form.turns?.added) || (x === 'lost not' && !form.turns?.lost)), ...lost];
  if (fresh > 1 && fresh / Math.max(1, size) > (form.fresh || 0) + 0.15) why.push(`${fresh} of its words are not in your notes`);
  return { ok: why.length === 0, why, look: w.why.filter((x) => !why.includes(x) && !/^lost (?!“|not)/u.test(x)), lit: w.lit, shape: s.ok };
}
// a cartridge carries at most six openings of forty letters, and stops at the first line that has none
export function opens(form) { const out = []; if (good(form)) for (const r of form.rows.slice(0, 6)) { const w = []; for (const x of str(r.open).split(' ').filter(Boolean)) { if ([...w, x].join(' ').length > 40) break; w.push(x); } if (!w.length) break; out.push(w.join(' ')); } return out; }
export function sheet(text) {
  const t = str(text).replace(/\r\n?/gu, '\n').replace(/^\uFEFF/u, ''), by = /\t/u.test(t) ? '\t' : ',', out = []; let line = [], cell = '', quoted = false;
  const shut = () => { line.push(cell.trim()); cell = ''; }, done = () => { shut(); if (line[0] && line[1]) out.push([line[0], line[1]]); line = []; };
  for (let i = 0; i < t.length; i += 1) {
    const c = t[i];
    if (quoted) { if (c !== '"') cell += c; else if (t[i + 1] === '"') { cell += '"'; i += 1; } else quoted = false; } else if (c === '"' && !cell.trim()) { cell = ''; quoted = true; } else if (c === by) shut(); else if (c === '\n') done(); else cell += c;
  }
  done(); return out;
}
const SPEAKS = { we: '“we”', i: '“I”', you: '“you”' };
export function tell(form) {
  if (!good(form)) return []; const [a, b] = form.lines, R = form.rows, out = [a === b ? `It is ${a === 1 ? 'one line' : `${a} lines`}.` : `It is ${a} to ${b} lines.`], at = R.findIndex((r) => r.caps === true);
  const set = (k) => R.map((r, i) => (str(r[k]) ? `${R.length > 1 ? `line ${i + 1} ` : ''}“${r[k]}”` : '')).filter(Boolean).join(', '), says = (v) => Object.keys(SPEAKS).filter((k) => form.says[k] === v).map((k) => SPEAKS[k]);
  if (set('open')) out.push(`It always starts ${set('open')}.`); if (set('close')) out.push(`It always ends ${set('close')}.`); if (at >= 0) out.push(`${R.length > 1 ? `Line ${at + 1}` : 'It'} is in capitals.`);
  if (says('always').length) out.push(`It says ${says('always').join(' and ')}.`); if (says('never').length) out.push(`It never says ${says('never').join(' or ')}.`);
  if (form.keeps.length) out.push(`It keeps every ${form.keeps.join(', ')} from the notes.`); return out;
}
export default { LEAST, MOST, LONG, rows, learn, shaped, judge, opens, sheet, tell };

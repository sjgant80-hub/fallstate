// release.mjs: say it, or hold it back. The brain gets a few tries at a clause, and is told what it lost. The first try that is
// really in the mode, has moved no fact and is a real rewrite is said, by 'ai'. If none is, the clause with only the names and the
// old words swapped is said, by 'swap', when that passes the same checks: no AI wrote it, and it is labelled so. If that fails
// too, it is held back: the clause is shown as the lawyer approved it, with the reasons.
//   judge(mode, clause, parties, you, text)     → { ok, seen, why, swap }  why = '' or the first reason; swap = it hardly changed a word
//   release(mode, clause, parties, you, tries, bar) → { said: true, by, text, tries: n, seen, why } | { said: false, by: '', text: clause, tries: n, seen, why: [each reason] }
//                                                 a try is a text, or { text, read } with the reader's score, which must reach bar
//   bones(mode, clause, parties, you)           → the fewest words that still carry every fact. The AI is nudged to these only
//   remind(mode, clause, parties, you, text)    → what it is told before it tries again
//   receipt(row)                                → the record of one answer: what went in, where it was cited, what came out, what was checked
//   again(record)                               → { ok, why }  run the check again from the record alone
//   PLAN                                        → each try: how strong the file is, how hard to nudge to the clause's own words, and to its bones
// Pure and total.
import { law, read, clause as compare } from './facts.mjs';
import { said, own } from './modes.mjs';
import { redline } from './redline.mjs';
export const PLAN = [[1, 2, 2], [1, 3, 2], [0.85, 2, 4], [1.15, 2, 3], [1, 1, 5], [0.85, 4, 2], [1.15, 1, 5], [1, 3, 4]], FAR = { fresh: 3, gone: 0.5, alike: 0.9 }, VERSION = 'fallstate-answer/1';
const str = (x) => (typeof x === 'string' ? x : ''), list = (x) => (Array.isArray(x) ? x : []);
const KIND = { 'date 1': 'the first of the month', condition: 'a condition (if, unless, until)', 'at most': 'a limit (within, no more than)', 'at least': 'a minimum (at least)', 'more than': '“more than”', 'less than': '“less than”', not: 'the word “not”' };
const WIDE = 'it wandered: too many words the clause does not have', SHORT = 'it left too much of the clause out', SAME = 'it only swapped the names', UNSURE = 'on a second reading it may not say the same thing';
const COIN = { GBP: '£', EUR: '€', USD: '$' };
export function name(fact) {   // a fact the way a person says it
  const [kind, a, ...rest] = str(fact).split(' '), more = rest.join(' ');
  if (kind === 'money') return `${COIN[a]}${more}`;
  if (kind === 'percent') return `${a}%`;
  if (kind === 'number') return `${a}${more ? ` ${more}${more === 'times' ? '' : 's'}` : ''}`;
  if (kind === 'day' || kind === 'month') return a[0].toUpperCase() + a.slice(1);
  if (kind === 'time' || kind === 'address' || kind === 'reference') return a;
  if (Object.hasOwn(KIND, fact)) return KIND[fact];
  return `“${fact}”`;
}
export const clean = (clause, text) => (/["“”]/u.test(str(clause)) ? str(text) : str(text).replace(/["“”]/gu, '')).trim();   // the AI sometimes puts its whole answer in quotation marks
const words = (t) => str(t).toLowerCase().match(/[\p{L}\d]+/gu) || [];
export function alike(a, b) {   // how much of two texts is the same words in the same order, 0 to 1
  const A = words(a), B = words(b), d = Array(B.length + 1).fill(0);
  for (const x of A) { let last = 0; for (let j = 1; j <= B.length; j++) { const was = d[j]; d[j] = x === B[j - 1] ? last + 1 : Math.max(d[j], d[j - 1]); last = was; } }
  return A.length + B.length ? (2 * d[B.length]) / (A.length + B.length) : 1;
}
export function judge(mode, clause, parties, you, text) {
  const client = mode === 'letter' ? you : '', m = said(mode, clause, text, you), f = compare(clause, text, parties, client), swap = alike(own(mode, clause, you), text) > FAR.alike, no = (why) => ({ ok: false, seen: f.seen, why, swap });
  if (f.seen === 0) return no('there is no fact in this clause the checker can read, so it vouches for nothing');
  if (f.lost.length) return no(`it lost ${f.lost.map(name).join(', ')}`);
  if (f.added.length) return no(`it added ${f.added.map(name).join(', ')}`);
  if (!m.ok) return no(m.why);
  const r = redline(clause, text, parties, client);
  if (r.fresh.length > FAR.fresh) return no(WIDE);
  return r.gone.length > FAR.gone * r.of ? no(SHORT) : { ok: true, seen: f.seen, why: '', swap };
}
export function bones(mode, clause, parties, you) {
  const t = own(mode, clause, you), client = mode === 'letter' ? you : '', W = t.match(/[\p{L}\p{N}£$€%][\p{L}\p{N}£$€%.,'’-]*/gu) || [];
  const bare = (w) => w.toLowerCase().replace(/[.,'’-]+$/u, ''), keep = new Set(W.map(bare)), left = () => t.replace(/[\p{L}\p{N}£$€%][\p{L}\p{N}£$€%.,'’-]*/gu, (w) => (keep.has(bare(w)) ? w : ''));
  for (const k of [...keep]) { keep.delete(k); if (!compare(t, left(), parties, client).ok) keep.add(k); }   // leave a word out for good when no fact goes with it
  return [...keep].map((k) => W.find((w) => bare(w) === k).replace(/[.,'’-]+$/u, '')).join(' ');
}
export function remind(mode, clause, parties, you, text) {
  const j = judge(mode, clause, parties, you, text), lost = compare(clause, text, parties, mode === 'letter' ? you : '').lost;
  if (!lost.length) return j.ok && j.swap ? 'Say it in your own words.' : j.why === WIDE ? 'Add nothing.' : j.why === SHORT ? 'Leave nothing out.' : '';
  const bits = str(clause).trim().replace(/[.]$/u, '').split(/[,;:]\s+|\s+(?=(?:if|unless|provided|except|until|once|within|before|after|by|on|at least|no more|not more|not less|no less|up to|without|only)\s)/iu).filter(Boolean);
  const has = (b) => { const f = [...read(b, 'en'), ...law(b, parties, '')]; return lost.some((x) => f.includes(x) || (x === 'before' && /\b(?:before|by|until)\b/iu.test(b)) || (x === 'after' && /\bafter\b/iu.test(b))); }, held = bits.filter(has);
  return `Keep these in: ${(held.length ? held : [str(clause).trim()]).map((b) => `"${own(mode, b, you)}"`).join(', ')}.`;
}
export function release(mode, clause, parties, you, tries, bar = null) {
  const why = []; let seen = 0;
  for (const t of list(tries)) {
    const text = clean(clause, typeof t === 'string' ? t : t?.text), j = judge(mode, clause, parties, you, text); seen = j.seen;
    if (j.ok && !j.swap && (bar === null || t?.read >= bar)) return { said: true, by: 'ai', text, tries: why.length + 1, seen, why, read: bar === null ? null : t.read };
    why.push(!j.ok ? j.why : j.swap ? SAME : UNSURE);
  }
  const plain = own(mode, clause, you), text = plain.charAt(0).toUpperCase() + plain.slice(1), j = judge(mode, clause, parties, you, text);
  return why.length && j.ok ? { said: true, by: 'swap', text, tries: why.length, seen: j.seen, why, read: null } : { said: false, by: '', text: str(clause).trim(), tries: why.length, seen, why, read: null };
}
export function receipt({ clause, cite, parties, you, mode, file, brain, out } = {}) {
  const facts = [...new Set([...read(clause, 'en').filter((x) => x !== 'not'), ...law(clause, parties, '')])].sort();
  return { v: VERSION, clause: str(clause).trim(), cite: str(cite).trim(), parties: list(parties).map(str), you: str(you), mode: str(mode), file: str(file), brain: str(brain), said: out?.said === true, by: str(out?.by), text: str(out?.text), tries: Number(out?.tries) || 0, facts, why: list(out?.why).map(str), read: Number.isFinite(out?.read) ? out.read : null };
}
export function again(r) {
  if (r === null || typeof r !== 'object' || r.v !== VERSION) return { ok: false, why: 'this is not an answer’s record' };
  if (r.said !== true) return str(r.text) === str(r.clause) && r.text ? { ok: true, why: 'held back: it shows the clause as approved' } : { ok: false, why: 'it was held back, and what it shows is not the clause' };
  const j = judge(r.mode, r.clause, r.parties, r.you, r.text);
  return j.ok ? { ok: true, why: `${j.seen} fact${j.seen === 1 ? '' : 's'} checked again, none moved` } : { ok: false, why: j.why };
}
export default { PLAN, FAR, VERSION, clean, name, alike, judge, bones, remind, release, receipt, again };

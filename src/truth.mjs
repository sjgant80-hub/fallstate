// truth.mjs: is everything in this answer in the notes it came from? The old checker knew a list of facts and let every other word
// by. This one is turned over: a word that carries meaning and is in neither the notes nor the job's own word list stops the
// answer. Then it checks what plain words can still get wrong: figures, dates, who does what, and done against still to do.
//   root(word)                      → the word without its endings: 'refunded', 'refunds' → 'refund'
//   near(a, b)                      → two roots are one word, or a pair on the short list of same meanings
//   content(text)                   → [{ w, at, end, root }] the words that carry meaning, with their places
//   strange(source, text, stock)    → [[start, end], ...] places in text of words found in neither source nor stock
//   moods(text)                     → [{ root, mood, word }] what will happen, 'sure', or may, 'maybe'
//   clauses(text)                   → [{ f, w }] each part of a sentence that holds a figure: its figures, and the roots of its words
//   weigh({ source, text, stock, need, us, them }) → { ok, why: [...], lit: [[start, end], ...] }
//       need = the part of the source whose figures must all arrive (a to-do list needs only what is still to do)
//       keepsNot = false when the job may leave a "not" out (it may never put one in)
//       us, them = names: who writes, and who is written to. In the text "we" is us and "you" is them
//       she = 'them' when the notes speak of nobody but the customer, so that their "she" is the customer
// Pure and total.
import { read as reads, split } from './facts.mjs';
const SPAN = /(\d)-(?=(?:minute|hour|day|week|month|year)s?\b)/giu;   // "a 2-hour extension" is "a 2 hour extension"
const KEPT = new Map(), read = (t) => { if (!KEPT.has(t)) KEPT.set(t, reads(t.replace(SPAN, '$1 '), 'en')); return KEPT.get(t); };   // the notes are read once, not once for each answer
const str = (x) => (typeof x === 'string' ? x : ''), list = (x) => (Array.isArray(x) ? x : []);
export const SMALL = new Set(`a an the of to in on at by for from with and or as is are was were be been being am it its itself this that these those which who whom whose what there here
 have has had having do does did doing will would shall must may might can could should not no nor cannot never without so then than but if unless until when while once because since also such
 i me my we us our ours you your yours he him his she her hers they them their theirs up out off into over under within per about via through during between before after`.split(/\s+/));
export const ODD = { paid: 'pay', gave: 'give', given: 'give', held: 'hold', kept: 'keep', made: 'make', sent: 'send', sold: 'sell', told: 'tell', left: 'leave', found: 'find', took: 'take', taken: 'take', began: 'begin', begun: 'begin', wrote: 'write', written: 'write', brought: 'bring', bought: 'buy', said: 'say', met: 'meet', chose: 'choose', chosen: 'choose', broke: 'break', broken: 'break', came: 'come', went: 'go', gone: 'go', got: 'get', lost: 'lose', spoke: 'speak', spoken: 'speak', rang: 'ring', rung: 'ring', knew: 'know', known: 'know', felt: 'feel', stolen: 'steal', torn: 'tear', worn: 'wear', shown: 'show', saw: 'see', seen: 'see', ran: 'run', leaves: 'leave' };
const ENDS = [['ements', ''], ['ement', ''], ['ments', ''], ['ment', ''], ['ings', ''], ['ing', ''], ['ies', 'y'], ['ied', 'y'], ['ed', ''], ['es', ''], ['s', ''], ['ly', ''], ['y', 'i'], ['e', '']];
const cut = (w) => { for (const [end, put] of ENDS) if (w.endsWith(end) && w.length - end.length >= (end === 'y' ? 2 : 3) && !w.endsWith('ss')) return (w.slice(0, w.length - end.length) + put).replace(/([^ls])\1$/u, '$1'); return w; };
export const root = (word) => { const w = str(word).toLowerCase().replace(/['’].*$/u, ''), a = cut(Object.hasOwn(ODD, w) ? ODD[w] : w); return cut(a); };
export const SAME = ['refund repay reimburse', 'sorry apologise apology', 'call phone ring telephone', 'send post ship dispatch', 'fix repair mend', 'broken damaged', 'late delay', 'begin start', 'finish complete', 'purchase buy', 'receive get', 'replace replacement swap', 'inspect check', 'visit come attend', 'booking appointment', 'tell inform notify', 'fault faulty', 'mistake error wrong', 'pay payment', 'deliver delivery', 'arrive arrival', 'choose choice', 'home house', 'parcel package', 'money cash', 'speak talk', 'collect collection', 'cancel cancellation', 'cost price'];
const GROUP = new Map();
SAME.forEach((g, i) => { for (const w of g.split(' ')) GROUP.set(root(w), i); });
export const near = (a, b) => a === b || (GROUP.has(a) && GROUP.get(a) === GROUP.get(b)) || (Math.min(a.length, b.length) >= 5 && Math.abs(a.length - b.length) <= 3 && (a.startsWith(b) || b.startsWith(a)));
const COUNTS = new Set('two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred twice pound pounds pm am'.split(' '));   // read() weighs these
export const content = (text) => [...str(text).matchAll(/\p{L}[\p{L}\p{M}]*(?:['’]\p{L}+)?/gu)].filter((m) => !/^(?:\p{L}|.*n['’]t)$/u.test(m[0])).map((m) => { const w = m[0].toLowerCase().replace(/['’].*$/u, ''); return { w, at: m.index, end: m.index + w.length, root: root(w) }; }).filter(({ w }) => !SMALL.has(w) && !COUNTS.has(w));
export function strange(source, text, stock) {
  const known = [...content(source).map((x) => x.root), ...content(list(stock).join(' ')).map((x) => x.root)];
  return content(text).filter((x) => !known.some((k) => near(k, x.root))).map((x) => [x.at, x.end]);
}
const esc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), DONE = 'have|has|had|was|were|been|[’\']ve', TODO = 'will|shall|must|to|can|may|should|[’\']ll|cannot', BE = 'is|are|was|were|be|been|being|gets|got';
const irregular = new Set(Object.keys(ODD).filter((w) => w !== 'leaves'));
// a name is a capital inside a sentence, or one that opens a line and then does something
const NAMED = new RegExp(`(?<![.!?:]\\s|^|[-\\n]\\s?)\\b\\p{Lu}\\p{Ll}+\\b|(?<=^[-\\s]*|\\n[-\\s]*)\\p{Lu}\\p{Ll}+(?=:| (?:will|has|to|is|must|can|\\p{L}+ed|${[...irregular].join('|')})\\b)`, 'gmu');
// acts: who does what, and whether it is done. "We will refund" → us, refund, to do. A passive has no doer, a "she" could be anyone
export function acts(text, us, them, she = '') {
  const out = [], names = [...new Set((str(text).match(NAMED) || []))];
  const own = [...str(us).split(/\s+/), ''].filter(Boolean), other = str(them).split(/\s+/).filter((w) => !/^(?:mr|mrs|ms|miss|dr)\.?$/iu.test(w) && w);
  const who = (w) => (/^(?:we|i|us)$/iu.test(w) || own.includes(w) ? 'us' : /^(?:you|customer)$/iu.test(w) || other.includes(w) ? 'them' : /^(?:he|she)$/iu.test(w) ? she : /^(?:they|it|who|that|which)$/iu.test(w) ? '' : w.toLowerCase());
  const alt = ['we', 'i', 'you', 'customer', 'he', 'she', 'they', 'it', 'who', 'that', 'which', ...[...names, ...own, ...other].map(esc)].join('|');
  for (const s of split(text)) for (const m of s.matchAll(new RegExp(`(?<![\\p{L}])(${alt})(?::\\s*|\\s+|(?=['’]))((?:(?:${DONE}|${TODO}|${BE}|not|also|then|now|already|please)\\s+)*)(\\p{L}+)`, 'giu'))) {
    const [, name, aux, verb] = m, r = root(verb), label = m[0].slice(name.length).startsWith(':');
    if (SMALL.has(verb.toLowerCase())) continue;
    const passive = new RegExp(`\\b(?:${BE})\\s*$`, 'iu').test(aux.trim()), past = /ed$/iu.test(verb) || irregular.has(verb.toLowerCase());
    out.push({ who: passive ? '' : who(name), root: r, word: verb.toLowerCase(), when: new RegExp(`(?:^|\\s)(?:${TODO})(?:\\s|$)`, 'iu').test(aux) || label ? 'todo' : past ? 'done' : '' });
  }
  return out;
}
// what stands before a date or a time: "by 19 March" is not "on 19 March", and neither is "after 19 March"
const SIDE = [['by', /^(?:by|before|until|till|within|no later than)$/iu], ['on', /^(?:on|at|in)$/iu], ['after', /^(?:after|from|since)$/iu]];
export function sides(text) {
  const out = new Map();
  for (const m of str(text).matchAll(/\b(no later than|by|before|until|till|within|on|at|in|after|from|since)\s+(?:the\s+)?((?:\p{Lu}\p{L}+\s+)?\d[\d:.]*\s?(?:am|pm)?(?:st|nd|rd|th)?(?:\s+\p{L}+)?|(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day|(?:two|three|four|five|six|seven|ten)\s+\p{L}+)/giu)) {
    const k = read(m[2]).filter((f) => /^(?:number|time|day|month)/u.test(f)), side = SIDE.find(([, re]) => re.test(m[1]))[0];
    const key = k.find((f) => /^(?:number|time)/u.test(f)) || k[0]; if (!key) continue;
    out.set(key, (out.get(key) || new Set()).add(side));
  }
  return out;
}
// moods: is it certain, or only possible? "Will take" is not "can take"
const MOOD = /\b(?:(will|shall|must|(?:needs?|has|have) to)|(may|might|could|should|can))\s+((?:(?:not|also|then|now|be|been|have|get)\s+)*)(\p{L}+)|['’](ll)\s+((?:(?:not|also|then|now|be|been|have|get)\s+)*)(\p{L}+)/gu;
export function moods(text) {
  return [...str(text).matchAll(MOOD)].map(([, sure, , , a, , , b]) => ({ root: root(a || b), mood: sure || b ? 'sure' : 'maybe', word: (a || b).toLowerCase() }));
}
// clauses: a sentence in its smallest parts, each with its figures and its words, so a figure can be asked where it belongs
export const clauses = (text) => split(text).flatMap((x) => x.split(/(?<!\d),|,(?!\d)|;|\n|\s(?:and|but|which|because|so|then)\s/u)).map((x) => ({ f: read(x).filter(bare), w: content(x).map((y) => y.root) })).filter((c) => c.f.length);
const bare = (f) => f !== 'not', kind = (f) => f.split(' ')[0], shared = (a, b) => a.filter((x) => b.some((y) => near(x, y))).length;
// holds: whose is it? "She has a question" is not "we have a question"
const WE_HAVE = /\bwe(?: (?:have|had)|['’]ve)\s+(?:(?:an?|the|some|any|no)\s+)*(\p{L}+)/giu, ASKS = /\b(?:has|had|asked|asks|wants)\b/iu;
const UNSURE = /\b(?:if|whether)\b|\basked (?:about|for|when|how)\b/iu, ASKED = /\b(?:if|whether|ask\p{L}*|question\p{L}*)\b/iu;
const LENGTH = /\b\d+ (?:minute|hour|day|week|month|year)s? (?:will|is|are|was|were|has|have)\b/giu;
export function weigh({ source, text, stock, need, us, them, she = '', keepsNot = true } = {}) {
  const s = str(source), t = str(text), why = [], odd = strange(`${s} ${str(us)} ${str(them)}`, t, stock), have = read(s), got = read(t);
  if (!t.trim()) return { ok: false, why: ['nothing was written'], lit: [] };
  const add = (x) => { if (!why.includes(x)) why.push(x); };
  for (const [a, b] of odd) add(`“${t.slice(a, b)}” is not in your notes`);
  for (const f of got.filter(bare)) if (!have.includes(f)) add(`added ${f}`);
  for (const f of read(str(need)).filter(bare)) if (!got.includes(f)) add(`lost ${f}`);
  if (got.includes('not') && !have.includes('not')) add('added not');
  if (keepsNot && read(str(need)).includes('not') && !got.includes('not')) add('lost not');
  // a figure keeps its company: the sentence it stands in must share a word of meaning with one it came from
  const home = split(s).map((x) => ({ f: read(x), w: content(x).map((y) => y.root) }));
  for (const x of split(t)) { const w = content(x).map((y) => y.root); for (const f of read(x).filter(bare)) { const from = home.filter((h) => h.f.includes(f)); if (from.length && w.length && !from.some((h) => h.w.some((a) => w.some((b) => near(a, b))))) add(`moved ${f}`); } }
  const own = clauses(s), best = (w, cs) => Math.max(0, ...cs.map((c) => shared(w, c.w)));
  for (const c of clauses(t)) for (const f of c.f) { const mine = own.filter((h) => h.f.includes(f)), rest = own.filter((h) => !h.f.includes(f) && h.f.some((g) => kind(g) === kind(f) && !c.f.includes(g))); if (mine.length && best(c.w, rest) > best(c.w, mine)) add(`moved ${f}`); }
  // a percentage keeps the thing it is a part of, a length of time does nothing by itself, and what was only asked is not promised
  for (const x of split(t)) for (const f of read(x).filter((k) => kind(k) === 'percent')) { const of = [...s.matchAll(/(\d[\d.,]*)\s?%\s+(\p{L}+)/gu)].filter((m) => read(m[0]).includes(f) && !SMALL.has(m[2].toLowerCase())).map((m) => root(m[2])); if (of.length && !content(x).some((y) => of.some((o) => near(o, y.root)))) add(`moved ${f}`); }
  for (const m of t.matchAll(LENGTH)) if (!s.includes(m[0])) add(`moved ${m[0]}`);
  for (const x of split(t)) if (!ASKED.test(x)) for (const f of read(x).filter(bare)) { const from = split(s).filter((h) => read(h).includes(f)); if (from.length && from.every((h) => UNSURE.test(h))) add(`lost “if”: ${f}`); }
  const theirs = split(s).filter((h) => ASKS.test(h) && !/\bwe\b/iu.test(h) && (str(them).split(/\s+/).some((w) => w.length > 2 && !/^(?:Mrs|Miss)$/u.test(w) && h.includes(w)) || (she === 'them' && /^\s*(?:he|she)\b/iu.test(h)))).flatMap((h) => content(h).map((y) => y.root)), oursToo = split(s).filter((h) => /\bwe\b/iu.test(h)).flatMap((h) => content(h).map((y) => y.root));
  for (const m of t.matchAll(WE_HAVE)) { const r = root(m[1]); if (!SMALL.has(m[1].toLowerCase()) && !/ed$/iu.test(m[1]) && !irregular.has(m[1].toLowerCase()) && theirs.some((x) => near(x, r)) && !oursToo.some((x) => near(x, r))) add(`who: have ${m[1].toLowerCase()}`); }
  const felt = moods(s); for (const m of moods(t)) { const same = felt.filter((x) => x.root === m.root); if (same.length && !same.some((x) => x.mood === m.mood)) add(`${m.mood}: ${m.word}`); }
  for (const [w, re] of [['if', /\b(?:if|unless)\b/iu], ['only', /\bonly\b/iu]]) { if (re.test(str(need)) && !re.test(t)) add(`lost “${w}”`); if (re.test(t) && !re.test(s)) add(`added “${w}”`); }
  // what the notes only say did not happen is not said to have happened, and what only can be done is not said to be done
  const no = (x) => /\b(?:not|never|cannot)\b|n['’]t\b/iu.test(x), roots = (x) => content(x).map((y) => y.root), off = split(s).filter(no).flatMap(roots), on = split(s).filter((x) => !no(x)).flatMap(roots);
  for (const a of split(t).filter((x) => !no(x)).flatMap((x) => acts(x, us, them))) if (off.some((r) => near(r, a.root)) && !on.some((r) => near(r, a.root)) && !str(them).toLowerCase().split(/\s+/).includes(a.word)) add(`lost not: ${a.word}`);
  for (const a of acts(t, us, them)) { const same = felt.filter((x) => x.root === a.root); if (a.when !== 'todo' && a.who && same.length && same.every((x) => x.mood === 'maybe')) add(`sure: ${a.word}`); }
  // "her booking" is not "our booking"
  const whose = (x, re) => [...x.matchAll(re)].map((m) => root(m[1])), OUR = /\bour\s+(?:(?:next|new|last|first|own)\s+)*(\p{L}+)/giu, HER = /\b(?:his|her|your|their)\s+(?:(?:next|new|last|first|own)\s+)*(\p{L}+)/giu, hers = whose(s, HER), ours = whose(s, OUR);
  for (const r of whose(t, OUR)) if (hers.includes(r) && !ours.includes(r)) add(`who: our ${r}`);
  const was = sides(s); for (const [k, set] of sides(t)) for (const side of set) if (was.has(k) && !was.get(k).has(side)) add(`${side}, not ${[...was.get(k)][0]}: ${k}`);
  const did = acts(s, us, them, she);
  for (const a of acts(t, us, them)) {
    const same = did.filter((d) => near(d.root, a.root)); if (!same.length) continue;
    const doers = same.map((d) => d.who).filter(Boolean), times = same.map((d) => d.when).filter(Boolean);
    if (a.who && doers.length === same.length && !doers.includes(a.who) && !(a.who === 'us' && doers.some((d) => d !== 'them'))) add(`who: ${a.word}`);
    if (a.when && times.length === same.length && !times.includes(a.when)) add(`when: ${a.word}`);
  }
  return { ok: why.length === 0, why, lit: odd };
}
export default { SMALL, root, near, content, strange, acts, sides, weigh };

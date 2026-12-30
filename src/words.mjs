// words.mjs: the words a skill brings with it. A small AI does not know the Spanish for many things, and no AI knows what your
// business calls them. So a skill can carry a list, "ducks = patos", and the few words a question needs go beside the thought.
//   read(text)                    → { ok, book } | { ok: false, why }     "ducks = patos", one to a line or split by commas
//   write(book)                   → the same list as text, one to a line: what a skill file keeps
//   need(text, book)              → [[word, its word], ...] the words of the list this text uses, in order, MOST at most
//   tell(question, thought, book) → the line that goes after the thought, or '' when the list has nothing for it
//   lean(made, spelt, how)       → Map(piece → how much to add to its score) while the answer is written. made = the pieces written
//                                   so far, spelt = each listed word as pieces, the question's own first. A word begun is leaned on to its end
//                                   (how.finish). One of the first how.first is leaned towards (how.start) until it has been said
// The line is the one the files practised on (tools/learn5.py), so it must not drift. Pure and total.
export const MOST = 12, LIMIT = 2000, LONGEST = 40;
const text = (x) => (typeof x === 'string' ? x : '');
const no = (why) => ({ ok: false, why });
export function read(input) {
  const book = Object.create(null), rows = text(input).split(/[\n,;]/).map((r) => r.trim()).filter((r) => r !== '');
  if (rows.length > LIMIT) return no(`a list holds ${LIMIT} words at most`);
  for (const row of rows) {
    const [word, said, ...more] = row.split('=').map((s) => s.trim());
    if (!said || more.length > 0) return no(`"${row.slice(0, LONGEST)}" is not a pair like: customers = guests`);
    if (!/^[a-z]+$/i.test(word)) return no(`"${word.slice(0, LONGEST)}" must be one plain English word`);
    if (word.length > LONGEST || said.length > LONGEST) return no(`a word can be ${LONGEST} letters at most`);
    book[word.toLowerCase()] = said;
  }
  return { ok: true, book };
}
const has = (book, w) => Object.prototype.hasOwnProperty.call(book, w) && typeof book[w] === 'string';
const dict = (x) => (x !== null && typeof x === 'object' ? x : {});
export const write = (book) => Object.keys(dict(book)).filter((w) => has(book, w)).map((w) => `${w}=${book[w]}`).join('\n');
export function need(input, book) {
  const seen = new Set((text(input).toLowerCase().match(/[a-z]+/g) || []).filter((w) => has(dict(book), w)));
  return [...seen].slice(0, MOST).map((w) => [w, book[w]]);
}
export function tell(question, thought, book) {
  const pairs = need(`${text(question)} ${text(thought)}`, book);
  return pairs.length ? `\n\nWords to use: ${pairs.map(([a, b]) => `${a} = ${b}`).join(', ')}` : '';
}
export const LEAN = Object.freeze({ start: 5, finish: 10 });   // the lean the seal froze (data/choice-5.json)
const list = (x) => (Array.isArray(x) ? x : []);
const at = (made, i, piece) => piece.every((p, j) => made[i + j] === p);
export function lean(made, spelt, how) {
  const out = new Map(), m = list(made), { start, finish, first } = dict(how);
  for (const [n, s] of list(spelt).entries()) {
    if (list(s).length === 0) continue;
    let k = s.length - 1;
    while (!(k <= m.length && at(m, m.length - k, s.slice(0, k)))) k -= 1;   // no pieces at all always match, so it stops there
    if (k === 0 && (!(n < first) || m.some((_, i) => at(m, i, s)))) continue;
    const add = k > 0 ? finish : start;
    if (add > 0) out.set(s[k], Math.max(out.get(s[k]) || 0, add));
  }
  return out;
}
export default { MOST, LIMIT, LONGEST, LEAN, read, write, need, tell, lean };

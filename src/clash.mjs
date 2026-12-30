// clash.mjs: which cartridges may be in together, settled by multiplication. A clash is written as a RULE with two sides. Each side
// has a seat in the sixteen-dimensional numbers (the sedenions), and the two seats of a rule multiply to nothing though neither is
// nothing. No other two seats do. So a cartridge carries the seats of its rules, and two cartridges clash when a seat of one times a seat of the other is zero.
//   rules(pairs)            → [{ a: [...], b: [...] }]   the fewest rules this finds that say exactly those clashes: everyone in a clashes with everyone in b
//   write(names, pairs)     → { ok, n, rules, seats: { name: [seat, ...] } } | { ok: false, why }     n = 16, or 32 when sixteen has too few rules
//   clash(n, mine, yours)   → the rule's number (0, 1, ...) when the two may not be in together, or -1
//   admit(card, wanted)     → { in: [...], out: [{ name, with, rule }] }   first come, first in: each is checked against every one already in
// A seat is the text 'i.j' for e_i + e_j, or '-i.j' for e_i - e_j. The multiplying is fifth-number's own kernel. Pure and total.
import * as cd from '../vendor/fifth-number/cd.mjs';
const S16 = '-1.10|4.15 -1.14|-2.13 -2.12|-3.13 -2.9|7.12 -3.15|-5.9 -4.10|-5.11 1.11|4.14 1.12|2.15 1.14|2.13 2.11|-7.14 3.10|7.14 3.15|5.9 3.9|6.12 4.9|7.10';
const S32 = '-1.26|-2.25 -1.29|-5.25 -1.30|-6.25 -10.19|-11.18 -10.20|-12.18 -10.22|-14.18 -10.29|-12.27 -11.20|-12.19 -12.22|-14.20 -17.27|22.28 -17.29|18.30 -2.11|23.30 -2.13|22.25 -2.14|17.29 -2.31|-7.26 -20.25|-23.26 -3.13|4.10 -3.26|11.18 -3.28|11.20 -3.29|11.21 -3.30|11.22 -3.31|-7.27 -4.17|-7.18 -4.18|-13.27 -4.23|14.29 -4.25|12.17 -4.26|12.18 -4.29|12.21 -4.30|-6.28 -4.31|-7.28 -5.10|-6.9 -5.14|18.25 -6.29|14.21 -7.14|-19.26 -7.25|15.17 -8.28|9.29 -9.18|-10.17 -9.23|-15.17 1.11|-6.12 1.27|3.25 1.28|4.25 1.29|5.25 10.21|13.18 10.22|14.18 13.21|-14.22 13.23|15.21 14.23|15.22 17.26|-22.29 18.28|-21.27 2.19|6.23 2.21|-11.28 3.23|-9.29 3.29|-11.21 3.31|7.27 4.17|15.26 4.18|-10.28 4.23|-8.27 4.29|5.28 4.9|23.26 5.26|-13.18 5.29|14.22 5.30|6.29 5.31|7.29 6.25|-14.17 6.27|-14.19 6.31|7.30 7.21|15.29 7.22|-14.31 7.26|-15.18 7.28|-15.20 9.19|11.17 9.27|13.31';
export const SEATS = Object.freeze({ 16: Object.freeze(S16.split(' ').map((r) => Object.freeze(r.split('|')))), 32: Object.freeze(S32.split(' ').map((r) => Object.freeze(r.split('|')))) });
const list = (x) => (Array.isArray(x) ? x : []), name = (x) => typeof x === 'string' && x.length > 0;
export function number(n, seat) {   // the seat as a number of n parts
  const m = /^(-?)(\d+)\.(\d+)$/.exec(typeof seat === 'string' ? seat : ''); if (!m || !Object.hasOwn(SEATS, String(n)) || Number(m[2]) >= Number(m[3]) || Number(m[3]) >= n) return null;
  return Array.from({ length: n }, (_, i) => (i === Number(m[2]) ? 1 : i === Number(m[3]) ? (m[1] ? -1 : 1) : 0));
}
const DONE = new Map();   // a pair of seats is multiplied once
function cancel(n, x, y) {
  const k = `${n} ${x} ${y}`; if (!DONE.has(k)) { const a = number(n, x), b = number(n, y); DONE.set(k, a !== null && b !== null && cd.mul(a, b).every((v) => v === 0)); }
  return DONE.get(k);
}
export function clash(n, mine, yours) {
  for (const x of list(mine)) for (const y of list(yours)) if (cancel(n, x, y)) return SEATS[n].findIndex((r) => r.includes(x));
  return -1;
}
export function rules(pairs) {
  const near = new Map(), join = (a, b) => { if (!near.has(a)) near.set(a, new Set()); near.get(a).add(b); }, left = new Set(), key = (a, b) => JSON.stringify([a, b].sort());
  for (const p of list(pairs)) if (Array.isArray(p) && name(p[0]) && name(p[1]) && p[0] !== p[1]) { join(p[0], p[1]); join(p[1], p[0]); left.add(key(p[0], p[1])); }
  const names = [...near.keys()].sort(), out = [];
  while (left.size) {   // from every start, grow the side that covers the most clashes still unsaid
    let best = null, most = 0;
    for (const s of names) {
      let a = [s], b = [...near.get(s)].sort(); const worth = (A, B) => A.reduce((t, x) => t + B.filter((y) => left.has(key(x, y))).length, 0); let now = worth(a, b);
      for (;;) {
        let next = null, high = now;
        for (const x of names) if (!a.includes(x)) { const B = b.filter((y) => near.get(x).has(y)), w = worth([...a, x], B); if (w > high) { high = w; next = [[...a, x], B]; } }
        if (!next) break; [a, b] = next; now = high;
      }
      if (now > most) { most = now; best = { a: a.sort(), b }; }
    }
    out.push(best); for (const x of best.a) for (const y of best.b) left.delete(key(x, y));
  }
  return out;
}
export function write(names, pairs) {
  const no = (why) => ({ ok: false, why }), all = list(names);
  if (!all.length || !all.every(name) || new Set(all).size !== all.length) return no('every cartridge needs a name of its own');
  if (!list(pairs).every((p) => Array.isArray(p) && p.length === 2 && p[0] !== p[1] && p.every((x) => all.includes(x)))) return no('a clash is between two cartridges on the shelf');
  const R = rules(pairs), n = R.length <= SEATS[16].length ? 16 : 32; if (R.length > SEATS[32].length) return no(`that is ${R.length} rules, and this shelf has room for ${SEATS[32].length}`);
  const seats = Object.fromEntries(all.map((x) => [x, []])); R.forEach((r, i) => { r.a.forEach((x) => seats[x].push(SEATS[n][i][0])); r.b.forEach((x) => seats[x].push(SEATS[n][i][1])); });
  return { ok: true, n, rules: R, seats };
}
export function admit(card, wanted) {
  const ok = card !== null && typeof card === 'object' && card.seats !== null && typeof card.seats === 'object', got = [], out = [];
  for (const w of ok ? new Set(list(wanted)) : []) {
    if (!name(w) || !Object.hasOwn(card.seats, w)) { out.push({ name: w, with: '', rule: -1 }); continue; }
    const foe = got.map((g) => [g, clash(card.n, card.seats[g], card.seats[w])]).find(([, r]) => r >= 0);
    if (foe) out.push({ name: w, with: foe[0], rule: foe[1] }); else got.push(w);
  }
  return { in: got, out };
}
export default { SEATS, number, rules, write, clash, admit };

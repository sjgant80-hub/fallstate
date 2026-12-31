// opens.mjs: the few words a job always starts with. A skill's meaning crosses to another AI as a place; a set opening is words, so it crosses as words.
//   found(answers)                 → ['What happened:', 'Money:', 'Next:']   what at least 99 of 100 practice answers begin that line with, line by line, whole words, stopping at the first line that has none
//   wants(opens, made, breaks)     → the one word piece an opening still needs here, or -1
//        opens = one list of word pieces a line, the AI's own spelling. made = the pieces written so far. breaks(piece) → does it end a line
// The AI is only leaned towards that piece: it may still write something else. Pure and total.
export const SHARE = 0.99, LINES = 6;
const list = (x) => (Array.isArray(x) ? x : []);
export function found(answers) {
  const A = list(answers).filter((a) => typeof a === 'string' && a.trim()).map((a) => a.trim().split('\n').map((l) => l.trim()).filter(Boolean)), out = [], need = A.length * SHARE;
  for (let n = 0; A.length && n < LINES; n += 1) {
    const L = A.map((a) => (a[n] ?? '').split(' ')); let best = '';
    for (let k = 1; ; k += 1) {
      const seen = new Map(); for (const w of L) if (w.length >= k && w[0]) { const s = w.slice(0, k).join(' '); seen.set(s, (seen.get(s) || 0) + 1); }
      const top = [...seen].find(([, c]) => c >= need); if (!top) break; best = top[0];
    }
    if (!best) break; out.push(best);
  }
  return out;
}
export function wants(opens, made, breaks) {
  let line = 0, here = [];
  for (const id of list(made)) { if (breaks(id)) { if (here.length) line += 1; here = []; } else here.push(id); }
  const o = list(list(opens)[line]); return here.length < o.length && here.every((id, i) => id === o[i]) ? o[here.length] : -1;
}
export default { SHARE, LINES, found, wants };

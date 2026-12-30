// loops.mjs: is this answer stuck, saying the same few words over and over? A stuck answer breaks no rule of manners, so the
// firewall's checks would call it clean. The console asks this first: a stuck answer is stopped and written again.
//   stuck(text)       → true when some run of 1 to MOST words is said TIMES times in a row
//   unstuck(text)     → the text up to the end of the first time the run was said (all of it when nothing is stuck)
export const MOST = 12, TIMES = 4;
const words = (t) => (typeof t === 'string' ? t.toLowerCase().match(/\S+/g) || [] : []);
function find(w) {   // where the first run starts, and how many words long it is
  for (const i of w.keys()) for (let n = 1; n <= MOST && i + n * TIMES <= w.length; n++) {
    let k = n; while (k < n * TIMES && w[i + k] === w[i + k - n]) k++;
    if (k === n * TIMES) return { i, n };
  }
  return null;
}
export const stuck = (text) => find(words(text)) !== null;
export function unstuck(text) {
  const f = find(words(text)); if (!f) return typeof text === 'string' ? text : '';
  return text.trimStart().split(/\s+/).slice(0, f.i + f.n).join(' ');
}

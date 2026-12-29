// copy.mjs: the sixth claim, sealed by itself (SEAL-2.json) after the first exam and before its own. The first exam was
// sat by the 16-bit model; the page runs a 4-bit copy, which turned out to be a different enough brain that the first
// skill files only half fitted it. These are made from that copy, and it sits the exam.
//   verdict(run)  → { id, name, bar, pass, result }      pass is null while there is no whole run
// Pure and total.
import { BARS, whole, points } from './claims.mjs';

const CLAIM = { id: 'S6', name: 'It works on the copy this page runs', bar: 'every skill gains at least 40 points and beats the best of ten random vectors by at least 30, on 100 held-out questions (0.5B, 4-bit), with no weight changed' };

export function verdict(run) {
  if (!whole(run)) return { ...CLAIM, pass: null, result: 'the run has not been made' };
  const rows = points(run), ok = (r) => r.on - r.base >= BARS.lift && r.on - r.random >= BARS.overRandom, same = typeof run.weights_before === 'string' && run.weights_before === run.weights_after;
  return { ...CLAIM, pass: rows.every(ok) && same, result: `${rows.filter(ok).length} of ${rows.length}: ${rows.map((r) => `${r.skill} ${r.base} to ${r.on} (random ${r.random})`).join(', ')}; weights ${same ? 'the same' : 'changed'}` };
}
export default { verdict };

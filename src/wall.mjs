// wall.mjs: a firewall for an AI's habits. Each habit has a sensor (the direction its state leans when the habit is coming) and a
// lever (the push that lowers that one sensor and moves no other). A lever does nothing until its sensor passes the ceiling,
// which is where the sensor sits in clean speech.
//   square(sensors)               → levers, one for each sensor: sensor i · lever j is 1 when i = j and 0 when not. null when two sensors are the same one
//   wall([{ sensor, ceiling }])   → { ok, slots: [{ push, sense, level, hold }] } | { ok: false, why }   what the model's graph is given
//   pass(state, slots)            → the state after the graph's own sum: state + push · max(0, level − hold · (state · sense))
//   lean(state, sensor)           → how far the state leans that way
// The shape is the one the graph already has for a cartridge, so walls and cartridges go in together. Pure and total.
export const MOST = 8;   // habits in one wall
const list = (x) => Array.isArray(x) || x instanceof Float32Array || x instanceof Float64Array, real = (x) => typeof x === 'number' && Number.isFinite(x);
const vector = (x, d) => list(x) && x.length === d && Array.prototype.every.call(x, real), dot = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0);
export function square(sensors) {   // the levers are inverse(S·Sᵀ)·S, by elimination with the largest pivot
  if (!Array.isArray(sensors) || sensors.length < 1 || sensors.length > MOST || !list(sensors[0]) || sensors[0].length < 1 || !sensors.every((s) => vector(s, sensors[0].length))) return null;
  const n = sensors.length, A = sensors.map((a) => sensors.map((b) => dot(a, b))), W = sensors.map((s) => Float64Array.from(s)), most = Math.max(...A.map((r, i) => r[i]));
  for (let c = 0; c < n; c++) {
    const left = A.slice(c).map((r) => Math.abs(r[c])), p = c + left.indexOf(Math.max(...left));
    if (!(Math.abs(A[p][c]) > 1e-9 * most)) return null;
    [A[c], A[p]] = [A[p], A[c]]; [W[c], W[p]] = [W[p], W[c]];
    const k = A[c][c]; A[c] = A[c].map((x) => x / k); W[c] = W[c].map((x) => x / k);
    for (let r = 0; r < n; r++) if (r !== c) { const m = A[r][c]; A[r] = A[r].map((x, i) => x - m * A[c][i]); W[r] = W[r].map((x, i) => x - m * W[c][i]); }
  }
  return W;
}
export function wall(habits) {
  const no = (why) => ({ ok: false, why });
  if (!Array.isArray(habits) || habits.length < 1) return no('there is no habit to stop');
  if (habits.length > MOST) return no(`a wall holds ${MOST} habits at most`);
  if (!habits.every((h) => h !== null && typeof h === 'object' && real(h.ceiling))) return no('a habit has no ceiling');
  const levers = square(habits.map((h) => h.sensor)); if (!levers) return no('two habits are the same one, or a sensor does not read');
  return { ok: true, slots: habits.map((h, i) => ({ push: levers[i].map((x) => -x), sense: Float64Array.from(h.sensor, (x) => -x), level: -h.ceiling, hold: 1 })) };
}
export const lean = (state, sensor) => (list(state) && list(sensor) && state.length === sensor.length ? dot(state, sensor) : NaN);
export function pass(state, slots) {
  if (!list(state) || !Array.isArray(slots)) return null;
  const out = Float64Array.from(state);
  for (const s of slots) { const gap = Math.max(0, s.level - s.hold * dot(state, s.sense)); s.push.forEach((w, i) => { out[i] += gap * w; }); }
  return out;
}
export default { MOST, square, wall, lean, pass };

// rack.mjs: everything that is in at once, laid out as the one set of numbers the model is given: the firewall's levers and
// every cartridge, each at its own layer, each cartridge as strong as the driver says.
//   rack({ walls, carts }, d, layers) → { ok, slots, steer, sense, level, hold } | { ok: false, why }
//       walls = [{ layer, slots }]                          slots from src/wall.mjs wall()
//       carts = [{ name, layer, rule, vector, strength }]   strength from src/pulse.mjs: 1 full, 0.5 half, 0 not in at all
//       steer, sense [layers × slots × d]: where a push goes, and what it is measured by. level, hold [layers × slots]
//   add(state, rack, layer, d)            → the state after that layer's own sum, as the graph works it out:
//       state + Σ steer · max(0, level − hold · (state · sense)), every slot reading the state as it came in
// A cartridge is measured by the way it pushes; a wall is not, and that is what lets it lower one habit and move no other. Pure and total.
const list = (x) => Array.isArray(x) || x instanceof Float32Array || x instanceof Float64Array, dict = (x) => (x !== null && typeof x === 'object' ? x : {}), real = (x) => typeof x === 'number' && Number.isFinite(x);
const no = (why) => ({ ok: false, why }), count = (x) => Number.isInteger(x) && x > 0, vector = (x, d) => list(x) && x.length === d && Array.prototype.every.call(x, real);
export function rack(what, d, layers) {
  if (!count(d) || !count(layers)) return no('there is no model to load');
  const W = dict(what).walls ?? [], C = dict(what).carts ?? [], at = Array.from({ length: layers }, () => []);
  if (!Array.isArray(W) || !Array.isArray(C)) return no('that is not a shelf');
  for (const w of W.map(dict)) {
    if (!at[w.layer] || !Array.isArray(w.slots) || !w.slots.map(dict).every((s) => vector(s.push, d) && vector(s.sense, d) && real(s.level) && real(s.hold))) return no('the wall was made for a different model');
    at[w.layer].push(...w.slots);
  }
  for (const c of C.map(dict)) {
    const who = typeof c.name === 'string' && c.name ? c.name : 'this cartridge'; if (!at[c.layer] || !vector(c.vector, d) || (c.rule !== 'push' && c.rule !== 'hold')) return no(`${who} was made for a different model`);
    const size = Math.sqrt(c.vector.reduce((t, x) => t + x * x, 0)); if (!(size > 0)) return no(`${who} has no direction in it`);
    if (!real(c.strength) || c.strength < 0 || c.strength > 1) return no(`${who} has no strength from the driver`);
    if (c.strength > 0) { const way = Float64Array.from(c.vector, (x) => x / size); at[c.layer].push({ push: way, sense: way, level: size * c.strength, hold: c.rule === 'hold' ? c.strength : 0 }); }
  }
  const slots = Math.max(1, ...at.map((s) => s.length)), out = { ok: true, slots, steer: new Float32Array(layers * slots * d), sense: new Float32Array(layers * slots * d), level: new Float32Array(layers * slots), hold: new Float32Array(layers * slots) };
  at.forEach((all, l) => all.forEach((s, k) => { const i = l * slots + k; out.steer.set(s.push, i * d); out.sense.set(s.sense, i * d); out.level[i] = s.level; out.hold[i] = s.hold; }));
  return out;
}
export function add(state, r, layer, d) {
  const out = Float64Array.from(state);
  Array.from({ length: r.slots }, (_, k) => layer * r.slots + k).forEach((i) => {
    const way = r.steer.subarray(i * d, i * d + d), read = r.sense.subarray(i * d, i * d + d), gap = Math.max(0, r.level[i] - r.hold[i] * read.reduce((t, x, j) => t + x * state[j], 0));
    way.forEach((x, j) => { out[j] += x * gap; });
  });
  return out;
}
export default { rack, add };

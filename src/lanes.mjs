// lanes.mjs: several answers written at once by one AI, each with its own cartridge. Every answer has a lane. What the questions share is
// read once; then each lane goes its own way, and nothing in one lane can reach another.
//   lay(asks)                       → { ok, shared, read, places, ids, seen, at } | { ok: false, why }     asks = [[token, ...], ...], one to a lane
//       every question is read in BLOCKs. shared = how many tokens, in whole BLOCKs, all of them start with: read once. read = the longest question in
//       whole BLOCKs. ids[i] = lane i's rest, up to `read`, padded after its end; at[i] = the place number of each of them, 0 for padding. places = the
//       same in whole ROOMs: where every lane starts to write. seen[i] = 1 for a real place and 0 for padding, over `places`
//   lanes(racks, layers, d)         → { ok, lanes, slots, steer, sense, level, hold } | { ok: false, why }     racks = one from src/rack.mjs or
//       src/skill.mjs for each lane, or null for a lane with nothing in. steer, sense [layers × lanes × slots × d], level, hold [layers × lanes × 1 × slots]
//   stay(live, floor)               → which rows go on, by number: every live one, and finished ones as spares while there are fewer than `floor`
//   join(seen, fresh)               → { wide, seen } | null     lanes already writing, and newcomers, as one: everything stays where it is and the
//       padding goes after it. null while the lanes writing are between two STEPs: a few words later they are not
//   relay(n, run, waves)            → the tries made, in order, up to the first good one. run(k, before, beaten) makes try k and gives { ok, ... }, or null to
//       stop altogether. waves = how many tries go together each time: [1, 3, 4] tries once, then three at once in the empty lanes, then four. None: one
//       after another. `before` is the last try of the wave before, null at first. beaten() turns true when an earlier try of the same wave was good
// Why the places and the BLOCKs are fixed: a graphics chip rounds, so where a reading is cut, and the order it adds in, can turn a word that was a near
// tie. Here a question sits at place 0 and is cut in the same spots whoever is beside it, its answer starts at the end of the ROOM, and no fewer than FLOOR rows run
// once that many have. So a lane is added up in one order, whatever its neighbours do.
// Pure and total, but for relay, which waits for what it is given to run.
export const MOST = 8;   // lanes at once: a full shelf
export const BLOCK = 32;
export const ROOM = 256;
export const STEP = 4;    // the chip adds in fours
export const FLOOR = 4;   // and changes its way of working under four rows
const no = (why) => ({ ok: false, why }), dict = (x) => (x !== null && typeof x === 'object' ? x : {}), count = (x) => Number.isInteger(x) && x > 0, f32 = (x, n) => x instanceof Float32Array && x.length === n;
export function lay(asks) {
  if (!Array.isArray(asks) || !asks.length) return no('there is nothing to write');
  if (asks.length > MOST) return no(`${MOST} at once is the most`);
  if (!asks.every((a) => Array.isArray(a) && a.length && a.every((t) => Number.isInteger(t) && t >= 0))) return no('a question is empty');
  const first = asks[0], longest = Math.max(...asks.map((a) => a.length)), split = first.findIndex((t, i) => asks.some((a) => a[i] !== t)), same = split < 0 ? first.length : split;
  const shared = Math.floor(same / BLOCK) * BLOCK, read = Math.ceil(longest / BLOCK) * BLOCK, places = Math.ceil(longest / ROOM) * ROOM, over = (n, f) => asks.map((a) => Array.from({ length: n }, (_, k) => (k < a.length ? f(a, k) : 0)));
  return { ok: true, shared, read, places, ids: over(read, (a, k) => a[k]).map((r) => r.slice(shared)), seen: over(places, () => 1), at: over(read, (_, k) => k).map((r) => r.slice(shared)) };
}
export function lanes(racks, layers, d) {
  if (!count(layers) || !count(d)) return no('there is no model to load');
  if (!Array.isArray(racks) || !racks.length) return no('there is nothing to write');
  if (racks.length > MOST) return no(`${MOST} at once is the most`);
  const R = racks.map((r) => (r === null ? null : dict(r))), n = R.length, whole = (r) => count(r.slots) && f32(r.steer, layers * r.slots * d) && f32(r.sense ?? r.steer, layers * r.slots * d) && f32(r.level, layers * r.slots) && f32(r.hold, layers * r.slots);
  if (!R.every((r) => r === null || whole(r))) return no('a cartridge was made for a different model');
  const slots = Math.max(1, ...R.map((r) => (r ? r.slots : 1))), out = { ok: true, lanes: n, slots, steer: new Float32Array(layers * n * slots * d), sense: new Float32Array(layers * n * slots * d), level: new Float32Array(layers * n * slots), hold: new Float32Array(layers * n * slots) };
  R.forEach((r, i) => { if (r) for (const l of Array(layers).keys()) {
    const from = l * r.slots, to = (l * n + i) * slots, cut = (a, w) => a.subarray(from * w, (from + r.slots) * w);
    out.steer.set(cut(r.steer, d), to * d); out.sense.set(cut(r.sense ?? r.steer, d), to * d); out.level.set(cut(r.level, 1), to); out.hold.set(cut(r.hold, 1), to);
  } });
  return out;
}
export function stay(live, floor = 0) {
  if (!Array.isArray(live)) return [];
  let spare = floor - live.filter(Boolean).length;
  return live.flatMap((on, i) => (on || spare-- > 0 ? [i] : []));
}
export function join(seen, fresh) {
  const grid = (g) => Array.isArray(g) && g.length > 0 && g.every((r) => Array.isArray(r) && r.length === g[0].length && r.length % STEP === 0);
  if (!grid(seen) || !grid(fresh)) return null;
  const wide = Math.max(seen[0].length, fresh[0].length);
  return { wide, seen: [...seen, ...fresh].map((r) => [...r, ...Array(wide - r.length).fill(0)]) };
}
export async function relay(n, run, waves = []) {
  const made = [];
  for (const size of [...waves, ...Array(n).fill(1)]) {
    const at = made.length, before = at ? made[at - 1] : null, wave = Array.from({ length: Math.min(size, n - at) }, (_, i) => at + i); let best = n;
    if (!wave.length) break;
    const got = await Promise.all(wave.map(async (k) => { const r = await run(k, before, () => k > best); if (r && r.ok) best = Math.min(best, k); return r; })), end = got.findIndex((r) => !r || r.ok);
    if (end < 0) { made.push(...got); continue; }
    return [...made, ...got.slice(0, end + 1).filter(Boolean)];
  }
  return made;
}
export default { MOST, BLOCK, ROOM, STEP, FLOOR, lay, lanes, stay, join, relay };

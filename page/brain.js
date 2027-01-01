// brain.js: the model, running in this tab. It reads the public weights file exactly as published (checked by its
// SHA-256), through this repository's small graph file, which adds one thing: the skills. They act only while it
// writes, never while it reads your question. Greedy, so the same question
// with the same skills gives the same answer. Everything stays on this machine.
//   const brain = await openBrain({ say, bpe, spec })   say(text, share) while it loads; spec = BRAIN, or BIG for the law desk
//   await brain.state(before, words)           the average state [layers × d] while it reads `words` after `before`
//   await brain.look(question)                the state [layers × d] at the last place of the question, just before it would answer
//   await brain.ask(question, steer, { ...the same })      the same in a lane: up to eight at once, each with its own cartridge (BIG with LANES)
//   brain.close()                              give the graphics card its memory back
//   await brain.answer(question, steer, { onText, limit, stop, only, again, begun, order })   steer = what src/rack.mjs rack() or src/skill.mjs stack() makes, null for none
//       only = the words it can write (src/jobs.mjs fence); every other word is shut out. for an AI that reads a number in chunks (spec.chunks) the numbers of the question are added whole. again = the repeat penalty, AGAIN when not said. begun = the start of its answer, to carry on from
export const BRAIN = {
  name: 'Qwen2.5-0.5B-Instruct', layers: 24, d: 896, heads: 2, head: 64,
  from: 'https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct/resolve/22942cb7d7ba4cc81bb4673549ca4d4614469b5e',
  weights: 'onnx/model_q4f16.onnx', bytes: 483003582, sha256: 'b11c1dd99efd57e6c6e5bc4443a019931a5fbd5dd500d48644d8225f5ce0b2cb',
  graph: 'vendor/model/steer.onnx',
  runtime: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/',
};
export const LANES = { lanes: true, graph: 'vendor/model/lanes-1.5B.onnx' };   // with BIG: eight answers at once
export const BIG = {
  name: 'Qwen2.5-1.5B-Instruct', layers: 28, d: 1536, heads: 2, head: 128,
  from: 'https://huggingface.co/onnx-community/Qwen2.5-1.5B-Instruct/resolve/d54957e3af1be04546436e874a60fe386041b244',
  weights: 'onnx/model_q4f16.onnx', bytes: 1221878940, sha256: '19dec9f63488016185ba997d5e4492b5ac5b4f7ef1abb45243a91de958838dcd',
  graph: 'vendor/model/steer-1.5B.onnx', runtime: BRAIN.runtime,
};
export const OTHER = {   // another maker's AI. Built with Llama
  name: 'Llama-3.2-1B-Instruct', layers: 16, d: 2048, heads: 8, head: 64, chunks: true, talk: 'llama', half: true, again: 1,
  from: 'https://huggingface.co/onnx-community/Llama-3.2-1B-Instruct-ONNX/resolve/82ac69368916173bad498ad390290faab92d4fb0',
  weights: 'onnx/model_q4f16.onnx_data', bytes: 0, sha256: '3f11fd184cd0b34f359cc2696c898026dfc0e169e56c3a2505ae964948a873f1',
  graph: 'vendor/model/steer-llama-1B.onnx', runtime: BRAIN.runtime,
};
// the AI's own published setting (generation_config.json): a word already in the question or the answer counts for a little
// less. The exam machine's library applies it unasked, so the page must too, or it is not the AI that sat the exam.
const AGAIN = 1.1;
const SHELF = 'fallstate-model-1';

async function get(url, say, label, bytes) {
  const box = await caches.open(SHELF).catch(() => null), kept = box && await box.match(url);
  if (kept) { say(`${label}: already on this machine`, 1); return new Uint8Array(await kept.arrayBuffer()); }
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${label} would not download (${r.status})`);
  const total = bytes || Number(r.headers.get('content-length')) || 0, reader = r.body.getReader();
  let out = new Uint8Array(total || 1 << 20), n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (n + value.length > out.length) { const more = new Uint8Array(Math.max(out.length * 2, n + value.length)); more.set(out); out = more; }
    out.set(value, n); n += value.length;
    say(`${label}: ${Math.round(n / 1e6)}${total ? ` of ${Math.round(total / 1e6)}` : ''} MB`, total ? n / total : 0);
  }
  out = out.subarray(0, n);
  if (box) await box.put(url, new Response(out)).catch(() => {});   // no room to keep it: it still runs, and downloads again next time
  return out;
}
const hex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');

export async function openBrain({ say = () => {}, bpe, spec = BRAIN, lanes = null }) {   // lanes = src/lanes.mjs, for a graph that has them
  if (!navigator.gpu) throw new Error('This browser has no WebGPU. Chrome or another up to date browser on a computer has it.');
  const gpu = await navigator.gpu.requestAdapter();
  if (!gpu || !gpu.features.has('shader-f16')) throw new Error('This graphics card cannot run the model: it has no 16-bit maths.');
  const words = bpe.open(JSON.parse(new TextDecoder().decode(await get(`${spec.from}/tokenizer.json`, say, 'Its words', 0))));
  if (!words.ok) throw new Error(words.why);
  const plan = await fetch(spec.graph);
  if (!plan.ok) throw new Error(`The graph file is missing (${plan.status}).`);
  const graph = new Uint8Array(await plan.arrayBuffer());
  const data = await get(`${spec.from}/${spec.weights}`, say, 'The model', spec.bytes);
  say('Checking the weights are the published ones', 1);
  const sha = hex(await crypto.subtle.digest('SHA-256', data));
  if (sha !== spec.sha256) { await (await caches.open(SHELF)).delete(`${spec.from}/${spec.weights}`); throw new Error('The weights are not the published ones, so nothing was loaded. Try again.'); }
  say('Starting it on your graphics card', 1);
  const ort = await import(`${spec.runtime}ort.webgpu.bundle.min.mjs`);
  ort.env.wasm.wasmPaths = spec.runtime; ort.env.logLevel = 'error';
  const kept = Object.fromEntries(Array.from({ length: spec.layers }, (_, i) => [[`present.${i}.key`, 'gpu-buffer'], [`present.${i}.value`, 'gpu-buffer']]).flat());
  const session = await ort.InferenceSession.create(graph, { executionProviders: ['webgpu'], externalData: [{ path: spec.weights.split('/').pop(), data }], preferredOutputLocation: kept, logSeverityLevel: 3 });
  const llama = spec.talk === 'llama', own = spec.again || AGAIN, ends = new Set((llama ? ['<|eot_id|>', '<|end_of_text|>'] : ['<|im_end|>', '<|endoftext|>']).map((t) => words.id(t)));
  // the graph works out `state` only when it is fetched, so writing an answer never pays for it
  const wrote = ['logits', ...Object.keys(kept)];
  let line = Promise.resolve(); const turn = (go) => { const r = line.then(async () => { const t = performance.now(); try { return await go(); } finally { tally.busy += performance.now() - t; } }); line = r.catch(() => {}); return r; };   // the model does one thing at a time, whoever asks
  const none = (rows = 1) => Object.fromEntries(Object.keys(kept).map((k) => [k.replace('present', 'past_key_values'), (spec.half ? new ort.Tensor('float16', new Uint16Array(0), [rows, spec.heads, 0, spec.head]) : new ort.Tensor('float32', new Float32Array(0), [rows, spec.heads, 0, spec.head]))]));
  const next = (out) => Object.fromEntries(Object.keys(kept).map((k) => [k.replace('present', 'past_key_values'), out[k]]));
  const drop = (past) => { for (const t of Object.values(past)) if (t.dims[2] > 0) t.dispose(); };
  const ints = (a) => new ort.Tensor('int64', BigInt64Array.from(a, BigInt), [1, a.length]);

  const places = session.inputNames.includes('position_ids'), feed = (ids, seen, past, skill) => ({ input_ids: ints(ids), attention_mask: ints(Array(seen + ids.length).fill(1)), ...(places ? { position_ids: ints(ids.map((_, i) => seen + i)) } : {}), ...skill, ...past });
  const L = spec.layers, real = (a, shape) => new ort.Tensor('float32', a, shape);
  const senses = session.inputNames.includes('sense');   // the larger graph is told what each push is measured by. A cartridge is measured by the way it pushes
  // a graph with lanes is given the same numbers with one more side to them
  const wide = lanes && session.inputNames.includes('sense') && spec.lanes, inLanes = (racks) => { const s = lanes.lanes(racks, L, spec.d); if (!s.ok) throw new Error(s.why); return { steer: real(s.steer, [L, s.lanes, s.slots, spec.d]), sense: real(s.sense, [L, s.lanes, s.slots, spec.d]), level: real(s.level, [L, s.lanes, 1, s.slots]), hold: real(s.hold, [L, s.lanes, 1, s.slots]) }; };
  const given = (s) => (wide ? inLanes([s]) : { steer: real(s.steer, [L, s.slots, spec.d]), level: real(s.level, [L, s.slots]), hold: real(s.hold, [L, s.slots]), ...(senses ? { sense: real(s.sense || s.steer, [L, s.slots, spec.d]) } : {}) });
  const still = () => given({ slots: 1, steer: new Float32Array(L * spec.d), level: new Float32Array(L), hold: new Float32Array(L) });

  // order = { system, shown: [[question, answer], ...] }: standing orders somebody else gave the AI, for trying the firewall. null for none
  const told = (question, order) => bpe.talk([['system', (order && order.system) || 'You are a helpful assistant.'], ...((order && order.shown) || []).flatMap(([q, a]) => [['user', q], ['assistant', a]]), ['user', question]], spec.talk);
  // the next word: the likeliest, once the words already heard count for less and the listed ones for more
  function choose(all, at, row, { heard, again, lean, made, spelt, open, frame }) {
    for (const i of heard) all[at + i] = all[at + i] > 0 ? all[at + i] / again : all[at + i] * again;
    if (lean) for (const [i, more] of lean(made, spelt)) all[at + i] += more;   // the listed words, begun or still to be said
    let best = open ? open[0] : 0;
    if (open) { for (const i of open) if (all[at + i] > all[at + best]) best = i; } else for (let i = 1; i < row; i++) if (all[at + i] > all[at + best]) best = i;
    return frame ? within(all, at, row, best, made, frame) : best;
  }
  // its own best word that fits a frame: { next(text) → { want, end }, fits(text, piece), by }. Set words that are due are leaned towards by `by`, and it may stop only where the frame ends
  const begins = new Map(), LOOK = 400;
  function within(all, at, row, best, made, { next: due, fits, by, notes = '' }) {
    const text = words.decode(made), { want, end } = due(text); let first = -1; if (want) { if (!begins.has(want)) begins.set(want, words.encode(want)[0]); first = begins.get(want); all[at + first] += by; if (all[at + first] > all[at + best]) best = first; }
    const own = [...new Set(notes ? words.encode(` ${notes.replace(/\s+/g, ' ')}`) : [])].filter((i) => !ends.has(i)).map((i) => [i, all[at + i]]).sort((a, b) => b[1] - a[1]), ok = (i) => fits(text, words.decode([...made, i]).slice(text.length));
    for (let n = 0; n < LOOK; n += 1) { if (ends.has(best) ? end : ok(best)) return best; all[at + best] = -Infinity; best = 0; for (let i = 1; i < row; i++) if (all[at + i] > all[at + best]) best = i; }
    const word = own.find(([i]) => ok(i)); return word ? word[0] : first >= 0 ? first : [...ends][0];   // nothing of its own fits: the word of the notes it likes best
  }
  async function answer(question, steer, { onText = () => {}, limit = 160, stop = () => false, use = [], lean = null, only = null, again = own, begun = '', order = null, frame = null } = {}) {
    const asked = words.encode(told(question, order) + begun), made = [], spelt = use.map((w) => words.encode(` ${w}`)), t0 = performance.now(), skill = steer ? given(steer) : still(), heard = new Set(asked), open = only && [...new Set([...(spec.chunks ? [...only, ...(question.match(/\d+/g) || [])] : only).flatMap((w) => [...words.encode(w), ...words.encode(` ${w}`)]), ...ends])];
    let ids = asked.slice(-1), past = none(), seen = 0;
    try {
      // it reads the question as it always would; the skills join in at the last place, where its first word comes from
      past = next(await turn(() => session.run(feed(asked.slice(0, -1), 0, past, still()), wrote))); seen = asked.length - 1;
      while (made.length < limit && !stop()) {
        const out = await turn(() => session.run(feed(ids, seen, past, skill), wrote)), row = out.logits.dims[2], all = out.logits.data, at = all.length - row;
        drop(past); past = next(out); seen += ids.length;
        const best = choose(all, at, row, { heard, again, lean, made, spelt, open, frame });
        if (ends.has(best)) break;
        made.push(best); heard.add(best); ids = [best];
        onText(words.decode(made));
      }
    } finally { drop(past); }
    return { text: words.decode(made), tokens: made.length, ms: Math.round(performance.now() - t0) };
  }
  // what lanes remember, laid out again on the graphics card: parts = [{ past, rows }], those rows of each in turn, with empty places after them up to `places`.
  // [0, 0, 0] makes three lanes from one, [0, 2] lets lane 1 go, two parts put a newcomer beside lanes that are already writing
  function pick(parts, places) {
    const gpu = ort.env.webgpu.device, move = gpu.createCommandEncoder(), out = {}, all = parts.reduce((n, p) => n + p.rows.length, 0);
    for (const k of Object.keys(parts[0].past)) {
      const line = places * spec.head * 4, b = gpu.createBuffer({ size: all * spec.heads * line, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST }); let to = 0;
      for (const { past, rows } of parts) { const t = past[k], has = t.dims[2] * spec.head * 4; for (const r of rows) for (let h = 0; h < spec.heads; h++, to++) move.copyBufferToBuffer(t.gpuBuffer, (r * spec.heads + h) * has, b, to * line, has); }
      out[k] = ort.Tensor.fromGpuBuffer(b, { dataType: 'float32', dims: [all, spec.heads, places, spec.head], dispose: () => b.destroy() });
    }
    gpu.queue.submit([move.finish()]); return out;
  }
  // ---- the lanes: up to eight answers being written at once, each with its own cartridge. ask() is answer() with a lane: call it as often as you like
  // and wait for each one. What new questions share is read once. When a lane is free the next one waiting takes it, and the others keep writing
  const mem = Object.keys(kept), grid = (rows) => new ort.Tensor('int64', BigInt64Array.from(rows.flat(), BigInt), [rows.length, rows[0].length]), queue = [], tally = { steps: 0, words: 0, most: 0, busy: 0 }; let running = false;
  function ask(question, steer, o = {}) {
    if (!wide) return answer(question, steer, o);
    const asked = words.encode(told(question, o.order) + (o.begun || '')), j = { limit: 160, again: own, onText: () => {}, stop: () => false, ...o, steer, asked, made: [], heard: new Set(asked), spelt: (o.use || []).map((w) => words.encode(` ${w}`)), open: o.only && [...new Set([...o.only.flatMap((w) => [...words.encode(w), ...words.encode(` ${w}`)]), ...ends])], t0: performance.now() };
    return new Promise((yes, no) => { queue.push({ ...j, yes, no }); if (!running) { running = true; setTimeout(pump, 0); } });   // those asked in the same breath start together
  }
  async function pump() {
    let on = [], seen = [], past = null, skill = null, floor = 0;   // on = the job in each row, null for a spare one that only keeps the count up
    const load = () => { skill = inLanes(on.map((j) => (j && j.steer) || null)); };
    try {
      while (on.some(Boolean) || queue.length) {
        const busy = on.filter(Boolean).length;
        if (queue.length && busy < lanes.MOST && (!busy || seen[0].length % lanes.STEP === 0)) {
          const fresh = queue.splice(0, lanes.MOST - busy), p = lanes.lay(fresh.map((j) => j.asked.slice(0, -1))); if (!p.ok) { for (const j of fresh) j.no(new Error(p.why)); continue; }
          const held = busy ? lanes.stay(on.map(Boolean), floor - fresh.length) : []; if (!busy && past) { drop(past); past = null; }
          on = [...held.map((i) => on[i]), ...fresh];
          let more = null; const n = lanes.BLOCK, read = async (feeds, rows) => { const was = more || none(rows); more = next(await turn(() => session.run({ ...feeds, ...was }, mem))); drop(was); };
          for (let k = 0; k < p.shared; k += n) await read({ input_ids: ints(fresh[0].asked.slice(k, k + n)), attention_mask: ints(Array(k + n).fill(1)), position_ids: ints(Array.from({ length: n }, (_, x) => k + x)), ...still() }, 1);
          if (more && fresh.length > 1) { const one = more; more = pick([{ past: one, rows: fresh.map(() => 0) }], p.shared); drop(one); }
          for (let k = 0; k < p.read - p.shared; k += n) await read({ input_ids: grid(p.ids.map((r) => r.slice(k, k + n))), attention_mask: grid(p.seen.map((r) => r.slice(0, p.shared + k + n))), position_ids: grid(p.at.map((r) => r.slice(k, k + n))), ...inLanes(fresh.map(() => null)) }, fresh.length);
          const w = held.length ? lanes.join(held.map((i) => seen[i]), p.seen) : { wide: p.places, seen: p.seen }, was = past, born = more;
          past = pick([...(held.length ? [{ past: was, rows: held }] : []), { past: born, rows: fresh.map((_, i) => i) }], w.wide); if (was) drop(was); drop(born); seen = w.seen;
          if (on.length >= lanes.FLOOR) floor = lanes.FLOOR; load(); tally.most = Math.max(tally.most, on.filter(Boolean).length);
        }
        seen = seen.map((r) => [...r, 1]);
        const out = await turn(() => session.run({ input_ids: grid(on.map((j) => [!j ? 0 : j.made.length ? j.made[j.made.length - 1] : j.asked[j.asked.length - 1]])), attention_mask: grid(seen), position_ids: grid(on.map((j) => [j ? j.asked.length - 1 + j.made.length : 0])), ...skill, ...past }, wrote)), row = out.logits.dims[2], every = out.logits.data;
        drop(past); past = next(out); tally.steps += 1;
        const going = on.map((j, i) => {
          if (!j || j.stop()) return false; const best = choose(every, i * row, row, j); if (ends.has(best)) return false;
          j.made.push(best); j.heard.add(best); tally.words += 1; j.onText(words.decode(j.made)); return j.made.length < j.limit;
        });
        const done = on.filter((j, i) => j && !going[i]);
        if (done.length) {
          on = on.map((j, i) => (going[i] ? j : null)); const rows = lanes.stay(going, floor);
          if (rows.length < on.length) { const was = past; past = null; on = rows.map((i) => on[i]); seen = rows.map((i) => seen[i]); if (rows.length) past = pick([{ past: was, rows }], seen[0].length); drop(was); }
          if (on.length) load();
          for (const j of done) j.yes({ text: words.decode(j.made), tokens: j.made.length, ms: Math.round(performance.now() - j.t0) });
          await new Promise((r) => setTimeout(r, 0));   // whoever was waiting reads its answer now, and may ask again
        }
      }
    } catch (e) { for (const j of [...on.filter(Boolean), ...queue.splice(0)]) j.no(e); } finally { if (past) drop(past); running = false; }
  }
  async function state(question, reply) {
    const a = words.encode(told(question)), b = words.encode(reply);
    if (b.length === 0) throw new Error('There are no words there to read.');
    const first = await turn(() => session.run(feed(a, 0, none(), still()), wrote)), past = next(first);
    try { return Float32Array.from((await turn(() => session.run(feed(b, a.length, past, still()), ['state']))).state.data); } finally { drop(past); }
  }
  // what the maker reads of one worked example: the state over the question and over the reply, averaged [layers x d each]
  async function reading(question, reply) {
    const a = words.encode(told(question)), b = words.encode(reply); if (!b.length) throw new Error('There are no words there to read.');
    const first = await turn(() => session.run(feed(a, 0, none(), still()), [...wrote, 'state'])), past = next(first), asked = Float32Array.from(first.state.data);
    try { return { asked, said: Float32Array.from((await turn(() => session.run(feed(b, a.length, past, still()), ['state']))).state.data) }; } finally { drop(past); }
  }
  async function look(question) {
    const a = words.encode(told(question)), past = next(await turn(() => session.run(feed(a.slice(0, -1), 0, none(), still()), wrote)));
    try { return Float32Array.from((await turn(() => session.run(feed(a.slice(-1), a.length - 1, past, still()), ['state']))).state.data); } finally { drop(past); }
  }
  // a nudge towards words of a text, each until it has been written once: what tools/law6.py calls Lean. some = [[words, how hard], ...]
  function nudge(some) {
    const add = new Map(); for (const [text, by] of some) if (text && by) for (const i of new Set([...words.encode(text), ...words.encode(` ${text}`)])) add.set(i, (add.get(i) || 0) + by);
    return (made) => { const done = new Set(made); return [...add].filter(([i]) => !done.has(i)); };
  }
  return { answer, ask, tally, state, look, reading, nudge, spell: (t) => words.encode(t), read: (ids) => words.decode(ids), sha, spec, close: () => session.release(), device: (gpu.info && (gpu.info.description || gpu.info.architecture || gpu.info.vendor)) || 'your graphics card' };
}

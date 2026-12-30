// brain.js: the model, running in this tab. It reads the public weights file exactly as published (checked by its
// SHA-256), through this repository's small graph file, which adds one thing: the skills. They act only while it
// writes, never while it reads your question. Greedy, so the same question
// with the same skills gives the same answer. Everything stays on this machine.
//   const brain = await openBrain({ say })      say(text, share) while it loads
//   await brain.state(before, words)           the average state [layers × d] while it reads `words` after `before`
//   await brain.answer(question, steer, { onText, limit, stop })   steer = what src/skill.mjs stack() makes, null for none
export const BRAIN = {
  name: 'Qwen2.5-0.5B-Instruct', layers: 24, d: 896, heads: 2, head: 64,
  from: 'https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct/resolve/22942cb7d7ba4cc81bb4673549ca4d4614469b5e',
  weights: 'onnx/model_q4f16.onnx', bytes: 483003582, sha256: 'b11c1dd99efd57e6c6e5bc4443a019931a5fbd5dd500d48644d8225f5ce0b2cb',
  graph: 'vendor/model/steer.onnx',
  runtime: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/',
};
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

export async function openBrain({ say = () => {}, bpe }) {
  if (!navigator.gpu) throw new Error('This browser has no WebGPU. Chrome or another up to date browser on a computer has it.');
  const gpu = await navigator.gpu.requestAdapter();
  if (!gpu || !gpu.features.has('shader-f16')) throw new Error('This graphics card cannot run the model: it has no 16-bit maths.');
  const words = bpe.open(JSON.parse(new TextDecoder().decode(await get(`${BRAIN.from}/tokenizer.json`, say, 'Its words', 0))));
  if (!words.ok) throw new Error(words.why);
  const plan = await fetch(BRAIN.graph);
  if (!plan.ok) throw new Error(`The graph file is missing (${plan.status}).`);
  const graph = new Uint8Array(await plan.arrayBuffer());
  const data = await get(`${BRAIN.from}/${BRAIN.weights}`, say, 'The model', BRAIN.bytes);
  say('Checking the weights are the published ones', 1);
  const sha = hex(await crypto.subtle.digest('SHA-256', data));
  if (sha !== BRAIN.sha256) { await caches.delete(SHELF); throw new Error('The weights are not the published ones, so nothing was loaded. Try again.'); }
  say('Starting it on your graphics card', 1);
  const ort = await import(`${BRAIN.runtime}ort.webgpu.bundle.min.mjs`);
  ort.env.wasm.wasmPaths = BRAIN.runtime; ort.env.logLevel = 'error';
  const kept = Object.fromEntries(Array.from({ length: BRAIN.layers }, (_, i) => [[`present.${i}.key`, 'gpu-buffer'], [`present.${i}.value`, 'gpu-buffer']]).flat());
  const session = await ort.InferenceSession.create(graph, { executionProviders: ['webgpu'], externalData: [{ path: 'model_q4f16.onnx', data }], preferredOutputLocation: kept, logSeverityLevel: 3 });
  const ends = new Set([words.id('<|im_end|>'), words.id('<|endoftext|>')]);
  // the graph works out `state` only when it is fetched, so writing an answer never pays for it
  const wrote = ['logits', ...Object.keys(kept)];
  const none = () => Object.fromEntries(Object.keys(kept).map((k) => [k.replace('present', 'past_key_values'), new ort.Tensor('float32', new Float32Array(0), [1, BRAIN.heads, 0, BRAIN.head])]));
  const next = (out) => Object.fromEntries(Object.keys(kept).map((k) => [k.replace('present', 'past_key_values'), out[k]]));
  const drop = (past) => { for (const t of Object.values(past)) if (t.dims[2] > 0) t.dispose(); };
  const ints = (a) => new ort.Tensor('int64', BigInt64Array.from(a, BigInt), [1, a.length]);

  const feed = (ids, seen, past, skill) => ({ input_ids: ints(ids), attention_mask: ints(Array(seen + ids.length).fill(1)), position_ids: ints(ids.map((_, i) => seen + i)), ...skill, ...past });
  const L = BRAIN.layers, real = (a, shape) => new ort.Tensor('float32', a, shape);
  const given = (s) => ({ steer: real(s.steer, [L, s.slots, BRAIN.d]), level: real(s.level, [L, s.slots]), hold: real(s.hold, [L, s.slots]) });
  const still = () => given({ slots: 1, steer: new Float32Array(L * BRAIN.d), level: new Float32Array(L), hold: new Float32Array(L) });

  async function answer(question, steer, { onText = () => {}, limit = 160, stop = () => false, use = [], lean = null } = {}) {
    const asked = words.encode(bpe.chat('You are a helpful assistant.', question)), made = [], spelt = use.map((w) => words.encode(` ${w}`)), t0 = performance.now(), skill = steer ? given(steer) : still();
    let ids = asked.slice(-1), past = none(), seen = 0;
    try {
      // it reads the question as it always would; the skills join in at the last place, where its first word comes from
      past = next(await session.run(feed(asked.slice(0, -1), 0, past, still()), wrote)); seen = asked.length - 1;
      while (made.length < limit && !stop()) {
        const out = await session.run(feed(ids, seen, past, skill), wrote), row = out.logits.dims[2], all = out.logits.data, at = all.length - row;
        drop(past); past = next(out); seen += ids.length;
        if (lean) for (const [i, more] of lean(made, spelt)) all[at + i] += more;   // the listed words, begun or still to be said
        let best = 0;
        for (let i = 1; i < row; i++) if (all[at + i] > all[at + best]) best = i;
        if (ends.has(best)) break;
        made.push(best); ids = [best];
        onText(words.decode(made));
      }
    } finally { drop(past); }
    return { text: words.decode(made), tokens: made.length, ms: Math.round(performance.now() - t0) };
  }
  async function state(question, reply) {
    const a = words.encode(bpe.chat('You are a helpful assistant.', question)), b = words.encode(reply);
    if (b.length === 0) throw new Error('There are no words there to read.');
    const first = await session.run(feed(a, 0, none(), still()), wrote), past = next(first);
    try { return Float32Array.from((await session.run(feed(b, a.length, past, still()), ['state'])).state.data); } finally { drop(past); }
  }
  return { answer, state, sha, device: (gpu.info && (gpu.info.description || gpu.info.architecture || gpu.info.vendor)) || 'your graphics card' };
}

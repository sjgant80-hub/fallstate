// brain.js: the model, running in this tab. It reads the public weights file exactly as published (checked by its
// SHA-256), through this repository's small graph file, which adds one thing: the skills. They act only while it
// writes, never while it reads your question. Greedy, so the same question
// with the same skills gives the same answer. Everything stays on this machine.
//   const brain = await openBrain({ say, bpe, spec })   say(text, share) while it loads; spec = BRAIN, or BIG for the law desk
//   await brain.state(before, words)           the average state [layers × d] while it reads `words` after `before`
//   await brain.look(question)                the state [layers × d] at the last place of the question, just before it would answer
//   brain.close()                              give the graphics card its memory back
//   await brain.answer(question, steer, { onText, limit, stop, only, again, begun, order })   steer = what src/rack.mjs rack() or src/skill.mjs stack() makes, null for none
//       only = the words it can write (src/jobs.mjs fence); every other word is shut out. again = the repeat penalty, AGAIN when not said. begun = the start of its answer, to carry on from
export const BRAIN = {
  name: 'Qwen2.5-0.5B-Instruct', layers: 24, d: 896, heads: 2, head: 64,
  from: 'https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct/resolve/22942cb7d7ba4cc81bb4673549ca4d4614469b5e',
  weights: 'onnx/model_q4f16.onnx', bytes: 483003582, sha256: 'b11c1dd99efd57e6c6e5bc4443a019931a5fbd5dd500d48644d8225f5ce0b2cb',
  graph: 'vendor/model/steer.onnx',
  runtime: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/',
};
export const BIG = {
  name: 'Qwen2.5-1.5B-Instruct', layers: 28, d: 1536, heads: 2, head: 128,
  from: 'https://huggingface.co/onnx-community/Qwen2.5-1.5B-Instruct/resolve/d54957e3af1be04546436e874a60fe386041b244',
  weights: 'onnx/model_q4f16.onnx', bytes: 1221878940, sha256: '19dec9f63488016185ba997d5e4492b5ac5b4f7ef1abb45243a91de958838dcd',
  graph: 'vendor/model/steer-1.5B.onnx', runtime: BRAIN.runtime,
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

export async function openBrain({ say = () => {}, bpe, spec = BRAIN }) {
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
  const session = await ort.InferenceSession.create(graph, { executionProviders: ['webgpu'], externalData: [{ path: 'model_q4f16.onnx', data }], preferredOutputLocation: kept, logSeverityLevel: 3 });
  const ends = new Set([words.id('<|im_end|>'), words.id('<|endoftext|>')]);
  // the graph works out `state` only when it is fetched, so writing an answer never pays for it
  const wrote = ['logits', ...Object.keys(kept)];
  const none = () => Object.fromEntries(Object.keys(kept).map((k) => [k.replace('present', 'past_key_values'), new ort.Tensor('float32', new Float32Array(0), [1, spec.heads, 0, spec.head])]));
  const next = (out) => Object.fromEntries(Object.keys(kept).map((k) => [k.replace('present', 'past_key_values'), out[k]]));
  const drop = (past) => { for (const t of Object.values(past)) if (t.dims[2] > 0) t.dispose(); };
  const ints = (a) => new ort.Tensor('int64', BigInt64Array.from(a, BigInt), [1, a.length]);

  const feed = (ids, seen, past, skill) => ({ input_ids: ints(ids), attention_mask: ints(Array(seen + ids.length).fill(1)), position_ids: ints(ids.map((_, i) => seen + i)), ...skill, ...past });
  const L = spec.layers, real = (a, shape) => new ort.Tensor('float32', a, shape);
  const senses = session.inputNames.includes('sense');   // the larger graph is told what each push is measured by. A cartridge is measured by the way it pushes
  const given = (s) => ({ steer: real(s.steer, [L, s.slots, spec.d]), level: real(s.level, [L, s.slots]), hold: real(s.hold, [L, s.slots]), ...(senses ? { sense: real(s.sense || s.steer, [L, s.slots, spec.d]) } : {}) });
  const still = () => given({ slots: 1, steer: new Float32Array(L * spec.d), level: new Float32Array(L), hold: new Float32Array(L) });

  // order = { system, shown: [[question, answer], ...] }: standing orders somebody else gave the AI, for trying the firewall. null for none
  const told = (question, order) => { const [first, ...rest] = [...((order && order.shown) || []), [question]]; const turn = ([q, a]) => (a === undefined ? '' : `${a}<|im_end|>\n`), head = bpe.chat((order && order.system) || 'You are a helpful assistant.', first[0]) + turn(first), mark = '<|im_start|>user\n';
    return head + rest.map((r) => { const t = bpe.chat('', r[0]); return t.slice(t.indexOf(mark)) + turn(r); }).join(''); };
  async function answer(question, steer, { onText = () => {}, limit = 160, stop = () => false, use = [], lean = null, only = null, again = AGAIN, begun = '', order = null } = {}) {
    const asked = words.encode(told(question, order) + begun), made = [], spelt = use.map((w) => words.encode(` ${w}`)), t0 = performance.now(), skill = steer ? given(steer) : still(), heard = new Set(asked), open = only && [...new Set([...only.flatMap((w) => [...words.encode(w), ...words.encode(` ${w}`)]), ...ends])];
    let ids = asked.slice(-1), past = none(), seen = 0;
    try {
      // it reads the question as it always would; the skills join in at the last place, where its first word comes from
      past = next(await session.run(feed(asked.slice(0, -1), 0, past, still()), wrote)); seen = asked.length - 1;
      while (made.length < limit && !stop()) {
        const out = await session.run(feed(ids, seen, past, skill), wrote), row = out.logits.dims[2], all = out.logits.data, at = all.length - row;
        drop(past); past = next(out); seen += ids.length;
        for (const i of heard) all[at + i] = all[at + i] > 0 ? all[at + i] / again : all[at + i] * again;
        if (lean) for (const [i, more] of lean(made, spelt)) all[at + i] += more;   // the listed words, begun or still to be said
        let best = open ? open[0] : 0;
        if (open) { for (const i of open) if (all[at + i] > all[at + best]) best = i; } else for (let i = 1; i < row; i++) if (all[at + i] > all[at + best]) best = i;
        if (ends.has(best)) break;
        made.push(best); heard.add(best); ids = [best];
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
  async function look(question) {
    const a = words.encode(bpe.chat('You are a helpful assistant.', question)), past = next(await session.run(feed(a.slice(0, -1), 0, none(), still()), wrote));
    try { return Float32Array.from((await session.run(feed(a.slice(-1), a.length - 1, past, still()), ['state'])).state.data); } finally { drop(past); }
  }
  // a nudge towards words of a text, each until it has been written once: what tools/law6.py calls Lean. some = [[words, how hard], ...]
  function nudge(some) {
    const add = new Map(); for (const [text, by] of some) if (text && by) for (const i of new Set([...words.encode(text), ...words.encode(` ${text}`)])) add.set(i, (add.get(i) || 0) + by);
    return (made) => { const done = new Set(made); return [...add].filter(([i]) => !done.has(i)); };
  }
  return { answer, state, look, nudge, sha, spec, close: () => session.release(), device: (gpu.info && (gpu.info.description || gpu.info.architecture || gpu.info.vendor)) || 'your graphics card' };
}

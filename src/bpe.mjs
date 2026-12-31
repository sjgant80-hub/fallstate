// bpe.mjs: text to the model's own tokens and back, from the model's published tokenizer file and nothing else.
//   open(json)            → { ok, encode(text), decode(ids), id(token) } | { ok: false, why }
//   chat(system, user)    → the text a Qwen2.5 model expects around a question
//   talk(turns, style)    → the same for a whole conversation, [[who, what], ...] with the last answer still to come; style 'llama' for a Llama 3.2 model
// A file that joins up to three digits, keeps letters as they came, or takes a whole word it knows before any merge says so, and is read that way.
// The merges are applied lowest rank first, as the tokenizer that trained the model does. Total: open refuses a file
// that is not a tokenizer; encode and decode take anything and never throw.
const split = (digits) => new RegExp(`(?:'[sdmt]|'ll|'ve|'re)|[^\\r\\n\\p{L}\\p{N}]?\\p{L}+|${digits}| ?[^\\s\\p{L}\\p{N}]+[\\r\\n]*|\\s*[\\r\\n]+|\\s+(?!\\S)|\\s+`, 'giu'), ONE = split('\\p{N}'), THREE = split('\\p{N}{1,3}');

// every byte has a printable stand-in, so a token is always a readable string
function stand() {
  const to = [], from = new Map();
  let extra = 0;
  for (const b of Array(256).keys()) {
    const plain = (b > 32 && b < 127) || (b > 160 && b !== 173);
    to[b] = String.fromCharCode(plain ? b : 256 + extra);
    if (!plain) extra += 1;
    from.set(to[b], b);
  }
  return { to, from };
}
const BYTES = stand();

export function open(json) {
  const m = json && json.model;
  if (!m || typeof m.vocab !== 'object' || m.vocab === null || !Array.isArray(m.merges) || !Array.isArray(json.added_tokens)) return { ok: false, why: 'this is not a tokenizer file' };
  const vocab = new Map(Object.entries(m.vocab)), special = new Map(json.added_tokens.map((t) => [t.content, t.id]));
  const rank = new Map(m.merges.map((x, i) => [Array.isArray(x) ? x.join(' ') : x, i]));
  const word = new Map([...vocab].map(([t, i]) => [i, t])), named = new Map([...special].map(([t, i]) => [i, t]));
  const SPLIT = JSON.stringify(json.pre_tokenizer ?? '').includes('\\p{N}{1,3}') ? THREE : ONE, asIs = json.normalizer === null, whole = m.ignore_merges === true;
  const cut = new RegExp(`(${[...special.keys()].map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`);

  function merge(piece) {
    let parts = [...piece];
    for (;;) {
      const ranks = parts.slice(1).map((p, i) => rank.get(`${parts[i]} ${p}`) ?? Infinity), best = Math.min(...ranks), at = ranks.indexOf(best);
      if (best === Infinity) return parts;
      const a = parts[at], b = parts[at + 1], next = [];
      let open = false;                       // the last part was an `a` still waiting for its `b`
      for (const p of parts) { if (open && p === b) { next[next.length - 1] = a + b; open = false; } else { next.push(p); open = p === a; } }
      parts = next;
    }
  }
  function encode(text) {
    const out = [];
    for (const part of (special.size ? String(text ?? '').split(cut) : [String(text ?? '')])) {
      if (special.has(part)) { out.push(special.get(part)); continue; }
      for (const piece of (asIs ? part : part.normalize('NFC')).match(SPLIT) || []) {
        const s = Array.from(new TextEncoder().encode(piece), (b) => BYTES.to[b]).join('');
        for (const t of whole && vocab.has(s) ? [s] : merge(s)) { const id = vocab.get(t); if (id !== undefined) out.push(id); }
      }
    }
    return out;
  }
  // named tokens (the marks around a turn) are left out of the text
  function decode(ids) {
    const bytes = [];
    for (const i of Array.isArray(ids) ? ids : []) for (const c of named.has(i) ? '' : word.get(i) ?? '') bytes.push(BYTES.from.get(c) ?? 63);
    return new TextDecoder().decode(Uint8Array.from(bytes));
  }
  return { ok: true, encode, decode, id: (t) => special.get(t) ?? vocab.get(t) ?? -1 };
}

export const chat = (system, user) => `<|im_start|>system\n${system}<|im_end|>\n<|im_start|>user\n${user}<|im_end|>\n<|im_start|>assistant\n`;

export function talk(turns, style) {
  const said = (Array.isArray(turns) ? turns : []).map(([who, what]) => [who, String(what ?? '')]);
  if (style === 'llama') return `<|begin_of_text|>${said.map(([who, what]) => `<|start_header_id|>${who}<|end_header_id|>\n\n${what}<|eot_id|>`).join('')}<|start_header_id|>assistant<|end_header_id|>\n\n`;
  return `${said.map(([who, what]) => `<|im_start|>${who}\n${what}<|im_end|>\n`).join('')}<|im_start|>assistant\n`;
}

export default { open, chat, talk };

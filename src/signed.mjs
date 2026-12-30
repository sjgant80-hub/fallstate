// signed.mjs: who approved this file, and has one character of it changed since? ML-DSA-44 (FIPS 204), a signature a quantum
// computer does not break, over the exact bytes of everything the file says. The signing code is handed in as `pq`, the
// estate's own vendored ML-DSA, so this kernel holds the rules and no cryptography of its own.
//   sign(pq, doc, seed, who)  → { ok, doc } | { ok: false, why }        doc with { signed: { by, key, sig } } put on it
//   verify(pq, doc)           → { ok: true, signed: false } when nobody signed it
//                               { ok: true, signed: true, by, print } when the signature is good
//                               { ok: false, why } when it is not: the file is to be refused
//   print(key)                → the first 16 letters of the key, in fours, to read out over the phone
//   canon(x)                  → one text for one value, whatever order its keys were written in
// `seed` is 32 bytes the person keeps. Total: garbage gives { ok: false, why }, never a throw.
const no = (why) => ({ ok: false, why }), obj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const HEX = /^(?:[0-9a-f]{2})+$/;
export const canon = (x) => Array.isArray(x) ? `[${x.map(canon).join(',')}]` : obj(x) ? `{${Object.keys(x).sort().map((k) => `${JSON.stringify(k)}:${canon(x[k])}`).join(',')}}` : JSON.stringify(x) ?? 'null';
const hex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join(''), raw = (h) => Uint8Array.from(h.match(/../g), (x) => parseInt(x, 16));
const said = (doc, by, key) => { const { signed, ...rest } = doc; return new TextEncoder().encode(`fallstate-signed/1\n${canon({ by, key, doc: rest })}`); };
export const print = (key) => (typeof key === 'string' && HEX.test(key) ? key.slice(0, 16).match(/.{4}/g)?.join(' ') ?? '' : '');
export function sign(pq, doc, seed, who) {
  if (!obj(doc)) return no('there is nothing here to sign');
  if (typeof who !== 'string' || !who.trim() || who.length > 80) return no('say who is approving it, in 80 letters or fewer');
  if (!(seed instanceof Uint8Array) || seed.length !== 32) return no('the signing key is not 32 bytes');
  try {
    const { publicKey, secretKey } = pq.keygen(seed), by = who.trim(), key = hex(publicKey);
    return { ok: true, doc: { ...doc, signed: { by, key, sig: hex(pq.sign(said(doc, by, key), secretKey)) } } };
  } catch (e) { return no(`it could not be signed: ${e.message}`); }
}
export function verify(pq, doc) {
  if (!obj(doc)) return no('there is nothing here to check');
  if (!('signed' in doc)) return { ok: true, signed: false };
  const s = doc.signed;
  if (!obj(s) || typeof s.by !== 'string' || !HEX.test(s.key) || !HEX.test(s.sig)) return no('the signature on it is not one');
  let good = false;
  try { good = pq.verify(raw(s.sig), said(doc, s.by, s.key), raw(s.key)) === true; } catch { good = false; }
  return good ? { ok: true, signed: true, by: s.by, print: print(s.key) } : no(`it says ${s.by} signed it, and the signature does not match: something in it was changed`);
}
export default { canon, print, sign, verify };

// signed.test.mjs: a good signature opens, one changed character does not, and the vendored signer agrees with Node's own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, createPublicKey, verify as nodeVerify } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { ML_DSA_44 as pq } from '../vendor/ai-sovereign-identity/mldsa44.mjs';
import { canon, print, sign, verify } from '../src/signed.mjs';
const seed = new Uint8Array(32).fill(7), doc = { name: 'Client letter', layer: 6, words: { b: 1, a: [1, null, 'x'] } }, made = sign(pq, doc, seed, ' A. Partner ');
const turned = (why) => ({ ok: false, why });
test('the signing code is the estate copy, byte for byte', () => assert.equal(createHash('sha256').update(readFileSync('vendor/ai-sovereign-identity/mldsa44.mjs')).digest('hex'), '3e7c3f14db9eac1c35384904a40cd0f63d00eb87d5efb5c53897e416bdaab206'));
test('what is signed opens, says who, and keeps every word', () => {
  assert.equal(made.ok, true); const { signed, ...rest } = made.doc; assert.deepEqual(rest, doc); assert.equal(signed.by, 'A. Partner'); assert.match(signed.key, /^[0-9a-f]{2624}$/); assert.match(signed.sig, /^[0-9a-f]{4840}$/);
  assert.deepEqual(verify(pq, made.doc), { ok: true, signed: true, by: 'A. Partner', print: print(signed.key) }); assert.deepEqual(verify(pq, JSON.parse(JSON.stringify({ signed, words: { a: [1, null, 'x'], b: 1 }, layer: 6, name: 'Client letter' }))).ok, true); assert.deepEqual(verify(pq, doc), { ok: true, signed: false });
  assert.deepEqual(sign(pq, made.doc, seed, 'A. Partner').doc.signed.key, signed.key); assert.equal(verify(pq, sign(pq, made.doc, new Uint8Array(32).fill(8), 'B').doc).by, 'B');
});
test("Node's own ML-DSA, a second and unrelated implementation, accepts the same signature", () => {
  const { signed, ...rest } = made.doc, text = Buffer.from(`fallstate-signed/1\n${canon({ by: signed.by, key: signed.key, doc: rest })}`), key = createPublicKey({ key: Buffer.concat([Buffer.from('30820532300b06096086480165030403110382052100', 'hex'), Buffer.from(signed.key, 'hex')]), format: 'der', type: 'spki' });
  assert.equal(nodeVerify(null, text, key, Buffer.from(signed.sig, 'hex')), true); assert.equal(nodeVerify(null, Buffer.concat([text, Buffer.from(' ')]), key, Buffer.from(signed.sig, 'hex')), false);
});
test('one change anywhere and it is refused', () => {
  const bad = 'it says A. Partner signed it, and the signature does not match: something in it was changed', s = made.doc.signed;
  for (const d of [{ ...made.doc, layer: 7 }, { ...made.doc, more: 1 }, { ...made.doc, signed: { ...s, sig: s.sig.replace(/^../, (x) => (x === '00' ? '01' : '00')) } }, { ...made.doc, signed: { ...s, sig: 'ab' } }, { ...made.doc, signed: { ...s, key: s.key.replace(/^../, (x) => (x === '00' ? '01' : '00')) } }]) assert.deepEqual(verify(pq, d), turned(bad));
  assert.equal(verify(pq, { ...made.doc, signed: { ...s, by: 'C' } }).ok, false); assert.deepEqual(verify({ verify: () => 1 }, made.doc), turned(bad));
  for (const g of [null, 7, [], 'x', { ...s, by: 7 }, { ...s, key: 'xyz' }, { ...s, sig: '' }, { ...s, key: undefined }]) assert.deepEqual(verify(pq, { ...doc, signed: g }), turned('the signature on it is not one'));
});
test('what cannot be signed says why', () => {
  for (const d of [null, [], 'x', 7]) { assert.deepEqual(sign(pq, d, seed, 'A'), turned('there is nothing here to sign')); assert.deepEqual(verify(pq, d), turned('there is nothing here to check')); }
  for (const w of [null, '', '  ', 'x'.repeat(81)]) assert.deepEqual(sign(pq, doc, seed, w), turned('say who is approving it, in 80 letters or fewer')); assert.equal(sign(pq, doc, seed, 'x'.repeat(80)).ok, true);
  for (const k of [null, 'x', new Uint8Array(31), Array(32).fill(1)]) assert.deepEqual(sign(pq, doc, k, 'A'), turned('the signing key is not 32 bytes')); assert.deepEqual(sign({ keygen() { throw new Error('no luck'); } }, doc, seed, 'A'), turned('it could not be signed: no luck'));
});
test('one text for one value, and a key read out in fours', () => {
  assert.equal(canon({ b: [1, { d: 1, c: null }], a: 'x"' }), '{"a":"x\\"","b":[1,{"c":null,"d":1}]}'); assert.equal(canon(undefined), 'null'); assert.equal(print('0123456789abcdef01'), '0123 4567 89ab cdef'); for (const k of [null, '', 'xyz', 'abc', 'ab', 'not a key at all', ['0123456789abcdef']]) assert.equal(print(k), '');
});

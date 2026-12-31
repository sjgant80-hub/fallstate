// bpe.test.mjs: a tiny tokenizer made by hand, small enough to work out every answer on paper. The real one is held to
// the reference library on 270 texts by out/bpe-check.mjs, which needs the model's own 7 MB file.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { open, chat, talk } from '../src/bpe.mjs';

// ids 0..255 are the single bytes, in byte order, under their printable stand-ins
const stand = (() => { let extra = 0; return Array.from({ length: 256 }, (_, b) => ((b >= 33 && b <= 126) || (b >= 161 && b <= 172) || b >= 174 ? String.fromCharCode(b) : String.fromCharCode(256 + extra++))); })();
const G = stand[32];
const MERGES = ['a b', 'ab c', 'b c', `${G} a`, `${G}a b`, 'l l', "' ll", '1 2', 'x x'];
const vocab = Object.fromEntries([...stand, ...MERGES.map((m) => m.replace(' ', ''))].map((t, i) => [t, i]));
const file = (over = {}) => ({ model: { vocab, merges: MERGES, ...(over.model || {}) }, added_tokens: [{ content: '<|end|>', id: 900 }, { content: '<|a.b|>', id: 901 }], ...(over.top || {}) });
const T = open(file()), ids = (...t) => t.map((x) => vocab[x]);

test('the stand-ins are the published ones', () => {
  assert.equal(new Set(stand).size, 256); assert.equal(stand[32], 'Ġ'); assert.equal(stand[10], 'Ċ'); assert.equal(stand[173], 'Ń'); assert.equal(stand[161], '¡');
  for (let b = 0; b < 128; b++) assert.deepEqual(T.encode(String.fromCharCode(b)), [b], `byte ${b}`);
  assert.deepEqual(T.encode('\u00ad'), [0xc2, 0xad]); assert.deepEqual(T.encode('é'), [0xc3, 0xa9]); assert.deepEqual(T.encode('\u00a0'), [0xc2, 0xa0]);
});
test('merges go lowest rank first, and every copy of the pair at once', () => {
  assert.deepEqual(T.encode('abc'), ids('abc')); assert.deepEqual(T.encode('bc'), ids('bc')); assert.deepEqual(T.encode('bca'), ids('bc', 'a'));
  assert.deepEqual(T.encode('abab'), ids('ab', 'ab')); assert.deepEqual(T.encode('xxx'), ids('xx', 'x')); assert.deepEqual(T.encode('xxxx'), ids('xx', 'xx'));
  assert.deepEqual(T.encode('abcabc'), ids('abc', 'abc')); assert.deepEqual(T.encode('zabz'), ids('z', 'ab', 'z'));
});
test('text is cut the published way before any merge', () => {
  assert.deepEqual(T.encode(' ab'), ids(G, 'ab').length === 2 ? ids(`${G}`, 'ab') : [], 'a b is ranked above the space');
  assert.deepEqual(T.encode(' ac'), ids(`${G}a`, 'c')); assert.deepEqual(T.encode('a a'), ids('a', `${G}a`));
  assert.deepEqual(T.encode('12'), ids('1', '2'), 'digits are always one at a time');
  assert.deepEqual(T.encode("a'll"), ids('a', "'ll")); assert.deepEqual(T.encode("a'LL"), [...ids('a'), 39, 76, 76]);
  assert.deepEqual(T.encode('a  a'), ids('a', G, `${G}a`), 'the last space goes with the word');
  assert.deepEqual(T.encode('a\n\n a'), [...ids('a'), 10, 10, ...ids(`${G}a`)]);
});
test('named tokens are whole, and the text around them is still read', () => {
  assert.deepEqual(T.encode('<|end|>'), [900]); assert.deepEqual(T.encode('ab<|end|>abc<|a.b|>'), [...ids('ab'), 900, ...ids('abc'), 901]);
  assert.ok(!T.encode('<|aXb|>').includes(901), 'the dot in a name is a dot');
  assert.equal(T.id('<|end|>'), 900); assert.equal(T.id('ab'), vocab.ab); assert.equal(T.id('a'), vocab.a); assert.equal(T.id(stand[0]), 0); assert.equal(T.id('nope'), -1);
  const bare = open(file({ top: { added_tokens: [] } })); assert.deepEqual(bare.encode('ab'), ids('ab')); assert.equal(bare.id('<|end|>'), -1);
});
test('decode is the way back, leaves the named tokens out, and passes over what it does not know', () => {
  for (const x of ['abc 12 é 🙂 日本', '', ' \n\t', 'a'.repeat(50)]) assert.equal(T.decode(T.encode(x)), x);
  assert.equal(T.decode([900, ...ids('ab'), 901, 12345, -1, 'x', null]), 'ab');
  assert.equal(T.decode([0xf0, 0x9f]), '\ufffd', 'half a letter shows as one, until the rest arrives');
  for (const x of [null, undefined, 7, 'ab', {}]) assert.equal(T.decode(x), '');
  assert.equal(open(file({ model: { vocab: { 日: 0 } } })).decode([0]), '?');
});
test('letters written two ways are the same letter', () => { assert.deepEqual(T.encode('e\u0301'), T.encode('é')); });
test('merges may be pairs or strings; a merge with no word of its own is dropped, never thrown', () => {
  assert.deepEqual(open(file({ model: { merges: MERGES.map((m) => m.split(' ')) } })).encode('abc'), ids('abc'));
  const { ab, ...less } = vocab; assert.equal(typeof ab, 'number'); assert.deepEqual(open(file({ model: { vocab: less } })).encode('abz'), ids('z'));
  for (const x of [null, undefined]) assert.deepEqual(T.encode(x), []);
  assert.deepEqual(T.encode(7), [55]);
});
test('what is not a tokenizer is refused', () => {
  for (const x of [null, undefined, 7, {}, { model: null }, file({ model: { vocab: null } }), file({ model: { vocab: 'x' } }), file({ model: { merges: 'x' } }), file({ top: { added_tokens: null } })]) assert.deepEqual(open(x), { ok: false, why: 'this is not a tokenizer file' });
});
test('chat is the shape the model was trained on', () => {
  assert.equal(chat('Be kind.', 'Hi?'), '<|im_start|>system\nBe kind.<|im_end|>\n<|im_start|>user\nHi?<|im_end|>\n<|im_start|>assistant\n');
});

test('a file that joins digits, keeps letters as they came or knows whole words is read its own way', () => {
  const pre = { type: 'Split', pattern: { Regex: 'x|\\p{N}{1,3}|y' } }, M = [...MERGES, '3 4'], V = { ...vocab, 34: 700, 123: 701 };
  assert.deepEqual(open(file({ top: { pre_tokenizer: pre } })).encode('1234'), [...ids('12'), 51, 52]); assert.deepEqual(open(file({ top: { pre_tokenizer: { Regex: '\\p{N}' } } })).encode('12'), ids('1', '2'));
  const w = open(file({ model: { merges: M, vocab: V, ignore_merges: true }, top: { pre_tokenizer: pre } })); assert.deepEqual(w.encode('123'), [701]); assert.deepEqual(w.encode('124'), [...ids('12'), 52]);
  assert.deepEqual(open(file({ model: { merges: M, vocab: V }, top: { pre_tokenizer: pre } })).encode('123'), [...ids('12'), 51], 'without the mark, merges decide');
  assert.deepEqual(T.encode('e\u0301'), [0xc3, 0xa9]); assert.deepEqual(open(file({ top: { normalizer: null } })).encode('e\u0301'), [101, 0xcc, 0x81]);
});
test('a conversation is written the way each maker writes one', () => {
  assert.equal(talk([['system', 's'], ['user', 'u']]), chat('s', 'u')); assert.equal(talk([['user', 'q'], ['assistant', 'a'], ['user', undefined]]), '<|im_start|>user\nq<|im_end|>\n<|im_start|>assistant\na<|im_end|>\n<|im_start|>user\n<|im_end|>\n<|im_start|>assistant\n');
  assert.equal(talk([['system', 's'], ['user', 'u']], 'llama'), '<|begin_of_text|><|start_header_id|>system<|end_header_id|>\n\ns<|eot_id|><|start_header_id|>user<|end_header_id|>\n\nu<|eot_id|><|start_header_id|>assistant<|end_header_id|>\n\n'); assert.equal(talk(null, 'llama'), '<|begin_of_text|><|start_header_id|>assistant<|end_header_id|>\n\n');
});

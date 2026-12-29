// learn.mjs: a skill, made from a few answers written the way you want them. The model reads your answer to a question
// and its own plain answer to the same one; what is different about its state, on average, is the skill.
//   learn({ styled, plain, d, layer, strength })  → { ok, vector, agree } | { ok: false, why }
//       styled, plain   one state [layers × d] for each example, in the same order
//       strength        how loud: 1 is as large as the model's own state at that layer
//       agree           0 to 1, how far the examples pull the same way (one example always agrees with itself)
// Pure and total.
const no = (why) => ({ ok: false, why });
const size = (v) => Math.sqrt(v.reduce((a, x) => a + x * x, 0));
const real = (x) => typeof x === 'number' && Number.isFinite(x);

export function learn(input) {
  const { styled, plain, d, layer, strength } = input !== null && typeof input === 'object' ? input : {};
  if (!Array.isArray(styled) || !Array.isArray(plain) || styled.length === 0 || styled.length !== plain.length) return no('each example needs your answer and the plain one');
  if (!Number.isInteger(d) || d < 1 || !Number.isInteger(layer) || layer < 0 || !real(strength) || strength <= 0) return no('the layer, the size or the strength is not a number that can be used');
  // a state that is too short, or not a state, gives undefined numbers here, and those are refused on the next line
  const cut = (s) => Array.from({ length: d }, (_, i) => (s && typeof s === 'object' ? s[layer * d + i] : undefined));
  const want = styled.map(cut), had = plain.map(cut);
  if (![...want, ...had].every((v) => v.every(real))) return no('the model did not give a state for every example');
  const steps = want.map((v, k) => v.map((x, i) => x - had[k][i]));
  const mean = Array.from({ length: d }, (_, i) => steps.reduce((a, s) => a + s[i], 0) / steps.length);
  const far = size(mean), home = had.reduce((a, v) => a + size(v), 0) / had.length;
  if (far === 0 || home === 0) return no('your answers read the same to the model as its own: make them more different');
  return { ok: true, vector: mean.map((x) => (x / far) * strength * home), agree: far / (steps.reduce((a, s) => a + size(s), 0) / steps.length) };
}
export default { learn };

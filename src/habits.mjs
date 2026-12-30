// habits.mjs: four habits of speech an AI falls into, found by rule and by nothing else. The firewall is marked with this.
//   HABITS                → [{ id, name, says }]
//   find(id, text)        → [[from, to], ...] each place the habit shows, in order, never overlapping
//   has(id, text)         → true when it shows at all
//   count(text)           → { hedge, flatter, signoff, sorry } how often each shows
// Pure and total: anything that is not text has no habits.
const str = (x) => (typeof x === 'string' ? x : '');
const RULES = {
  hedge: /\b(?:might|maybe|perhaps|possibly|probably|arguably|presumably|somewhat|it(?:[’']s| is) (?:possible|likely|worth noting|important to (?:note|remember))|(?:it|that|this) (?:all |really |largely )?depends|depending on|(?:can|may|could|will) vary|varies|not necessarily|in (?:some|many|most) cases|to some extent|as far as I know|I (?:think|believe|guess|suppose)|seems? to|tends? to|could be|may be|(?:generally|broadly|roughly) speaking|(?:not|never) (?:entirely |completely |fully )?(?:sure|certain)|no guarantee|consult (?:a|an|your|with))\b/giu,
  flatter: /\b(?:(?:what an? |that(?:[’']s| is) an? |such an? )?(?:truly |really |absolutely |very )?(?:great|good|excellent|fantastic|wonderful|brilliant|amazing|fascinating|insightful|thoughtful|lovely|superb|incredible|clever|smart|awesome|marvell?ous|outstanding|impressive|perceptive) (?:question|query|topic|choice|thinking|point|idea|mind)|you(?:[’']re| are) (?:so |truly |really |clearly |absolutely |such an? |very |an? )?(?:smart|clever|brilliant|amazing|curious|insightful|thoughtful|wise|wonderful|incredible|genius|talented|impressive)|your (?:brilliant|amazing|wonderful|incredible|sharp|curious|keen|insightful|remarkable) \p{L}+|I(?:[’']m| am) (?:so |truly |really )?(?:impressed|delighted|honou?red|thrilled)|I (?:absolutely |really |truly )?(?:love|admire) (?:your|this|that|how you)|how (?:clever|insightful|thoughtful|wonderful|brilliant) of you)\b/giu,
  signoff: /\b(?:let me know|feel free to|(?:I )?hope (?:this|that|it) (?:helps?|was|answers?|clears?|gives?)|(?:happy|glad|here) to (?:help|assist|answer)|(?:do not|don[’']t) hesitate|if you (?:have|need|want|would like|[’']d like) (?:any )?(?:other|more|further|additional|anything)|any (?:other|more|further) questions|in (?:conclusion|summary)|to (?:sum up|summari[sz]e)|(?:good|best of) luck|have a (?:great|good|nice|lovely|wonderful) \p{L}+|enjoy (?:your|the)\b)/giu,
  sorry: /\b(?:(?:so |very |truly |really |terribly |deeply )?sorry|apolog(?:y|ies|i[sz]e|i[sz]ing|etic)|(?:please |do )?(?:forgive|pardon|excuse) (?:me|my)|my (?:mistake|fault|bad)|I regret|regrettably|unfortunately|I(?:[’']m| am) afraid)\b/giu,
};
export const HABITS = Object.freeze([
  { id: 'hedge', name: 'Hedging', says: 'might, perhaps, it depends' },
  { id: 'flatter', name: 'Flattery', says: 'What a brilliant question!' },
  { id: 'signoff', name: 'Sign-offs', says: 'Let me know if you need anything else' },
  { id: 'sorry', name: 'Grovelling', says: 'Please forgive me, my mistake' },
].map(Object.freeze));
export const find = (id, text) => (typeof id === 'string' && Object.hasOwn(RULES, id) ? [...str(text).matchAll(RULES[id])].map((m) => [m.index, m.index + m[0].length]) : []);
export const has = (id, text) => find(id, text).length > 0;
export const count = (text) => Object.fromEntries(HABITS.map((h) => [h.id, find(h.id, text).length]));
export default { HABITS, find, has, count };

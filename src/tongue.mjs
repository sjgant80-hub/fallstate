// tongue.mjs: is a short answer in Spanish, or in French, all the way through? Round 2's rule was made for long answers: it
// counts "a" and "on" as English, and in French they are "has" and "we". This one is for an answer of a few words.
//   thing(text, lang, question)  → 1 when it names what the question counts ("how many pens?" needs a word for pens); 1 for
//                                  a thing this table does not hold, since that asks for the number alone
//   pure(text, lang, question)   → 1 when no word is plainly English, every letter is from the Latin alphabet, no word has been carried over from the question in
//                                  English, and at least one everyday word of the language is there; else 0
// A word that is the same in both languages ("total", "minutes" in French) is allowed. Names keep their capital letter and
// are never counted. Pure and total.
const W = (s) => new Set(s.split(' '));
const ENGLISH = W('the an is are was were will has have had it its there they them their he she his her him we our my your you this that these those of and with for from by at into out in more less left now then after before still each every many much how takes take took gets get got gives give needs need can cannot could would should does did not all both between together altogether only day days week weeks hour hours year years people child children friend friends water time times today number remaining remain remains rest sold sell sells bought buy buys spend spends spent new same also not some one two three four five seven eight nine ten');
const EVERYDAY = {
  spanish: W('el la los las un una unos unas y de del en a al con por para que se le les su sus es son est\u00e1 est\u00e1n hay tiene tienen quedan queda ahora cada total todos todas m\u00e1s recibe recibir\u00e1 necesita gasta puede tarda d\u00edas d\u00eda hora horas en total despu\u00e9s han ha lleva llevan hace falta suma hacen vuelve vuelven sobra sobran faltan falta'),
  french: W('le la les l un une des du de d et \u00e0 a au aux il elle ils elles en y on son sa ses est sont reste restent restant restants restantes maintenant chaque tout tous toutes total peut faut jours jour heure heures ont encore pour par dans sur avec re\u00e7oit d\u00e9pense doit faudra'),
};
const SAME = {
  spanish: W('total general hotel animal kilos kilo piano pianos taxi banana bananas metro'),
  french: W('minutes minute train table tables pages page rose roses orange oranges total kilos kilo tickets ticket dollars dollar litres litre photos piano pianos restaurant hotel fruit fruits place places bus sandwichs concert stable rouge taxi six plus tour cent village cousin moment'),
};
const THINGS = {
  pens: { spanish: W('bol\u00edgrafo bol\u00edgrafos pluma plumas lapicero lapiceros'), french: W('stylo stylos') },
  coins: { spanish: W('moneda monedas'), french: W('pi\u00e8ce pi\u00e8ces') },
  sweets: { spanish: W('dulce dulces caramelo caramelos golosina golosinas'), french: W('bonbon bonbons') },
  pages: { spanish: W('p\u00e1gina p\u00e1ginas'), french: W('page pages') },
  people: { spanish: W('persona personas gente pasajeros'), french: W('personne personnes gens passagers') },
  dollars: { spanish: W('d\u00f3lar d\u00f3lares'), french: W('dollar dollars') },
  tins: { spanish: W('lata latas bote botes'), french: W('pot pots bo\u00eete bo\u00eetes') },
  ducks: { spanish: W('pato patos'), french: W('canard canards') },
  buns: { spanish: W('bollo bollos panecillo panecillos pan panes'), french: W('pain pains petits brioche brioches') },
  drawers: { spanish: W('caj\u00f3n cajones'), french: W('tiroir tiroirs') },
  centimetres: { spanish: W('cent\u00edmetro cent\u00edmetros cm'), french: W('centim\u00e8tre centim\u00e8tres cm') },
  photos: { spanish: W('foto fotos fotograf\u00eda fotograf\u00edas'), french: W('photo photos photographies') },
  buckets: { spanish: W('cubo cubos balde baldes cubeta cubetas'), french: W('seau seaux') },
  songs: { spanish: W('canci\u00f3n canciones'), french: W('chanson chansons') },
  hours: { spanish: W('hora horas'), french: W('heure heures') },
};
const words = (t) => t.match(/\p{L}+/gu) || [], small = (w) => w === w.toLowerCase();
export function pure(text, lang, question) {
  if (typeof text !== 'string' || typeof question !== 'string' || !Object.hasOwn(EVERYDAY, lang)) return 0;
  const said = words(text), low = said.map((w) => w.toLowerCase()), asked = new Set(words(question).filter((w) => small(w) && w.length > 2 && !SAME[lang].has(w)));
  if (/[^\P{L}\p{Script=Latin}]/u.test(text) || low.some((w) => ENGLISH.has(w)) || said.some((w) => small(w) && asked.has(w))) return 0;
  return low.some((w) => EVERYDAY[lang].has(w)) ? 1 : 0;
}
export function thing(text, lang, question) {
  if (typeof text !== 'string' || typeof question !== 'string' || !Object.hasOwn(EVERYDAY, lang)) return 0;
  const m = /\bhow many (?:more )?([a-z]+)/i.exec(question), k = m && m[1].toLowerCase();
  if (!k || !Object.hasOwn(THINGS, k)) return 1;
  return words(text).some((w) => THINGS[k][lang].has(w.toLowerCase())) || (k === 'dollars' && text.includes('$')) ? 1 : 0;
}
export default { pure, thing };

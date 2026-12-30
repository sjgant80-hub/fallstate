// facts.mjs: did a fact move? One sentence goes in, and it comes back in another voice or another language. This reads both and
// names every fact it can read that is missing, changed or new. It judges no style, and what it cannot read it does not vouch for.
//   split(text)                       → the sentences of a text, in order
//   read(text, lang)                  → the facts it can read, a sorted list such as ['day monday', 'money GBP 4.95', 'number 5 working day']
//   check(before, after, lang, words) → { ok, lost: [...], added: [...] }   before is English; lang is the language of after: 'en', 'es', 'fr'
//                                       words = [['parcel', 'paquete']]: when the first is in before, the second must be in after
// It reads: numbers in digits and in words, with their unit (5 working days is not 5 days, and not 5 weeks), money with its
// currency, per cent, days of the week with "Monday to Friday" opened out, months, times of day, email and web addresses,
// references such as AB123, and whether the sentence says not. "One" is left out: in Spanish and French it is also "a".
//   law(text, parties, you)           → what a contract sentence turns on, a sorted list such as ['customer must', 'supplier must not', 'at least', 'condition']
//                                       parties = ['Supplier', 'Customer']; you = the party the letter calls "you", or ''
//   clause(before, after, parties, you) → check in English, and law on top of it: { ok, seen, lost, added }. `seen` is how many facts it
//                                       could read in the clause; when that is none it vouches for nothing, and ok is false
// Pure and total.
const str = (x) => (typeof x === 'string' ? x : ''), list = (x) => (Array.isArray(x) ? x : []);
const MADE = new Map(), once = (k, make) => { if (!MADE.has(k)) MADE.set(k, make()); return MADE.get(k); }, rx = (body, flags) => once(`${flags} ${body}`, () => new RegExp(body, flags));   // each pattern is built once
const whole = (w) => `(?<![\\p{L}\\p{N}])(?:${w})(?![\\p{L}\\p{N}])`;
const DAY = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const MONTH = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const N = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 30, 40, 50, 60, 70, 80, 90, 100];
const L = {
  en: {
    days: DAY.map((d) => `${d}s?`), months: MONTH, to: 'to|through|until|till|-|–', weekend: 'weekends?', noon: 'noon|midday', midnight: 'midnight',
    count: 'two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred'.split(' '),
    units: { 'working day': '(?:working|business) days?', minute: 'minutes?|mins?', hour: 'hours?|hrs?', day: 'days?', week: 'weeks?', month: 'months?', year: 'years?' },
    not: `${whole("not|no|never|none|nothing|without|cannot|nor|neither")}|n['’]t(?!\\p{L})`,
  },
  es: {
    days: ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados?', 'domingos?'], months: 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' '), to: 'a|al|hasta el|hasta|-|–', weekend: 'fin(?:es)? de semana', noon: 'mediodía', midnight: 'medianoche',
    count: 'dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte treinta cuarenta cincuenta sesenta setenta ochenta noventa cien'.split(' '),
    units: { 'working day': 'días? (?:laborables?|hábil(?:es)?)', minute: 'minutos?', hour: 'horas?', day: 'días?', week: 'semanas?', month: 'mes(?:es)?', year: 'años?' },
    not: whole('no|nunca|jamás|nada|ningún|ninguna|ninguno|sin|ni|tampoco'),
  },
  fr: {
    days: 'lundi mardi mercredi jeudi vendredi samedi dimanche'.split(' ').map((d) => `${d}s?`), months: 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split(' '), to: 'à|au|jusqu[’\']au|-|–', weekend: 'week-?ends?', noon: 'midi', midnight: 'minuit',
    count: 'deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|dix-sept|dix-huit|dix-neuf|vingt|trente|quarante|cinquante|soixante|soixante-dix|quatre-vingts?|quatre-vingt-dix|cent'.split('|'),
    units: { 'working day': 'jours? (?:ouvrés?|ouvrables?)', minute: 'minutes?|mins?', hour: 'heures?', day: 'jours?', week: 'semaines?', month: 'mois', year: 'ans?|années?' },
    not: `${whole('ne|pas|jamais|rien|aucune?|sans|ni|non')}|(?<!\\p{L})n['’](?=\\p{L})`,
  },
};
const COIN = { GBP: '£|gbp|pounds?|libras?(?: esterlinas?)?|livres?(?: sterling)?', EUR: '€|eur|euros?', USD: '\\$|usd|dollars?|dólar(?:es)?' };
const NUM = '\\d+(?:[.,\\s]\\d{3})+(?:[.,]\\d{1,2})?(?!\\d)|\\d+(?:[.,]\\d+)?';
function value(raw) {   // 85,000 and 85.000 and 85 000 are one number, and so are 4.95 and 4,95
  const s = raw.replace(/\s/g, ''), m = /^(\d+(?:[.,]\d{3})+)(?:[.,](\d{1,2}))?$/.exec(s);
  return String(Number(m ? `${m[1].replace(/[.,]/g, '')}.${m[2] || 0}` : s.replace(',', '.')));
}
const clock = (h, m, half) => { const n = Number(h) % (half ? 12 : 24) + (half === 'p' ? 12 : 0); return `time ${n}:${m || '00'}`; };

function facts(input, lang) {
  const w = Object.hasOwn(L, lang) ? L[lang] : L.en, out = new Set(), hours = new Set(); let t = str(input).normalize('NFC');
  const take = (re, flags, f) => { t = t.replace(rx(re, flags), (...m) => { f(...m); return ' ¦ '; }); };   // read once, then gone
  if (rx(w.not, 'iu').test(t)) out.add('not');
  take('[\\w.+-]+@[\\w-]+(?:\\.[\\w-]+)+|(?:https?://|www\\.)[^\\s,;]*[^\\s,;.!?)]', 'giu', (m) => out.add(`address ${m.toLowerCase()}`));
  take('(?<![\\p{L}\\p{N}])(?=[A-Z0-9-]*[A-Z])(?=[A-Z0-9-]*\\d)[A-Z][A-Z0-9-]*[A-Z0-9]', 'gu', (m) => out.add(`reference ${m}`));
  t = t.replace(/(?:per ?cent|por ciento|pour ?cent)(?!\p{L})/giu, '%');
  if (w === L.en) t = t.replace(rx(whole(`(${w.count.slice(18, 26).join('|')})[- ](one|${w.count.slice(0, 8).join('|')})`), 'giu'), (_, a, b) => String(N[w.count.indexOf(a.toLowerCase())] + (b.toLowerCase() === 'one' ? 1 : N[w.count.indexOf(b.toLowerCase())])));
  for (const [, i] of w.count.map((c, i) => [c, i]).sort((a, b) => b[0].length - a[0].length)) t = t.replace(rx(whole(w.count[i]), 'giu'), String(N[i]));   // twenty is 20, longest words first
  t = t.replace(/(?<![\d.,])(\d+)\s*\(\1\)/gu, '$1');   // "thirty (30) days" says it once
  // times: 2pm, 2 p.m., 2:30 pm, 14:30, 14h30, 14 h, las 2 de la tarde
  take('(?<![\\d.,])(\\d{1,2})(?:[:.](\\d{2}))?\\s*([ap])\\.?\\s?m(?:\\.|(?!\\p{L}))', 'giu', (_, h, m, x) => out.add(clock(h, m, x.toLowerCase())));
  take('(?<![\\d.,])(\\d{1,2})(?::(\\d{2}))? de la (mañana|tarde|noche)', 'giu', (_, h, m, x) => out.add(clock(h, m, x.toLowerCase() === 'mañana' ? 'a' : 'p')));
  take('(?<![\\d.,])(\\d{1,2})(?::(\\d{2})(?:\\s*h)?|\\s?h\\s?(\\d{2})?)(?![\\p{L}\\d])', 'giu', (_, h, m, n) => out.add(clock(h, m || n, '')));
  take(whole(w.noon), 'giu', () => out.add('time 12:00')); take(whole(w.midnight), 'giu', () => out.add('time 0:00'));
  for (const [k, c] of Object.entries(COIN)) { take(`(?:${c})\\s?(${NUM})(?:\\s?${k})?`, 'giu', (_, n) => out.add(`money ${k} ${value(n)}`)); take(`(${NUM})\\s?(?:${c})(?!\\p{L})`, 'giu', (_, n) => out.add(`money ${k} ${value(n)}`)); }
  take(`(${NUM})\\s?%`, 'giu', (_, n) => out.add(`percent ${value(n)}`));
  if (w === L.en) { take(whole('twice'), 'giu', () => out.add('number 2 times')); t = t.replace(/(\d+) times(?!\p{L})/giu, (_, n) => { out.add(`number ${n} times`); return ' ¦ '; }); take(whole('half(?! an?(?!\\p{L}))'), 'giu', () => out.add('percent 50')); }
  // days: a range is opened out, so losing the middle of the week shows
  const at = (d) => w.days.findIndex((x) => rx(`^(?:${x})$`, 'iu').test(d)), any = w.days.join('|');
  take(`${whole(`(${any})`)}\\s*(?:${w.to})\\s*(?:el |le )?${whole(`(${any})`)}`, 'giu', (_, a, b) => { for (let i = at(a); ; i = (i + 1) % 7) { out.add(`day ${DAY[i]}`); if (i === at(b)) break; } });
  take(whole(`(${any})`), 'giu', (_, d) => out.add(`day ${DAY[at(d)]}`));
  take(whole(w.weekend), 'giu', () => { out.add('day saturday'); out.add('day sunday'); });
  // English months keep their capital, so "you may" and "march in" are not dates
  if (w === L.en) for (const m of t.matchAll(rx(`\\b(?:1(?:st)?(?: of)? (?:${w.months.join('|')})|(?:${w.months.join('|')}) 1(?:st)?(?!\\d))\\b`, 'giu'))) if (m) out.add('date 1');   // a lone 1 is let go below, but not on a date
  for (const [i, m] of w.months.entries()) { const [x, how] = w === L.en ? [m[0].toUpperCase() + m.slice(1), 'gu'] : [m, 'giu']; take(whole(x), how, () => out.add(`month ${MONTH[i]}`)); }
  const units = Object.entries(w.units);
  take(`(?<![\\p{L}\\d])(${NUM})(?:\\s*(${units.map(([, u]) => u).join('|')})(?!\\p{L}))?`, 'giu', (_, n, u) => {
    const k = u && units.find(([, x]) => rx(`^(?:${x})$`, 'iu').test(u))[0], v = value(n);
    if (k === 'hour') hours.add(v);
    if (v !== '1') out.add(`number ${v}${k ? ` ${k}` : ''}`);
  });
  return { out, hours };
}
export const read = (text, lang) => [...facts(text, lang).out].sort();
export function check(before, after, lang, words) {
  const a = facts(before, 'en').out, { out: b, hours } = facts(after, lang);
  for (const h of hours) if (lang === 'fr' && a.has(`time ${h}:00`) && !a.has(`number ${h} hour`)) { b.delete(`number ${h} hour`); b.add(`time ${h}:00`); }   // "à 14 heures"
  const lost = [...a].filter((x) => !b.has(x)), added = [...b].filter((x) => !a.has(x));
  for (const p of list(words)) {
    const [from, to] = list(p).map(str), has = (t, w) => rx(whole(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), 'iu').test(str(t));
    if (from && to && has(before, from) && !has(after, to)) lost.push(`word ${to}`);
  }
  return { ok: str(after).trim() !== '' && lost.length === 0 && added.length === 0, lost: lost.sort(), added: added.sort() };
}
const RULE = {   // each is one fact however it is worded: "shall not exceed", "capped at", "no more than" and "within" are all a ceiling
  'at least': /\b(?:at least|not less than|no less than|not fewer than|no fewer than|a minimum of|or more)\b/giu,
  'at most': /\b(?:(?:shall|must|may|can|will|does|do|is|are)?\s?(?:not|never) (?:to )?(?:exceed|be more than|go (?:over|above))|cannot (?:exceed|be more than|go (?:over|above))|can['’]t (?:exceed|be more than|go (?:over|above))|not more than|no more than|up to(?! and including| the (?:date|end|day|time))|at most|(?:a )?maximum(?: of)?|cap(?:ped)?(?: at| of)?|limited to|limit of|within|no later than|not later than)\b/giu,
  'more than': /\b(?:more than|exceed(?:s|ing)?|over(?= [£$€\d]))\b/giu,
  'less than': /\b(?:less than|fewer than|under(?= [£$€\d]))\b/giu,
};
const OFTEN = /(?:\b(?:an?|each|every|per|any)\s+(?:(?:calendar|full|whole|working|academic|financial|single|given)\s+)?|\/)(hour|day|night|week|month|year)\b(?!\s*['’]|s)|\b(hourly|daily|nightly|weekly|monthly|yearly|annual|annually|per annum)\b/giu;
const EACH = { hourly: 'hour', daily: 'day', nightly: 'night', weekly: 'week', monthly: 'month', yearly: 'year', annual: 'year', annually: 'year', 'per annum': 'year' };
const IF = /\b(?:if|unless|exceptions?|until|provided(?: that)?|except|once(?! (?:an?|every|per|in) )|when|where|only (?:if|when|with)|without|as long as|subject to)\b/iu;
export function law(text, parties, you) {
  let t = str(text).normalize('NFC').replace(/['’]s\b/gu, ' ').replace(/\bMay\b(?! (?:I|we|you|the|not)\b)/gu, ' ¦ '); const out = new Set(), who = list(parties).map(str).filter(Boolean), y = str(you).toLowerCase();
  for (const [sign, words] of [['>=', 'at least'], ['≥', 'at least'], ['<=', 'at most'], ['≤', 'at most'], ['>', 'more than'], ['<', 'less than']]) t = t.replaceAll(sign, ` ${words} `);   // a note says it in a sign
  t = t.replace(/\b(must|shall|will|can|may) ?not ((?:[\p{L}'’-]+ ){1,30}?)(?<!\b(?:go|be) )(more than|over(?= [£$€\d])|exceeding|less than|fewer than)(?= )/giu, (_, _m, does, way) => `must ${does}${/^[lf]/iu.test(way) ? 'at least' : 'at most'}`);   // "must not pay more than" is "must pay at most"
  t = t.replace(/\beven (?:if|when|though|where)\b/giu, () => { out.add('even if'); return ' ¦ '; });
  for (const m of str(text).matchAll(OFTEN)) out.add(`per ${m[1] ? m[1].toLowerCase() : EACH[m[2].toLowerCase()]}`);
  if (/\bown (?:cost|expense)s?\b/iu.test(t)) out.add('own cost');
  if (/\b(?:written|writing|writes?)\b/iu.test(t)) out.add('in writing');
  for (const [k, re] of Object.entries(RULE)) { const cut = t.replace(re, ' ¦ '); if (cut !== t) out.add(k); t = cut; }
  if (IF.test(t)) out.add('condition');
  if (rx(L.en.not, 'iu').test(t.replace(/\bif not\b/giu, ' '))) out.add('not');   // what is left once a ceiling or a floor has been read
  // who must, who may, who must not: the last party named before the word that binds it, in the same sentence
  const names = [...who.map((w) => [w.toLowerCase(), w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')]), ...(y ? [[y, 'you']] : [])], alt = names.map(([, r]) => r).join('|');
  if (alt) for (const part of t.split(/[.;!?]+(?=\s+\p{Lu}|\s*$)|\n+/u)) {
    let last = '', none = false, doer = '';
    for (const m of part.matchAll(rx(`\\b(neither|no)\\s+party\\b|\\b(either|each|both)\\s+part(?:y|ies)\\b|(?<![\\p{L}\\p{N}])(${alt})(?![\\p{L}\\p{N}])|\\b(shall|must|has to|have to|need to|needs to|(?:is|are) required to|may|can(?:not)?|(?:is|are) (?:allowed|entitled) to)\\b(\\s+(?:not|never)\\b|['’]t\\b)?`, 'giu'))) {
      if (m[1]) { last = 'party'; none = true; } else if (m[2]) { last = 'party'; none = false; }
      else if (m[3]) { last = names.find(([, r]) => rx(`^(?:${r})$`, 'iu').test(m[3]))[0]; none = false; }
      else if (last) { if (doer && /(?:,|\b(?:and|but|or))\s+(?:also\s+|then\s+)?$/iu.test(part.slice(0, m.index))) last = doer; else doer = last;   // "may return them to the Donor but must say so": the one who may is the one who must
        const may = /^(?:may|can|cannot|is allowed|are allowed|is entitled|are entitled)/iu.test(m[4]), no = none || Boolean(m[5]) || /^cannot$/iu.test(m[4]); out.add(`${last} ${no ? 'must not' : may ? 'may' : 'must'}`); }
    }
  }
  return [...out].sort();
}
// whose: who has to agree, and whose liability it is. A pronoun is left alone, so this is compared only when both sides name someone
function whose(text, parties, you) {
  const t = str(text).replace(/['’]s\b/gu, ' ').replace(/\byour\b/giu, ' you '), y = str(you).toLowerCase(), names = [...list(parties).map(str).filter(Boolean).map((w) => [w.toLowerCase(), w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')]), ...(y ? [[y, 'you']] : [])], agree = new Set(), liable = new Set();
  for (const [who, w] of names) {
    if (rx(`${whole(w)}\\s+(?:(?:has|have|first|must|prior|express|written|in|writing)\\s+)*(?:agree|consent|approv|permission)|(?:consent|approval|agreement|permission) (?:of|from) (?:the )?${whole(w)}`, 'iu').test(t)) agree.add(`${who} agrees`);
    if (rx(`${whole(w)}\\s+(?:total |whole |full |overall )?liability|liability of (?:the )?${whole(w)}`, 'iu').test(t)) liable.add(`${who} liability`);
  }
  return [agree, liable];
}
const EARLY = /\b(?:before|prior to|until|till|no later than|not later than|by(?= (?:the end|midnight|noon|midday|\d|(?:January|February|March|April|May|June|July|August|September|October|November|December)\b)))\b/u, LATE = /\b(?:after|following|once(?! (?:an?|every|per|in) )|from(?= \d))\b/u, DURING = /\b(?:during|while|throughout|as long as)\b/u;
const TURNS = [[/\b(?:except|unless)\b/iu, /\bonly (?:applies|when|if|where|in)\b|\bapplies only\b/iu, 'unless', 'only if'], [EARLY, LATE, 'before', 'after'], [DURING, LATE, 'during', 'after'], [DURING, EARLY, 'during', 'before'], [/\babove\b/u, /\bbelow\b/u, 'above', 'below'], [/\bincluding\b/u, /\bexcluding\b/u, 'including', 'excluding']];   // one said as the other turns the clause round
const LOOSE = /\b(?:notice|any|each|every|before|after|until|whoever|who)\b/iu;   // these already carry an "if": "on two days' notice" is "if it gives two days' notice"
const DONE = new Map();
export function clause(before, after, parties, you) {   // the same question has the same answer, so it is worked out once
  const k = JSON.stringify([str(before), str(after), list(parties).map(str), str(you)]);
  if (!DONE.has(k)) DONE.set(k, weigh(before, after, parties, you));
  const r = DONE.get(k); return { ...r, lost: [...r.lost], added: [...r.added] };
}
// owns: whose thing it is. "the Agency's records" may not come back as "your records" when the client is the Hospital
const OWNED = /^\s+((?:[\p{L}-]+\s+){0,2}[\p{L}-]+)/u, SMALL = /^(?:the|a|an|and|or|to|of|for|in|on|at|by|with|from|as|is|are|if|own|prior|written|must|may|not|no|any|all|first|under|within|before|after|without|unless|except|when|where|which|that|who|will|can|only)$/iu;
function owns(text, parties, you) {
  const t = str(text), out = new Map(), y = str(you).toLowerCase(), add = (who, w) => { const k = w.toLowerCase().replace(/s$/u, ''); if (!out.has(k)) out.set(k, new Set()); out.get(k).add(who); };
  const names = [...list(parties).map(str).filter(Boolean).map((w) => [w.toLowerCase(), `${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['’]s?`]), ...(y ? [[y, 'your']] : [])];
  for (const [who, w] of names) for (const m of t.matchAll(rx(`(?<![\\p{L}\\p{N}])${w}(?![\\p{L}\\p{N}])`, 'giu'))) for (const x of (OWNED.exec(t.slice(m.index + m[0].length))?.[1] || '').split(/\s+/u)) { if (!x || SMALL.test(x)) break; add(who, x); }
  return out;
}
// words that weigh: leave one out, or put one in, and the clause is wider or narrower. Each with the ways a person says it
const NOW = 'immediate(?:ly)?|at once|straight ?away|right away|forthwith';
const WEIGHT = [
  ['immediately', rx(`\\b(?:${NOW})\\b`, 'iu'), rx(`\\b(?:${NOW}|without (?:any )?delay|promptly|now)\\b`, 'iu')],
  ['mutual', /\bmutual(?:ly)?\b/iu, /\b(?:mutual(?:ly)?|both|each other|together|jointly)\b/iu],
  ['original', /\boriginal (?!agreement|contract)/iu, /\b(?:original(?:ly)?|unopened|as new|unused)\b/iu],
  ['in full', /\bin full\b|\bfully\b|\bfull (?:refund|amount|price)\b/iu, /\b(?:full|fully|whole|entire(?:ly)?|all|total|complete(?:ly)?)\b/iu],
  ['reasonable', /reasonabl/iu, /reasonabl|\b(?:fair|fairly|good reason|proper|properly)\b/iu],
  ['elsewhere', /\belsewhere\b/iu, /\b(?:elsewhere|anywhere|other|another|outside)\b/iu],
  ['accepting', /\baccept/iu, /\b(?:accept|agree|approv)/iu],
  ['signing', /\bsign(?:s|ed|ing|ature)?\b/iu, /\bsign(?:s|ed|ing|ature)?\b/iu],
  ['replacing', /\breplace/iu, /\b(?:replace|swap|new)/iu],
  ['in any one period', /\bin any (?:\p{L}+ )?(?:day|week|month|year)\b/iu, /\b(?:any|each|every|a|an|one|per|given|single)[\s-]+(?:[\p{L}\d]+[\s-]+)?(?:day|week|month|year)s?\b|\b(?:dai|week|month|year|annual)ly\b/iu],
  ['exclusive', /\bexclusive(?:ly)?\b/iu, /\b(?:exclusive(?:ly)?|only|sole(?:ly)?)\b/iu],
];
const ASKS = /\b(?:may|can) (?:ask|request|apply)\b/iu, ASKED = /\b(?:ask|request|appl(?:y|ies)|require)/iu, CHOICE = /\b(?:discretion|choose|chooses|decide|decides|choice)\b/iu;
// which ones: "activities that compete with the Charity" may not come back as "activities". What is lost is the first words of it
const WHICH = /(?<!\b(?:provided|ensure|ensures|so|sure) )\b(?:that|which|who)\s+((?:[\p{L}\d'’-]+\s*){1,5})/giu, FILL = /^(?:\p{L}{1,2}|\d+|the|are|was|were|has|have|had|been|its|such|may|must|shall|will|would|could|not|does|did|can|party|any|all|this|these|those|for|each|other|you|your|with|and|from|they|their|required|exceed|exceeds|additional|more|less|than)$/u;
const KEPT = /(?<!\b(?:be|been|being|is|are|was|were|has|have|had|not|must|may|shall) )\b(\p{L}{3,}ed)\s+(?:within|before|after)\b/giu;   // "any unit reported within twenty-one days"
const GIVES = /\b(?:shall|must|may|will)(?: not)? (?:give|send|supply|show)\s+((?:[\p{L}\d’'-]+\s*){1,5})/giu;   // what is handed over
const CLOCK = /\bwithin\s+(?:[\p{L}\d-]+\s+){1,4}?(?:hours?|days?|weeks?|months?|years?)\s+(?:of|after|from)\b/iu, STARTS = /\b(?:hours?|days?|weeks?|months?|years?)['’]?\s+(?:of|after|from|following|before|once|when)\b|\b(?:when|once|after|if|from)\b/iu;
const ON = /\bon (?:the )?(\d{1,2})(?:st|nd|rd|th)?(?: of)? ?(\p{Lu}\p{L}+)/gu;
const root = (w) => w.replace(/(?:ations?|ments?|ions?|ings?|ied|ies|ed|es|er|al|s|e|y)$/u, '').slice(0, 5), plain = (t) => t.toLowerCase().match(/[\p{L}\d]+/gu) || [];
function which(x, z, parties) {
  const there = new Set(plain(z).map(root)), who = list(parties).map((p) => str(p).toLowerCase());
  return [WHICH, KEPT, GIVES].flatMap((r) => [...x.matchAll(r)]).filter((m) => { const w = plain(m[1]).filter((y) => !FILL.test(y) && !who.includes(y)).map(root); return Boolean(w.length) && w.every((y) => !there.has(y)); }).map((m) => m[0].trim());
}
function weigh(before, after, parties, you) {
  const c = check(before, after, 'en'), a = law(before, parties, you), b = law(after, parties, you);
  const read = (x) => x !== 'not', lost = [...c.lost.filter(read), ...a.filter((x) => !b.includes(x))], added = [...c.added.filter(read), ...b.filter((x) => !a.includes(x))];   // law reads "not" better than read does
  const x = str(before).replace(/[.]?\s*$/u, ''), z = str(after), gone = (re, inv, name) => { if (re.test(x) && !inv.test(x) && inv.test(z) && !re.test(z)) lost.push(name); };
  for (const [p, q, pn, qn] of TURNS) { gone(p, q, pn); gone(q, p, qn); }
  const side = (t) => new Map([...t.matchAll(/\b(before|by|until|till|no later than|after|from)\s+(\d{1,2}(?:[:.]\d{2})?)\s*([ap])\.?m/giu)].map((m) => [`${m[2]}${m[3]}`.toLowerCase(), /^(?:after|from)$/iu.test(m[1])])), then = side(z);
  for (const [time, late] of side(x)) if (then.has(time) && then.get(time) !== late) lost.push(late ? 'after' : 'before');
  whose(before, parties, you).forEach((w, k) => { const v = whose(after, parties, you)[k]; if (w.size && v.size) { lost.push(...[...w].filter((f) => !v.has(f))); added.push(...[...v].filter((f) => !w.has(f))); } });
  const had = owns(before, parties, you), has = owns(after, parties, you);
  for (const [w, who] of had) if (!/^(?:consent|approval|agreement|permission|liability)$/u.test(w) && has.has(w) && ![...who].some((p) => has.get(w).has(p))) { lost.push(`${[...who][0]}’s ${w}`); added.push(`${[...has.get(w)][0]}’s ${w}`); }
  for (const [name, said, ways] of WEIGHT) if (said.test(x) && !ways.test(z)) lost.push(name);
  if (/\bshould\b/iu.test(z) && !/\bshould\b/iu.test(x)) added.push('should');   // weaker than must
  if (CHOICE.test(z) && !CHOICE.test(x)) added.push('choice');
  if (ASKS.test(z) && !ASKED.test(x)) added.push('asking first');
  if (lost.length === 0 && CLOCK.test(x) && !STARTS.test(z)) lost.push('when the time starts');
  for (const [, d, m] of x.matchAll(ON)) if (rx(`\\b(?:by|before|until|after|from) (?:the )?(?:${d}(?:st|nd|rd|th)?(?: of)? ${m}|${m} ${d})\\b`, 'iu').test(z)) lost.push('on that day');
  lost.push(...which(x, z, parties));
  if (/\bwithout\b/iu.test(`${x} ${z}`)) for (const l of [lost, added]) if (l.includes('not')) l.splice(l.indexOf('not'), 1);   // "without notice" is "with no notice"
  if (added.includes('condition') && LOOSE.test(str(before))) added.splice(added.indexOf('condition'), 1);
  const seen = new Set([...[...facts(before, 'en').out].filter(read), ...a]).size;
  return { ok: str(after).trim() !== '' && seen > 0 && lost.length === 0 && added.length === 0, seen, lost: lost.sort(), added: added.sort() };
}
export function split(text) {
  return str(text).split(/\n+|(?<=[.!?]["')\]]?)\s+(?=["'(\[]?[\p{Lu}\d£$€])/u).map((s) => s.trim()).filter(Boolean);
}
export default { split, read, check, law, clause };

// jobs.mjs: the jobs on the shelf, and whether an answer really is one. The same notes go in for every job. The prompt never names
// the job: the file alone decides it.
//   JOBS                       → { reply, complaint, board, todo, text }: what each is called, who reads it, and whether it may see the private notes
//   lines(text)                → the notes as separate facts
//   source(job, notes)         → the facts this job is given. A job for a customer is never given the private ones
//   ask(job, notes)            → the words the AI is given
//   need(job, notes)           → the facts whose figures must all arrive
//   shaped(job, text, notes)   → { ok, why }   is it that kind of thing? Mechanical, no opinion
//   judge(job, notes, text, stock) → { ok, why, lit, shape, left }    left = facts of the notes it does not mention
//   fence(job, notes, stock)   → every word the AI is able to write for this job
//   nudge(job, notes) / remind(job, notes, text, stock) → what weighs more while it writes, and what it is told before another try
//   dress(job, notes, text)    → the answer as it goes out: the greeting and the name are put on by rule, not by the AI
// notes = { them: 'Mrs Patel', us: 'Harbour Home', facts: 'one to a line', inside: 'for us only, one to a line' }. Pure and total.
import { read, split } from './facts.mjs';
import { weigh, root, near, content, acts, SAME, SMALL, ODD } from './truth.mjs';
const str = (x) => (typeof x === 'string' ? x : ''), count = (t) => (str(t).match(/[\p{L}\p{N}£$€%][\p{L}\p{N}£$€%.,'’-]*/gu) || []).length;
export const JOBS = {
  reply: { title: 'Customer reply', to: 'the customer', inside: false },
  complaint: { title: 'Complaint answer', to: 'the customer', inside: false },
  text: { title: 'Text message', to: 'the customer', inside: false },
  board: { title: 'Board summary', to: 'the board', inside: true },
  todo: { title: 'To-do list', to: 'the team', inside: true },
};
export const LABELS = ['What happened:', 'Money:', 'Next:'];
const knows = (job) => Object.hasOwn(JOBS, str(job)), f = (n, k) => str(n?.[k]).trim();
export const lines = (text) => str(text).split(/\n+/).map((l) => l.replace(/^\s*[-•*]\s*/u, '').trim()).filter(Boolean);
export const source = (job, n) => (knows(job) ? [...lines(n?.facts), ...(JOBS[job].inside ? lines(n?.inside) : [])].join('\n') : '');
export function ask(job, n) {
  const list = (x) => lines(x).map((l) => `- ${l}`).join('\n'), hid = knows(job) && JOBS[job].inside && lines(n?.inside).length;
  return `Customer: ${f(n, 'them') || 'not named'}\nWe are: ${f(n, 'us') || 'not named'}\nFacts:\n${list(n?.facts)}${hid ? `\nFor us only:\n${list(n?.inside)}` : ''}`;
}
const AHEAD = /\b(?:will|must|needs? to|has to|have to|can|cannot|may|should|is to|are to)\b|['’]ll\b/u, TASK = /\b(?:will|must|needs? to|has to|have to|is to|are to)\b(?! (?:(?:not|cost|be (?:able|available|ready|open|closed|free|back|on|at|in|out|off|the|an?))\b|be [£$€]?\d))|['’]ll\b/u, NONE = /\b(?:does not|do not|doesn['’]t|don['’]t) (?:need|have) to\b/iu;   // small letters only: May is a month
const NUMBERED = /\b(?:order|invoice|booking|reference|ref|account|ticket|job|policy|room|table|case)(?: (?:number|no\.?))? #?[A-Z]*-?\d[\d-]*/giu;   // a short job may leave out which order it was
const theirs = (s, n) => { const who = /^(?:(?:Mr|Mrs|Ms|Miss|Dr)\.? )?(\p{Lu}\p{L}*)(?: \p{Lu}\p{L}+)? (?:will|must|needs?|has|have)\b(?! (?:receive|get|be \p{L}+ed)\b)/u.exec(s.trim()); return Boolean(who) && (/^(?:He|She|They|You)$/u.test(who[1]) || f(n, 'them').split(' ').includes(who[1])); };   // what the customer will do is not a job for the team
const OURS = /^(?:We|I)\b|^\p{Lu}\p{L}+(?: \p{Lu}\p{L}+)? (?:will|must|needs? to|has to)\b|\bbe (?:\p{L}+ed|done|sent|made|paid|taken|given|sold|told|put|brought|bought|found|rebuilt)\b/u;   // somebody here does it, or it has to be done
const HAPPENS = /^(?:The|This|That|These|It|Your|Our|His|Her|Their|An?)\b.*?\bwill (?:\p{L}+ly )?(?:arrive|appear|affect|resume|start|begin|end|last|increase|rise|happen|expire|include)\b/u;   // nobody has to do it: the boat arrives
const PRICED = /,? (?:which|and (?:it|this|that)) will cost\b[^.;]*/gu;   // what a job costs is not a job
export function need(job, n) {
  const all = split(source(job, n)).map((s) => (job === 'reply' || job === 'complaint' ? s : s.replace(NUMBERED, '')));
  if (job === 'todo') return all.map((s) => s.replace(PRICED, '')).filter((s) => TASK.test(s) && !NONE.test(s) && !HAPPENS.test(s.trim()) && !theirs(s, n)).join('\n');
  if (job === 'text') return all.filter((s) => AHEAD.test(s)).join('\n');
  return all.join('\n');
}
const you = /\b(?:you|your|yours)\b/iu, we = /\b(?:we|us|our|i|my)\b/iu, sorry = /\b(?:sorry|apolog\p{L}+)\b/iu, short = /\p{L}['’](?:ll|re|ve|m|d|t)\b/iu;
const named = (t, n) => { const w = new Set(t.match(/\p{L}+/gu)); return (f(n, 'them').match(/\p{Lu}\p{L}{2,}/gu) || []).some((x) => w.has(x)); };   // the customer's own name, in words meant for them
// other: do the notes speak of anybody but the customer? If not, their "she" is the customer, and in words to a customer there is no "she"
const STAFF = /\b(?:engineer|driver|technician|fitter|plumber|colleague|manager|assistant|instructor|nurse|dentist|doctor|teacher|cleaner|courier|guide|member|electrician|builder|receptionist|vet|chef|adviser|advisor|mechanic|gardener|carer|trainer|stylist|clerk|agent)\b/iu, NOBODY = /^(?:Please|Order|Booking|Invoice|Mr|Mrs|Ms|Miss|Dr|(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day|January|February|March|April|May|June|July|August|September|October|November|December)$/u;
const other = (n) => { const own = `${f(n, 'them')} ${f(n, 'us')}`; return STAFF.test(f(n, 'facts')) || (f(n, 'facts').match(/\b\p{Lu}\p{Ll}+\b/gu) || []).some((w) => !NOBODY.test(w) && !SMALL.has(w.toLowerCase()) && !own.includes(w)); };
const callsThem = (n) => f(n, 'them').split(/\s+/).filter((w) => /^\p{Lu}\p{L}{2,}$/u.test(w) && !/^(?:Mrs|Miss)$/u.test(w) && !f(n, 'us').includes(w));
const SHE = /\b(?:she|he|her|hers|his|him)\b/iu;
const about = (t, n) => callsThem(n).some((w) => new RegExp(`(?<!\\b(?:[Hh]i|[Hh]ello|[Dd]ear|[Tt]hanks|[Tt]hank you|[Ss]orry)\\s(?:(?:Mr|Mrs|Ms|Miss|Dr|Captain)\\.?\\s)?(?:\\p{Lu}\\p{L}+\\s)?)\\b${w}\\b(?!\\s?[,.!])`, 'u').test(t)) || (!other(n) && SHE.test(t));
// tidy: a line that says again what a line above it says, for the same person, is dropped
export function tidy(job, text) {
  const t = str(text).trim(); if (job !== 'todo') return t;
  const kept = []; for (const x of t.split(/\n+/)) { const who = x.split(':')[0].trim(), w = content(x.slice(x.indexOf(':') + 1)).map((y) => y.root); if (!w.length || !kept.some((k) => k.who === who && w.every((a) => k.w.includes(a)) && read(x, 'en').every((q) => k.f.includes(q)))) kept.push({ x, who, w, f: read(x, 'en') }); }
  return kept.map((k) => k.x).join('\n');
}
export function shaped(job, text, n) {
  const t = str(text).trim(), rows = t.split(/\n+/).map((x) => x.trim()).filter(Boolean), no = (why) => ({ ok: false, why }), yes = { ok: true, why: '' };
  if (!knows(job)) return no('no such job');
  if (!t) return no('nothing was written');
  if (/(?!\p{Script=Latin})\p{L}/u.test(t)) return no('it slipped into another alphabet');
  const listed = rows.filter((x) => /^[-•*\d]/u.test(x)).length, said = split(t);
  if (!JOBS[job].inside) {
    if (listed || rows.some((x) => LABELS.some((l) => x.startsWith(l)))) return no('this is a list');
    if (/\b(?:the customer|dear|regards|sincerely)\b/iu.test(t)) return no('it writes about the customer, or signs off by itself');
    if (!you.test(t) && (!we.test(t) || named(t, n))) return no('it does not speak from us to you');
    if (about(t, n)) return no('it speaks about the customer, not to them');
    if (!/[.!?]$/u.test(t)) return no('the last sentence is not finished');
    if (job === 'text') return rows.length === 1 && t.length <= 160 ? yes : no('a text message is 160 letters at most');
    if (said.length < 2 || count(t) > 110) return no('it is too short or too long');
    if (job === 'reply') return /\bthank/iu.test(said[0]) ? yes : no('a reply opens with thanks');
    if (!sorry.test(said[0])) return no('a complaint answer opens with sorry');
    return short.test(t) || /!/u.test(t) ? no('a complaint answer uses no short forms') : yes;
  }
  if (you.test(t)) return no('it speaks to the customer');
  if (job === 'board') return rows.length === 3 && rows.every((x, i) => x.startsWith(LABELS[i]) && count(x) > count(LABELS[i])) ? (count(t) <= 70 ? yes : no('it is too long for a board')) : no('a board summary is three lines: what happened, money, next');
  const team = source(job, n).toLowerCase();
  return rows.length <= 6 && rows.every((x) => { const m = /^- (\p{Lu}[\p{L} .'’-]{0,30}): \p{L}/u.exec(x); return m && (m[1] === 'We' || team.includes(m[1].toLowerCase())); }) ? yes : no('each line is a name, then one thing to do');
}
// undone: the jobs in the notes that no line of the list does. A line does a job when it has half of the words that say what is to be done
export function undone(n, text) {
  const rows = lines(text).map((x) => content(x).map((w) => w.root));
  return split(need('todo', n)).filter((s) => OURS.test(s.trim())).filter((s) => { const w = [...new Set(content(s.slice(s.search(TASK)).replace(TASK, '')).map((x) => x.root))]; return w.length > 0 && !rows.some((r) => w.filter((a) => r.some((b) => near(a, b))).length * 2 >= w.length); });
}
const MONEY = /[£$€]|\b(?:refund|credit|cost|pay|paid|charge|price|bill|invoice|free|discount|voucher|money|owe|deposit|fee)/iu;   // "Money: None." is true only when the notes have none
export function judge(job, n, text, stock) {
  const shape = shaped(job, text, n), src = source(job, n), body = job === 'board' ? (MONEY.test(src) ? str(text) : str(text).replace(/^Money: None\.$/mu, '')).replace(/^(?:What happened|Money|Next):/gmu, '') : str(text);
  const w = weigh({ source: src, text: body, stock, need: need(job, n), keepsNot: !JOBS[str(job)]?.inside, us: f(n, 'us'), them: f(n, 'them'), she: other(n) ? '' : 'them' }), got = read(text, 'en');
  const miss = job === 'todo' ? undone(n, text) : [];
  if (job === 'todo') {   // a job with a name on it is that person's, and what the customer is asked to do is not ours
    const did = acts(src, f(n, 'us'), f(n, 'them')), asked = [...src.matchAll(/\bPlease (\p{L}+)/gu)].map((m) => root(m[1]));
    for (const a of acts(str(text), f(n, 'us'), f(n, 'them'))) if (a.who === 'us') { const same = did.filter((d) => near(d.root, a.root)); if (same.length ? same.every((d) => d.who && d.who !== 'us') : asked.includes(a.root)) { const y = `who: ${a.word}`; if (!w.why.includes(y)) w.why.push(y); w.ok = false; } }
  }
  const back = job === 'board' ? strangeAt(str(text), body, w.lit) : w.lit;
  return { ok: shape.ok && w.ok && !miss.length, why: [...(shape.ok ? [] : [shape.why]), ...w.why, ...miss.map((s) => `not on the list: ${s}`)], lit: back, shape: shape.ok, left: read(src, 'en').filter((x) => x !== 'not' && !got.includes(x)) };
}
function strangeAt(text, body, lit) {   // the labels were taken off to be read, so the places are moved back
  let at = 0; return lit.map(([a, b]) => { const w = body.slice(a, b), k = text.indexOf(w, at); at = k + w.length; return [k, k + w.length]; });
}
// fence: the only words the AI can write for this job: those of the notes, in any form, the job's own list, and the small ones
export function fence(job, n, stock) {
  const seen = new Set(), put = (w) => { for (const x of [w, w.charAt(0).toUpperCase() + w.slice(1)]) seen.add(x); };
  const forms = (w) => { const b = w.toLowerCase(), e = b.replace(/e$/u, ''), y = b.replace(/y$/u, 'i'); return [w, b, `${b}s`, `${b}d`, `${e}ed`, `${e}ing`, `${y}es`, `${y}ed`, b.replace(/(?:ing|ed|s)$/u, ''), b.replace(/(?:ing|ed|es|d)$/u, ''), b.replace(/(?:ing|ed)$/u, 'e'), b.replace(/ie[sd]$/u, 'y')]; };
  const src = `${source(job, n)} ${f(n, 'us')} ${f(n, 'them')}`, outside = Boolean(JOBS[String(job)]) && !JOBS[job].inside, SHES = ['she', 'he', 'her', 'hers', 'his', 'him'], alone = outside && !other(n), shut = outside ? [...callsThem(n), ...(alone ? SHES.flatMap((w) => [w, w.charAt(0).toUpperCase() + w.slice(1)]) : [])] : [], words = (src.match(/\p{L}[\p{L}'’-]*/gu) || []).filter((w) => !shut.includes(w.replace(/['’].*$/u, ''))), roots = new Set(words.map(root));
  for (const w of [...words, ...(Array.isArray(stock) ? stock : [])]) forms(w).forEach(put);
  for (const g of SAME) if (g.split(' ').some((w) => roots.has(root(w)))) g.split(' ').flatMap(forms).forEach(put);
  for (const [past, w] of Object.entries(ODD)) if (roots.has(root(w))) put(past);
  for (const w of [...SMALL, "don't", "we're", "we'll", "we've", "you'll", "you're", "it's", "I'm"]) put(w);
  for (const x of src.match(/(?<=\d)-\p{L}+/gu) || []) seen.add(x);   // "a 2-hour visit" is written with its own dash
  if (job === 'board') LABELS.forEach((l) => l.replace(':', '').split(' ').forEach(put));
  if (alone) for (const w of shut) seen.delete(w);   // to a customer it can only say "you"
  return [...seen].filter((w) => w.length > 0).concat([...new Set(src.match(/[^\p{L}\s]/gu) || [])], ['.', ',', "'", '’', "'s", '’s', ...(job === 'board' || job === 'todo' ? ['-', ':', '\n', '.\n'] : [])]);
}
// nudge: the words that matter most, which weigh a little more until each has been said once
export const nudge = (job, n) => ({ own: need(job, n).replace(/\n/g, ' '), bones: (need(job, n).match(/[£$€]?\d[\d.,:]*%?(?:am|pm)?|\b\p{Lu}\p{L}+/gu) || []).join(' ') });
// remind: what it is told before it tries again
export function remind(job, n, text, stock) {
  const j = judge(job, n, text, stock), t = str(text), odd = j.lit.map(([a, b]) => t.slice(a, b)), lost = split(need(job, n)).filter((s) => { const got = read(t, 'en'); return read(s, 'en').some((x) => x !== 'not' && !got.includes(x)) || (job === 'todo' && undone(n, t).includes(s)); });
  return [lost.length ? `Keep these in: ${lost.join(' ')}` : '', odd.length ? `Leave out: ${[...new Set(odd)].join(', ')}.` : ''].filter(Boolean).join('\n');
}
// carry: a list that is right but stopped early is not written again. The next line is started with the name the notes give, and the AI carries on.
// A reply that missed is written again from its first words, "Thank you for", and told what it lost
const DOER = /^(?!(?:We|It|This|That|There)\b)(\p{Lu}\p{L}+(?: \p{Lu}\p{L}+)?) (?:will|must|needs? to|has to)\b/u;
export function carry(job, n, text, stock) {
  if (job === 'reply') { const said = remind(job, n, text, stock); return judge(job, n, text, stock).ok ? null : { begun: 'Thank you for', own: '', told: said }; }
  if (job !== 'todo') return null;
  const j = judge(job, n, text, stock), t = str(text).trim(), left = undone(n, t); if (!j.shape || !left.length || !j.why.every((w) => /^(?:lost|not on the list)/u.test(w))) return null;
  const who = DOER.exec(left[0].trim()), name = who && !who[1].split(' ').some((x) => f(n, 'them').split(' ').includes(x)) ? who[1] : 'We';
  return { begun: `${tidy(job, t)}\n- ${name}:`, own: left[0].trim() };
}
export function dress(job, n, text) {
  const t = str(text).trim(), them = f(n, 'them'), us = f(n, 'us');
  return job === 'reply' || job === 'complaint' ? `Dear ${them || 'customer'},\n\n${t}\n\n${job === 'reply' ? 'Kind regards' : 'Yours sincerely'},\n${us}`.trim() : t;
}
export default { JOBS, LABELS, lines, source, ask, need, shaped, undone, judge, fence, nudge, remind, carry, tidy, dress };

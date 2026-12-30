// cart.mjs: a job as a file. The skill file that moves the AI's mind to the job, and the job's own word list, checked as one.
//   pack({ job, words, skill })   → { ok, file } | { ok: false, why }     skill = a file from src/skill.mjs
//   open(input)                   → { ok, job, title, words, skill } | { ok: false, why }    input = the file, or its text
//   plainly(why)                  → a checker's reason the way a person says it
//   record({ notes, answers, brain, at }) → the record of a morning's work: what was typed, what came out, and what the checker said of each
//   recheck(doc, stock)           → { ok, why, n, marked }   run every check again from the record alone. marked = answers it warns about
// A file that does not check out is refused with the reason, never half loaded. Pure and total.
import { unpack } from './skill.mjs';
import { JOBS, judge } from './jobs.mjs';
import { name } from './release.mjs';
export const VERSION = 'fallstate-job/1';
const no = (why) => ({ ok: false, why }), obj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const word = (w) => typeof w === 'string' && /^\p{L}[\p{L}'’-]{0,30}$/u.test(w);
export function check(f) {   // FNV-1a: it catches damage, it is not a signature
  let h = 0x811c9dc5;
  for (const c of [f.v, f.job, f.words.join(' '), f.skill.check].join('\n')) h = Math.imul(h ^ c.codePointAt(0), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0');
}
export function pack({ job, words, skill } = {}) {
  const f = { v: VERSION, job, words, skill }, bad = wrong(f); if (bad) return no(bad);
  return { ok: true, file: { ...f, check: check(f) } };
}
function wrong(f) {
  if (!Object.hasOwn(JOBS, String(f.job))) return 'it does not say which job it does';
  if (!Array.isArray(f.words) || f.words.length > 400 || !f.words.every(word)) return 'its word list does not read';
  const s = unpack(f.skill); return s.ok ? '' : s.why;
}
export function open(input) {
  let f = input;
  if (typeof f === 'string') { try { f = JSON.parse(f); } catch { return no('this is not a job cartridge'); } }
  if (!obj(f) || f.v !== VERSION) return no('this is not a job cartridge');
  const bad = wrong(f); if (bad) return no(bad);
  if (f.check !== check(f)) return no('the cartridge is damaged: its checksum does not match');
  return { ok: true, job: f.job, title: JOBS[f.job].title, words: f.words, skill: unpack(f.skill) };
}
const text = (x) => (typeof x === 'string' ? x : '');
export function plainly(why) {
  const w = text(why), m = /^(who|when|sure|maybe|added|lost|moved|(?:by|on|after), not (?:by|on|after):?):? (.+)$/u.exec(w);
  if (!m) return w;
  const [, kind, what] = m;
  if (kind === 'who') return `the wrong person does it: “${what}”`;
  if (kind === 'when') return `it mixes up done and still to do: “${what}”`;
  if (kind === 'sure') return `your notes only say it may happen: “${what}”`;
  if (kind === 'maybe') return `your notes say it for certain: “${what}”`;
  if (kind === 'added') return `your notes do not say ${/^“/u.test(what) ? what : name(what)}`;
  const said = /^“/u.test(what) ? what : name(what);
  if (kind === 'lost') return `it leaves out ${said}`;
  if (kind === 'moved') return `it ties ${name(what)} to something else`;
  const [a, b] = kind.replace(':', '').split(', not '); return `it says “${a}” ${name(what)}, and your notes say “${b}”`;
}
export const RECORD = 'fallstate-jobs/1';
const notesOf = (n) => ({ them: text(n?.them), us: text(n?.us), facts: text(n?.facts), inside: text(n?.inside) });
export const record = ({ notes, answers, brain, at } = {}) => ({ v: RECORD, at: text(at), brain: text(brain), notes: notesOf(notes), answers: (Array.isArray(answers) ? answers : []).map((a) => ({ job: text(a?.job), text: text(a?.text), ok: a?.ok === true, by: text(a?.by) })) });
export function recheck(doc, stock) {
  if (!obj(doc) || doc.v !== RECORD || !Array.isArray(doc.answers) || !doc.answers.length) return no('this is not a record from this page');
  for (const a of doc.answers) if (!obj(a) || !Object.hasOwn(JOBS, String(a.job)) || judge(a.job, doc.notes, a.text, obj(stock) ? stock[a.job] : []).ok !== a.ok) return no(`what it says about the ${JOBS[a?.job]?.title.toLowerCase() ?? 'answer'} does not hold`);
  return { ok: true, why: '', n: doc.answers.length, marked: doc.answers.filter((a) => !a.ok).length };
}
export default { VERSION, RECORD, check, pack, open, plainly, record, recheck };

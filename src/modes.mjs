// modes.mjs: the three ways a law firm says one clause, and whether an answer really is in that way. Mechanical, no opinion:
//   letter  to the client: calls the client "you" when the clause names them, whole sentences, no list, no old legal words
//   note    to the partner: a list of one to four lines, never "you", shorter than the clause, no old legal words
//   plain   for anyone: sentences of 25 words at most, no list, never "you" unless the clause says it, no old legal words
//   said(mode, before, after, you) → { ok, why }     why is '' or the first rule it breaks
//   ask(clause, you)               → the words the brain is given, the same for every mode: the file alone decides the mode
//   clauses(text)                  → [{ cite, text }] one clause to a line; "2.2 The Customer shall pay" is cited as clause 2.2
//   parties(text)                  → who the clause is between, as far as its capitals show: ['Supplier', 'Customer']. A person can correct it
// Pure and total.
const str = (x) => (typeof x === 'string' ? x : '');
export const MODES = ['letter', 'note', 'plain'];
export const OLD = /\b(?:shall|hereby|herein\w*|hereto|hereof|hereunder|thereof|thereto|therein|thereunder|thereafter|whereas|whereby|pursuant|notwithstanding|aforesaid|aforementioned|forthwith|deemed|prior to|in respect of|in accordance with|save (?:that|for|where|as))\b/iu;
const words = (t) => str(t).match(/[\p{L}\p{N}£$€%][\p{L}\p{N}£$€%.,'’-]*/gu) || [], you = /\b(?:you|your|yours)\b/iu;
export function said(mode, before, after, client) {
  const a = str(after).trim(), b = str(before), lines = a.split(/\n+/).map((x) => x.trim()).filter(Boolean), no = (why) => ({ ok: false, why });
  if (!MODES.includes(mode)) return no('no such mode');
  if (!a) return no('nothing was written');
  if (/(?!\p{Script=Latin})\p{L}/u.test(a) && !/(?!\p{Script=Latin})\p{L}/u.test(b)) return no('it slipped into another alphabet');
  if (OLD.test(a)) return no('an old legal word is still there');
  if (/\bclients?\b/iu.test(a) && !/\bclients?\b/iu.test(b)) return no('it talks about the client');
  const listed = lines.filter((x) => /^[-•*] /u.test(x)).length;
  if (mode === 'note') {
    if (listed !== lines.length || lines.length > 4) return no('a note is a list of one to four lines');
    if (you.test(a)) return no('a note never says you');
    return words(a).length < words(b).length ? { ok: true, why: '' } : no('a note is shorter than the clause');
  }
  if (listed) return no('this is a list');
  if (!/[.!?]["”’)]?$/u.test(a)) return no('the last sentence is not finished');
  const c = str(client).trim().toLowerCase();
  if (mode === 'letter') {
    if (c && b.toLowerCase().includes(c)) { if (!you.test(a)) return no('the client is not called you'); if (a.toLowerCase().includes(`the ${c}`)) return no('the client is still called by the contract’s name');
      if (/\byou (?:may|must|can|cannot|will)(?: not)? \p{L}+ its\b/iu.test(a)) return no('it says “its” where it means “your”');
      const does = (t, r) => [...t.matchAll(r)].map((x) => x[1].toLowerCase().slice(0, 4)), mine = does(own('letter', b, client), /\byou (?:(?:must|may|have|has|not) )*(\p{L}+)/giu);
      if (does(a, /\b(?:(?:after|before|once|when|until|unless|if) you (?:have )?|you (?:need|have) to )(\p{L}+)/giu).some((v) => !mine.includes(v))) return no('it has the client doing what the clause does not say the client does'); }
    return { ok: true, why: '' };
  }
  if (you.test(a) && !you.test(b)) return no('it speaks to one reader');
  return a.split(/(?<=[.!?])\s+/u).every((x) => words(x).length <= 25) ? { ok: true, why: '' } : no('a sentence is too long');
}
const LABEL = /^(?:(?:clause|paragraph|para)\s+)?(\d+(?:\.\d+)*(?:\([a-z\d]+\))*)[.:)]?\s+(?=["“'(]?(.))/iu;
export const clauses = (text) => str(text).split(/\n+/).map((l) => l.trim()).filter((l) => /\p{L}{2}.*\s/u.test(l)).map((l) => {
  const m = LABEL.exec(l); return m && /\p{Lu}/u.test(m[2]) ? { cite: `clause ${m[1]}`, text: l.slice(m[0].length) } : { cite: '', text: l };   // "1.5 hours is" is no label: a clause starts with a capital
});
const THINGS = new Set('Agreement Contract Schedule Annex Appendix Works Services Service Goods Product Products Property Premises Territory Term Policy Deposit Price Fee Fees Rent Completion Commencement Effective Date Parties Party Trust Fund Bank Court Act Order Regulations Law Project Site Building Equipment Materials Software Licence Lease Notice Invoice Invoices Royalty Royalties Milestone Business United European English High County'.split(' '));
export function parties(text) {
  const t = str(text), found = [...t.matchAll(/\b[Tt]he (\p{Lu}\p{Ll}+)(?!\p{L})/gu)].map((m) => m[1]).filter((w) => !THINGS.has(w)), once = [...new Set(found)];
  const acts = (w) => new RegExp(`\\b${w}\\s+(?:shall|must|may|will|can|has|agrees|undertakes)\\b`, 'u').test(t) ? 0 : 1;   // the ones that act come first
  return once.sort((a, b) => acts(a) - acts(b)).slice(0, 4);
}
// own(mode, clause, client) → the clause in the words the mode wants. While it writes, the AI is nudged towards these words, so it does not invent
const BE = { ha: 'have', i: 'are', wa: 'were', doe: 'do' };
export function own(mode, clause, client) {
  const c = str(client).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), t = str(clause).trim().replace(/\bshall\b/giu, 'must').replace(new RegExp(`\\s*${OLD.source}`, 'giu'), '');
  if (mode !== 'letter' || !c) return t;
  const you = t.replace(new RegExp(`\\bthe (\\p{L}+) of the ${c}\\b`, 'giu'), 'your $1').replace(new RegExp(`\\bthe ${c}['’]s\\b`, 'giu'), 'your').replace(new RegExp(`\\bthe ${c}\\b`, 'giu'), 'you').replace(/\byou (?!always\b|as\b|its\b|this\b)(\p{L}*[^\Ws])s\b/giu, (_, v) => `you ${BE[v] || (/(?:ss|sh|ch|x|o)e$/iu.test(v) ? v.slice(0, -1) : v.replace(/ie$/iu, 'y'))}`);
  return you.replace(/\b(its|it (?:has|is|was))\b/giu, (w, _, at) => { const so = you.slice(0, at); return /\byou\b/iu.test(so) && !/\b[Tt]he \p{Lu}/u.test(so) ? (w.toLowerCase() === 'its' ? 'your' : `you ${{ has: 'have', is: 'are', was: 'were' }[w.slice(3).toLowerCase()]}`) : w; });
}
export const ask = (clause, client) => `${str(clause).trim()}\n\nOur client: ${str(client).trim() ? `the ${str(client).trim()}` : 'not named here'}.`;
export default { MODES, said, clauses, parties, own, ask };

// worth.mjs: what a voice kept in a file saves, from the buyer's own numbers and two measured sizes. It holds no price:
// the only money it knows is what the buyer types in.
//   worth({ voices, questions, tokens, price }, { model, skill })
//     voices     how many manners of answering you run        questions  asked in a day, over all of them
//     tokens     the instructions sent with each question     price      what you pay for a million of them (0: your own machine)
//     model, skill   bytes, measured: the AI's published file and one skill file
//   → { ok, yearTokens, yearMoney, copies, files, times }  or  { ok: false, why }
//   hours({ clauses, write, read, hour })   clauses explained in a week, minutes to write one up and to read one through, and what an
//     hour costs you → { ok, year, money } the hours a year that come back, over 48 working weeks, or { ok: false, why }
// Pure and total.
const count = (x) => (Number.isFinite(x) && x >= 0 && x <= 1e9 ? x : null);

export function worth(use, size) {
  const u = use || {}, z = size || {}, [voices, questions, tokens, price] = [u.voices, u.questions, u.tokens, u.price].map(count), [model, skill] = [z.model, z.skill].map(count);
  if ([voices, questions, tokens, price].includes(null)) return { ok: false, why: 'Every box needs a number, nought or more.' };
  if (!model || !skill) return { ok: false, why: 'The sizes are not on file.' };
  const yearTokens = questions * tokens * 365;
  return { ok: true, yearTokens, yearMoney: (yearTokens / 1e6) * price, copies: voices * model, files: model + voices * skill, times: Math.round(model / skill) };
}
export function hours(use) {
  const u = use || {}, [clauses, write, read, hour] = [u.clauses, u.write, u.read, u.hour].map(count);
  if ([clauses, write, read, hour].includes(null)) return { ok: false, why: 'Every box needs a number, nought or more.' };
  const year = (clauses * Math.max(0, write - read) * 48) / 60;
  return { ok: true, year, money: year * hour };
}
export default { worth, hours };

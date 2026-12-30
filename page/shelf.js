// shelf.js: the shelf of jobs. One AI, one set of notes, and a cartridge for each job. The kernels above are this build's gated
// code, inlined byte for byte. Before the AI is on this machine the page shows what it wrote in the sealed exam, from data/sample-7.json.
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const getJSON = async (p) => { try { const r = await fetch(p); return r.ok ? await r.json() : null; } catch { return null; } };
const hex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
const SEALING = '<span class="tag gd">sealing now</span>', AI = Object.assign(MODEL.BIG, MODEL.LANES), KEY = 'fallstate-approver-1';
const LAW = { letter: ['Client letter', 'the client'], note: ['Partner note', 'the partner'], plain: ['Plain English', 'anyone'] };
const HUES = { reply: '#ffcf6a', complaint: '#ff9d7a', text: '#8fe388', board: '#49e8c8', todo: '#8fb4ff', letter: '#d9a5ff', note: '#d9a5ff', plain: '#d9a5ff' };
const S = { job: 'reply', carts: {}, law: {}, stock: {}, reader: null, sample: null, clauses: [], at: 0, clauseAt: 0, said: {}, brain: null, busy: false, stop: false, live: {}, timed: null, results: null, crystal: null, editing: false };
const isLaw = (j) => Object.hasOwn(LAW, j), title = (j) => (isLaw(j) ? LAW[j][0] : WORK.JOBS[j].title);
const notes = () => ({ them: $('nThem').value.trim(), us: $('nUs').value.trim(), facts: $('nFacts').value.trim(), inside: $('nInside').value.trim() });
const clause = () => ({ text: $('cText').value.trim(), parties: [$('cA').value.trim(), $('cB').value.trim()].filter(Boolean), you: $('cYou').value.trim() });
// what is on the bench now, as one text: an answer belongs to the notes it was written from, and to no others
const bench = (j) => JSON.stringify(isLaw(j) ? clause() : WORK.JOBS[j].inside ? notes() : { ...notes(), inside: '' });
const now = (j) => (S.said[j] && S.said[j].bench === bench(j) ? S.said[j] : null);

function check(j, text) {
  if (!isLaw(j)) { const r = WORK.judge(j, notes(), text, S.stock[j]); return { ok: r.ok, why: r.why.map(CART.plainly), lit: r.lit }; }
  const c = clause(), r = RELEASE.judge(j, c.text, c.parties, c.you, text), x = REDLINE.redline(c.text, text, c.parties, j === 'letter' ? c.you : ''); return { ok: r.ok, why: r.why ? [r.why] : [], lit: r.ok ? [] : x.fresh };
}
// ---- drawing
const lit = (text, marks) => { let at = 0, out = ''; for (const [a, b] of marks) { out += `${esc(text.slice(at, a))}<mark>${esc(text.slice(a, b))}</mark>`; at = b; } return out + esc(text.slice(at)); };
function sheet(j, text, marks) {   // each job looks like the thing it is
  if (j === 'text') return `<span>${lit(text, marks)}</span>`;
  if (j === 'board' || j === 'todo') { let at = 0; return text.split('\n').map((row) => { const from = at; at += row.length + 1; const skip = j === 'todo' ? (row.match(/^\s*-\s*/) || [''])[0].length : 0, m = marks.filter(([a, b]) => a >= from + skip && b <= from + row.length).map(([a, b]) => [a - from - skip, b - from - skip]), body = row.slice(skip), l = j === 'board' && /^([^:]{3,16}):\s*/.exec(body); return j === 'todo' ? `<p><span>${lit(body, m)}</span></p>` : l ? `<div><b>${esc(l[1])}</b>${lit(body.slice(l[0].length), m.map(([a, b]) => [a - l[0].length, b - l[0].length]))}</div>` : `<div>${lit(body, m)}</div>`; }).join(''); }
  if (isLaw(j)) return lit(text, marks);
  const [head, tail] = WORK.dress(j, notes(), '\u0000').split('\u0000'); return esc(head) + lit(text, marks) + esc(tail);
}
// the eight lanes, side by side: what each cartridge wrote, or is writing now
function wall() {
  $('lanes').innerHTML = [...Object.keys(WORK.JOBS), ...Object.keys(LAW)].map((j) => {
    const on = S.live[j], a = on ? null : now(j), r = a && (a.by === 'swap' || a.by === 'held' ? { ok: a.ok, lit: [] } : check(j, a.text)), text = on ? on.text || '…' : a ? a.text : 'Nothing yet.';
    return `<button type="button" class="lane${on ? ' on' : ''}" data-job="${j}" style="--hue:${HUES[j]}"><b>${esc(title(j))}</b><span class="said">${r ? lit(text, r.lit) : esc(text)}</span><i>${on ? `writing${on.n > 1 ? `, try ${on.n}` : ''}` : !a ? 'waiting' : a.by === 'held' ? 'held back' : r.ok ? 'checked' : 'read it first'}</i></button>`;
  }).join('');
}
function draw() {
  const j = S.job, on = S.live[j], a = on ? null : now(j); wall();
  $('shelf').innerHTML = [...Object.keys(WORK.JOBS), ...Object.keys(LAW)].map((k) => { const c = isLaw(k) ? S.law[k] : S.carts[k], r = now(k); return `<button type="button" class="cart" data-job="${k}" aria-pressed="${k === j}" style="--hue:${HUES[k]}"><b>${esc(title(k))}</b><i>${S.live[k] ? 'writing' : r ? (r.ok ? 'done' : 'read it first') : c ? `${(c.bytes / 1024).toFixed(1)} KB` : 'loading'}</i></button>`; }).join('');
  $('slotIn').textContent = title(j); $('slotIn').style.borderColor = HUES[j];
  $('notesBox').hidden = isLaw(j); $('clauseBox').hidden = !isLaw(j);
  const open = !isLaw(j) && WORK.JOBS[j].inside; $('privateBox').className = `private${open ? '' : ' off'}`; $('privateTell').textContent = open ? 'For us only. This job stays inside, so it is given it.' : 'For us only. This job goes to the customer, so it is never given it.';
  const paper = $('paper'); paper.className = `paper ${j === 'text' ? 'text' : j === 'board' ? 'board' : j === 'todo' ? 'todo' : ''}`;
  if (on) { paper.innerHTML = sheet(j, on.text || '…', []); $('stamp').className = 'stamp'; $('stamp').innerHTML = `<b>Writing</b>${on.n > 1 ? ` · try ${on.n}: the last one said something your notes do not` : ''}`; $('heldBox').hidden = true; return; }
  if (!a) { paper.textContent = j === 'text' ? '' : 'Nothing yet.'; if (j === 'text') paper.innerHTML = '<span>Nothing yet.</span>'; $('stamp').className = 'stamp'; $('stamp').textContent = 'Press “Do this job”.'; $('heldBox').hidden = true; if (!S.editing) $('edit').hidden = true; return; }
  const r = a.by === 'swap' || a.by === 'held' ? { ok: a.ok, why: a.why, lit: [] } : check(j, a.text), from = { exam: 'written in the sealed exam', live: 'written on this machine', you: 'your wording', swap: 'your clause, with only the names swapped', held: 'the clause as approved' }[a.by];
  paper.innerHTML = sheet(j, a.text, r.lit); a.ok = r.ok;
  $('stamp').className = `stamp${r.ok ? '' : ' no'}`; $('stamp').innerHTML = r.ok ? `<b>Checked against your ${isLaw(j) ? 'clause' : 'notes'}</b> · ${from}${a.stopped.length ? `, on try ${a.stopped.length + 1}` : ''}` : `<b>Read this before it goes out</b> · ${esc(r.why.slice(0, 3).join('; '))} · ${from}`;
  $('heldBox').hidden = !a.stopped.length; $('held').innerHTML = a.stopped.map((t) => { const c = check(j, t); return `<p>${lit(t, c.lit)}<br><span class="fail">${esc(c.why.slice(0, 2).join('; ') || 'on a second reading it may not say the same thing')}</span></p>`; }).join('');
}
const say = (t, share) => { $('state').textContent = t; $('bar').hidden = share === undefined; $('barIn').style.width = `${Math.round((share || 0) * 100)}%`; };
const tell = (t) => { $('saved').textContent = t; };

// ---- the recorded exam, before the AI is here
function bring(i) {   // one of the exam's sets of notes, with the five answers it got
  const s = S.sample && S.sample.notes[i]; if (!s) return;
  $('nThem').value = s.notes.them; $('nUs').value = s.notes.us; $('nFacts').value = s.notes.facts; $('nInside').value = s.notes.inside;
  for (const [j, a] of Object.entries(s.answers)) S.said[j] = { bench: bench(j), text: a.text, ok: a.ok, why: [], by: 'exam', stopped: a.stopped };
}
function bringClause(i) {
  const s = S.clauses[i]; if (!s) return; const r = s.done.letter.record;
  $('cText').value = s.text; $('cA').value = r.parties[0] || ''; $('cB').value = r.parties[1] || ''; $('cYou').value = r.you;
  for (const m of Object.keys(LAW)) { const o = s.done[m].out; S.said[m] = { bench: bench(m), text: o.text, ok: o.said, why: o.why, by: o.by === 'ai' ? 'exam' : o.by || 'held', stopped: [] }; }
}
function other() { if (S.busy) return; if (isLaw(S.job)) { S.clauseAt = (S.clauseAt + 1) % S.clauses.length; bringClause(S.clauseAt); } else { S.at = (S.at + 1) % S.sample.notes.length; bring(S.at); } close(); draw(); }

// ---- the AI: one, locked, and the cartridge that moves it
async function brain() { if (!S.brain) { const ai = await MODEL.openBrain({ say, bpe: BPE, spec: AI, lanes: LANES }); S.brain = { ...ai, answer: ai.ask }; } return S.brain; }   // every answer is asked for in a lane
function working(on) { S.busy = on; for (const id of ['run', 'runAll', 'other']) $(id).disabled = on; $('halt').disabled = !on; }
let due = 0; const soon = () => { if (!due) due = setTimeout(() => { due = 0; draw(); }, 120); };   // eight lanes write faster than a page needs to be drawn
async function write(ai, j, waves) {
  const at = bench(j), show = (n) => { S.live[j] = { text: '', n }; draw(); return (t) => { if (S.live[j] && S.live[j].n === n) { S.live[j].text = t; soon(); } }; }, stop = () => S.stop;
  if (isLaw(j)) {
    const c = clause(), out = await LAWDESK.rewrite({ ai, spec: AI, s: S.law[j], reader: S.reader, m: j, clause: c.text, parties: c.parties, you: c.you, stop, show, waves });
    delete S.live[j]; if (out && !S.stop) S.said[j] = { bench: at, text: out.text, ok: out.said, why: out.why, by: out.by === 'ai' ? 'live' : out.by || 'held', stopped: [] }; draw(); return;
  }
  const n = notes(), c = S.carts[j], only = WORK.fence(j, n, S.stock[j]), lean = WORK.nudge(j, n), plan = S.plan.plan;
  const made = await LANES.relay(plan.length, async (k, before, beaten) => {
    const [strength, own, bones] = plan[k], on = before && before.on, told = before ? before.told : '', onText = show(k + 1);
    const st = SKILL.stack([{ name: c.title, layer: c.skill.layer, rule: c.skill.rule, vector: c.skill.vector, strength }], AI.d, AI.layers);
    const a = await ai.answer(WORK.ask(j, n) + (on ? (on.told ? `\n\n${on.told}` : '') : told), st, { limit: 150, only, again: S.plan.again, begun: on ? on.begun : '', lean: ai.nudge([[(on && on.own) || lean.own, own], [lean.bones, bones]]), stop: () => S.stop || beaten(), onText: (t) => onText(on ? `${on.begun} ${t.trim()}` : t) });
    if (S.stop) return null;
    const text = WORK.tidy(j, on ? `${on.begun} ${a.text.trim()}` : a.text), r = WORK.remind(j, n, text, S.stock[j]);
    return { ok: WORK.judge(j, n, text, S.stock[j]).ok, text, told: r ? `\n\n${r}` : '', on: WORK.carry(j, n, text, S.stock[j]) };
  }, waves);
  delete S.live[j]; if (made.length && !S.stop) S.said[j] = { bench: at, text: made[made.length - 1].text, ok: false, why: [], by: 'live', stopped: made.slice(0, -1).map((r) => r.text) }; draw();
}
function ready4(j) {   // is there something to work from?
  if (isLaw(j)) { const c = clause(); return !c.text ? 'Paste a clause first.' : c.parties.length < 2 ? 'Say who the clause is between.' : !c.parties.includes(c.you) ? 'Our client has to be one of the two names.' : !S.law[j] || !S.reader ? 'That cartridge did not load. Open the page again.' : ''; }
  const n = notes(); return !n.them || !n.us ? 'Say who the customer is, and who you are.' : !n.facts ? 'Type a fact or two first.' : !S.carts[j] || !S.plan ? 'That cartridge did not load. Open the page again.' : '';
}
// go(jobs): all of them at once, a lane each. go(jobs, false): one after another, which is how the exam timed the difference
async function go(jobs, together = true) {
  const able = jobs.filter((j) => !ready4(j)); if (!able.length) { say(ready4(jobs[0])); return; }
  if (S.busy) return;
  working(true); S.stop = false; S.timed = null; close();
  try {
    const ai = await brain(), t0 = performance.now(), from = { ...ai.tally }; let done = 0, last = 0; ai.tally.most = 0; for (const j of able) S.said[j] = null; say(`Writing on ${ai.device}.`);
    const one = async (j) => { await write(ai, j, together ? [1, 3, 4] : []); if (!S.stop) { done += 1; last = performance.now() - t0; if (able.length > 1 && done < able.length) say(`${done} of ${able.length} done, ${Math.round(last / 1000)} seconds in.`); } };
    if (together) { const all = await Promise.allSettled(able.map(one)), bad = all.find((x) => x.status === 'rejected'); if (bad) throw bad.reason; } else for (const j of able) if (!S.stop) await one(j);
    S.timed = { jobs: done, ms: Math.round(last), most: ai.tally.most, steps: ai.tally.steps - from.steps, words: ai.tally.words - from.words, busy: Math.round(ai.tally.busy - from.busy) };
    say(S.stop ? 'Stopped.' : `${done === 1 ? 'Done' : `${done} jobs done, ${ai.tally.most} at once,`} in ${Math.round(last / 1000)} seconds on ${ai.device}. Same AI, fingerprint ${ai.sha.slice(0, 12)}, unchanged.`);
  } catch (e) { say(e.message); }
  S.live = {}; working(false); draw();
}
const EVERY = [...Object.keys(WORK.JOBS), ...Object.keys(LAW)];
const group = () => (isLaw(S.job) ? Object.keys(LAW) : Object.keys(WORK.JOBS));
function pick(j) { S.job = j; close(); draw(); const b = $('shelf').querySelector(`[data-job="${j}"]`); if (b && b.focus) b.focus(); if (S.brain && !S.busy && !now(j) && !ready4(j)) go([j]); }

// ---- your own wording, read by the same checker as you type
function close() { S.editing = false; $('edit').hidden = true; $('change').textContent = 'Change the wording'; }
function change() {
  const a = now(S.job); if (!a) { tell('There is nothing to change yet.'); return; }
  if (S.editing) { close(); return; }
  S.editing = true; $('edit').value = a.text; $('edit').hidden = false; $('change').textContent = 'Done'; $('edit').focus();
}
function typed() { const a = now(S.job); if (!a) return; S.said[S.job] = { ...a, text: $('edit').value, by: 'you', stopped: [] }; draw(); }
const out = (j, a) => (isLaw(j) ? a.text : WORK.dress(j, notes(), a.text));
async function copy() {
  const a = now(S.job); if (!a) { tell('There is nothing to copy yet.'); return; }
  try { await navigator.clipboard.writeText(out(S.job, a)); tell(a.ok ? 'Copied.' : 'Copied. The checker marked this one: read it first.'); } catch { tell('This browser would not copy it. Select the text instead.'); }
}
function keep(name, data) {
  const text = typeof data === 'string', a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text ? data : JSON.stringify(data, null, 1)], { type: text ? 'text/plain' : 'application/json' })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function save() {
  const all = group().map((j) => [j, now(j)]).filter(([, a]) => a); if (!all.length) { tell('There is nothing to save yet.'); return; }
  keep(isLaw(S.job) ? 'one-clause.txt' : 'one-story.txt', all.map(([j, a]) => `${title(j).toUpperCase()}${a.ok ? '' : ' (read this one before it goes out)'}\n\n${out(j, a)}`).join('\n\n-----\n\n') + '\n'); tell(`Saved ${all.length} as one text file.`);
}

// ---- cartridges and records as files
const signer = async () => (await import('./vendor/ai-sovereign-identity/mldsa44.mjs')).ML_DSA_44, note = (t) => { $('fileOut').textContent = t; };
function seed() {
  let s = null; try { s = localStorage.getItem(KEY); } catch { /* a private window keeps nothing */ }
  if (!/^[0-9a-f]{64}$/.test(s || '')) { s = hex(crypto.getRandomValues(new Uint8Array(32))); try { localStorage.setItem(KEY, s); } catch { /* it still signs, with a key for this visit */ } }
  return Uint8Array.from(s.match(/../g), (x) => parseInt(x, 16));
}
async function saveCart() {   // it goes out signed: who made it, and proof that nothing in it has changed since
  const law = isLaw(S.job), c = law ? S.law[S.job] : S.carts[S.job]; if (!c) { note('That cartridge did not load.'); return; }
  const { signed, ...bare } = c.file, r = SIGNED.sign(await signer(), bare, seed(), $('nUs').value); if (!r.ok) { note(`Not saved: ${r.why}. Put your business name on the bench.`); return; }
  keep(`${S.job}.${law ? 'skill' : 'job'}.json`, r.doc); note(`Saved ${title(S.job)}, signed by ${r.doc.signed.by}. Key ${SIGNED.print(r.doc.signed.key)}.`);
}
async function openCart(f) {
  if (!f) return;
  if (f.size > 200000) { note('Not opened: that file is too large to be a cartridge.'); return; }
  let d = null; try { d = JSON.parse(await f.text()); } catch { /* said below */ }
  const c = CART.open(d); if (!c.ok) { note(`Not opened: ${c.why}.`); return; }
  const v = SIGNED.verify(await signer(), d); if (!v.ok) { note(`Not opened: ${v.why}.`); return; }
  if (c.skill.model !== AI.name || c.skill.vector.length !== AI.d) { note('Not opened: it was made for a different AI.'); return; }
  S.carts[c.job] = { ...c, bytes: f.size, file: d }; S.stock[c.job] = c.words; S.said[c.job] = null; pick(c.job);
  note(`${c.title} is in the slot. ${v.signed ? `Signed by ${v.by}, key ${v.print}, not a character changed` : 'Nobody has signed it'}.`);
}
async function saveRecord() {
  const all = Object.keys(WORK.JOBS).map((j) => [j, now(j)]).filter(([, a]) => a); if (!all.length) { note('There is nothing to sign yet.'); return; }
  const n = notes(), r = SIGNED.sign(await signer(), CART.record({ at: new Date().toISOString().slice(0, 10), brain: AI.sha256, notes: n, answers: all.map(([job, a]) => ({ job, text: a.text, ok: check(job, a.text).ok, by: a.by })) }), seed(), n.us);
  if (!r.ok) { note(`Not signed: ${r.why}.`); return; }
  keep('one-story.record.json', r.doc); note(`Signed by ${r.doc.signed.by} and saved: ${all.length} answers. Key ${SIGNED.print(r.doc.signed.key)}.`);
}
async function openRecord(f) {
  if (!f) return;
  let d = null; try { d = JSON.parse(await f.text()); } catch { /* said below */ }
  const r = CART.recheck(d, S.stock); if (d === null || (!r.ok && /not a record/.test(r.why))) { note('That is not a record from this page.'); return; }
  const v = SIGNED.verify(await signer(), d); if (!v.ok) { note(`Refused: ${v.why}.`); return; }
  note(r.ok ? `${v.signed ? `Signed by ${v.by}, key ${v.print}, not a character changed` : 'Nobody has signed it'}. All ${r.n} answers checked again${r.marked ? `: ${r.marked} marked to read first, as the record says` : ', and all of them pass'}.` : `Refused: ${r.why}.`);
}

// ---- the exam
function render() {
  const R = S.results, v = R ? R.verdicts : ROUND7.verdicts(null), n = (p) => v.filter((c) => c.pass === p).length;
  $('receipts').innerHTML = R ? R.receipts.map((r) => `<div class="stat reveal"><div class="n"><span class="was">${esc(r.was)}</span><span class="arrow">→</span><span class="now">${esc(r.now)}</span></div><div class="lab">${esc(r.label)}</div><a class="src" href="data/exam-7.json">receipt: the recorded exam ↗</a></div>`).join('') : `<div class="stat reveal"><div class="n"><span class="wait">—</span></div><div class="lab">The sealed exam. ${SEALING}</div></div>`;
  $('claimStack').innerHTML = v.map((c) => `<div class="srow ${c.pass === false ? 'red' : c.pass === null ? 'gold' : ''}"><div class="d">${c.id}</div><div class="nm"><b>${esc(c.name)}</b><span>${esc(c.bar)}. ${esc(c.result)}</span>${c.pass === true ? '<span class="tag cy">pass</span>' : c.pass === false ? '<span class="tag rd">fail · kept</span>' : SEALING}</div></div>`).join('');
  const L = ROUND9.verdicts(S.lanesRun), LR = ROUND9.receipts(S.lanesRun), LS = ROUND9.sums(S.lanesRun);
  $('laneReceipts').innerHTML = LR.length ? LR.map((r) => `<div class="stat reveal"><div class="n"><span class="was">${esc(r.was)}</span><span class="arrow">→</span><span class="now">${esc(r.now)}</span></div><div class="lab">${esc(r.label)}</div><a class="src" href="data/exam-9.json">receipt: the recorded exam ↗</a></div>`).join('') : `<div class="stat reveal"><div class="n"><span class="wait">—</span></div><div class="lab">The eight-lane exam. ${SEALING}</div></div>`;
  $('laneStack').innerHTML = L.map((c) => `<div class="srow ${c.pass === false ? 'red' : c.pass === null ? 'gold' : ''}"><div class="d">${c.id}</div><div class="nm"><b>${esc(c.name)}</b><span>${esc(c.bar)}. ${esc(c.result)}</span>${c.pass === true ? '<span class="tag cy">pass</span>' : c.pass === false ? '<span class="tag rd">fail · kept</span>' : SEALING}</div></div>`).join('');
  $('winFast').textContent = LS.faster ? `${LS.faster.toFixed(1)}×` : '·';
  $('facet').innerHTML = R ? 'Each lit face is one thing it proved · point at one' : 'Sealing now · the gold faces are its claims';
  if (R) {
    const M = R.marks, line = (name, k, on = false) => `<tr><td>${name}</td>${M.map((r) => `<td${on ? ' class="on"' : ''}>${k(r)}</td>`).join('')}<td${on ? ' class="on"' : ''}>${typeof k(M[0]) === 'number' ? M.reduce((a, r) => a + k(r), 0) : ''}</td></tr>`, sum = (k) => M.reduce((a, r) => a + r[k], 0);
    $('jobMarks').innerHTML = `<tr><th></th>${M.map((r) => `<th>${esc(r.title)}</th>`).join('')}<th>All</th></tr>` + line('Right kind of thing, no cartridge', (r) => r.bareShape) + line('Right kind of thing, with its cartridge', (r) => r.shape, true) + line('Right first time, no cartridge and no fence', (r) => r.free) + line('Right first time, cartridge but no fence', (r) => r.open) + line('Right first time, told in words', (r) => r.asked) + line('Right first time, the bigger AI told in words', (r) => r.big) + line('Right first time, with its cartridge', (r) => r.first, true) + line(`Right within ${ROUND7.TRIES} tries`, (r) => r.usable, true) + line('Of those, true to the notes when read', (r) => `${r.read} of ${r.usable}`, true);
    for (const [id, k] of [['winFile', 'first'], ['winAsked', 'asked'], ['winBig', 'big']]) $(id).textContent = `${sum(k)}`;
    $('bigCell').textContent = sum('big'); $('askedCell').textContent = sum('asked'); $('fileCell').textContent = sum('first'); $('cartSize').textContent = `${(R.largest / 1024).toFixed(1)} KB at most`; $('nPractice').textContent = R.practice.toLocaleString('en-GB');
  } else { for (const id of ['bigCell', 'askedCell', 'fileCell']) $(id).textContent = 'sealing now'; $('jobMarks').innerHTML = `<tr><td>${SEALING}</td></tr>`; $('cartSize').textContent = 'a few KB'; $('nPractice').textContent = 'thousands of'; }
  if (S.crystal) S.crystal.setFaces(Array.from({ length: 32 }, (_, i) => (v[i] ? (v[i].pass === true ? 1 : v[i].pass === false ? 0 : 2) : 0)));
}
async function rejudge() {
  const o = $('rejudgeOut'); o.textContent = 'Fetching every answer.';
  const [run, q] = await Promise.all(['data/exam-7.json', 'data/questions-7.json'].map(getJSON)); if (!run || !q) { o.textContent = 'The recorded exam would not load.'; return; }
  const v = ROUND7.verdicts(run, q, S.words, q), same = JSON.stringify(v) === JSON.stringify(S.results && S.results.verdicts), n = Object.values(run.texts).flat().filter(Boolean).length;
  o.innerHTML = `<span class="pass">${n.toLocaleString('en-GB')} answers and ${q.checker.length * 4} test sentences marked here.</span> ${v.map((c) => `${c.id} ${c.pass === true ? 'pass' : c.pass === false ? 'FAIL' : 'pending'}`).join(', ')}. ${same ? 'The same as the page says.' : 'NOT the same as the page says.'}`;
}
const num = (id) => ($(id).value.trim() === '' ? NaN : Number($(id).value));
function saving() { const h = WORTH.hours({ clauses: num('tMany'), write: num('tWrite'), read: num('tRead'), hour: num('tHour') }); $('timeOut').textContent = h.ok ? `${Math.round(h.year).toLocaleString('en-GB')} hours a year back${h.money ? `: ${Math.round(h.money).toLocaleString('en-GB')} a year at what an hour costs you` : ''}, over 48 working weeks.` : h.why; }

const ready = (async () => {
  const get = getJSON;
  await Promise.all([
    ...Object.keys(WORK.JOBS).map(async (j) => { const f = await get(`skills/job-${j}.json`), c = CART.open(f); if (c.ok) { S.carts[j] = { ...c, file: f, bytes: JSON.stringify(f).length }; S.stock[j] = c.words; } }),
    ...Object.keys(LAW).map(async (m) => { const f = await get(`skills/law-${m}.skill.json`), u = SKILL.unpack(f); if (u.ok) S.law[m] = { ...u, file: f, bytes: JSON.stringify(f).length }; }),
    (async () => { const r = await get('skills/law-reader.json'), u = SKILL.unpack(r?.file); if (u.ok && Number.isFinite(r.at)) S.reader = { layer: u.layer, v: u.vector, at: r.at }; })(),
    (async () => { S.plan = await get('data/choice-7.json'); })(), (async () => { S.words = await get('data/words-7.json'); })(), (async () => { S.sample = await get('data/sample-7.json'); })(), (async () => { S.results = await get('data/results-7.json'); })(), (async () => { S.lanesRun = await get('data/exam-9.json'); })(), (async () => { S.clauses = (await get('data/sample-6.json'))?.rows || []; })(),
  ]);
  bring(0); bringClause(0); render(); draw(); saving();
  $('shelf').addEventListener('click', (e) => { const b = e.target.closest('.cart'); if (b && !S.busy) pick(b.dataset.job); });
  $('lanes').addEventListener('click', (e) => { const b = e.target.closest('.lane'); if (!b) return; S.job = b.dataset.job; close(); draw(); $('paper').scrollIntoView({ block: 'nearest' }); });
  $('run').addEventListener('click', () => go([S.job])); $('runAll').addEventListener('click', () => { $('lanes').scrollIntoView({ block: 'nearest', behavior: 'auto' }); go(EVERY); }); $('halt').addEventListener('click', () => { S.stop = true; }); $('other').addEventListener('click', other);
  $('change').addEventListener('click', change); $('copy').addEventListener('click', copy); $('keep').addEventListener('click', save); $('edit').addEventListener('input', typed);
  for (const id of ['nThem', 'nUs', 'nFacts', 'nInside', 'cText', 'cA', 'cB', 'cYou']) $(id).addEventListener('input', () => { close(); draw(); });
  for (const id of ['tMany', 'tWrite', 'tRead', 'tHour']) $(id).addEventListener('input', saving);
  $('saveCart').addEventListener('click', saveCart); $('saveRecord').addEventListener('click', saveRecord); $('rejudge').addEventListener('click', rejudge);
  $('openCart').addEventListener('click', () => $('cartFile').click()); $('openRecord').addEventListener('click', () => $('recordFile').click());
  $('cartFile').addEventListener('change', async () => { await openCart($('cartFile').files[0]); $('cartFile').value = ''; }); $('recordFile').addEventListener('change', async () => { await openRecord($('recordFile').files[0]); $('recordFile').value = ''; });
  S.crystal = CRYSTAL.mount($('crystal'), { energy: 0.9 });
  if (S.crystal) { render(); S.crystal.onHover((i) => { const c = S.results && S.results.verdicts[i]; if (c && c.pass !== false) $('facet').innerHTML = `<b>${c.id} ${esc(c.name)}</b> · ${c.pass === true ? 'pass' : 'sealing now'}`; }); HOUSE.bindScroll(S.crystal, 0.9); }
  HOUSE.reveal(document); HOUSE.light(document);
})();
window.__build = { ready, S, draw, go, pick, rejudge, openCart, openRecord, MODEL, WORK, SKILL, VOICES, RELEASE, AI, EVERY, check };

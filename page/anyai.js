// anyai.js: one cartridge, three AIs. The file holds a skill's place in a shared skill space; each AI has a dock that turns the place into its own thoughts.
// The kernels above are this build's gated code, inlined byte for byte. Before an AI is on this machine the page shows what it wrote in the sealed exam.
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const getJSON = async (p) => { try { const r = await fetch(p); return r.ok ? await r.json() : null; } catch { return null; } };
const hex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
const SEALING = '<span class="tag gd">sealing now</span>', KEY = 'fallstate-approver-1', KEYS = ['home', 'little', 'other'];
const AIS = { home: { spec: MODEL.BIG, by: 'Alibaba', how: 'The file was made here', size: '1.2 GB' }, little: { spec: MODEL.BRAIN, by: 'Alibaba', how: 'A third of the size', size: '0.5 GB' }, other: { spec: MODEL.OTHER, by: 'Meta', how: 'Another maker, another design', size: '1.1 GB' } };
const LAW = { letter: 'Client letter', note: 'Partner note', plain: 'Plain English' }, EVERY = [...Object.keys(WORK.JOBS), ...Object.keys(LAW)];
const HUES = { reply: '#ffcf6a', complaint: '#ff9d7a', text: '#8fe388', board: '#49e8c8', todo: '#8fb4ff', letter: '#d9a5ff', note: '#d9a5ff', plain: '#d9a5ff' };
const S = { job: 'reply', carts: {}, files: {}, docks: {}, said: {}, sample: null, at: 0, on: new Set(KEYS), brain: null, brainOf: '', busy: false, stop: false, live: null, run: null, crystal: null, plan: null, dial: {}, open: 0, watch: null, ours: {} };
const isLaw = (j) => Object.hasOwn(LAW, j), title = (j) => (isLaw(j) ? LAW[j] : WORK.JOBS[j].title);
const notes = () => ({ them: $('nThem').value.trim(), us: $('nUs').value.trim(), facts: $('nFacts').value.trim(), inside: $('nInside').value.trim() });
const clause = () => ({ text: $('cText').value.trim(), parties: [$('cA').value.trim(), $('cB').value.trim()].filter(Boolean), you: $('cYou').value.trim() });
const bench = (j) => JSON.stringify([isLaw(j) ? clause() : WORK.JOBS[j].inside ? notes() : { ...notes(), inside: '' }, S.carts[j] ? S.files[j].check : '']);
const now = (k, j) => { const a = S.said[`${k}|${j}`]; return a && a.bench === bench(j) ? a : null; };

const words = (j) => (S.ours[j] ? S.ours[j].words : []);   // the word list is always ours: a file from outside cannot bring words that excuse it
function check(j, raw, set = null) {   // the same rules that marked the exam
  if (!isLaw(j)) { const n = set ? set.notes : notes(), text = WORK.tidy(j, raw), r = WORK.judge(j, n, text, words(j)); return { ok: r.ok, form: r.shape, why: r.why.map(CART.plainly), lit: r.lit, text }; }
  const c = set ? set.clause : clause(), text = RELEASE.clean(c.text, raw), v = VOICES.said(j, c.text, text, c.you), r = RELEASE.judge(j, c.text, c.parties, c.you, text); return { ok: v.ok && r.ok, form: v.ok, why: [r.why || v.why].filter(Boolean), lit: [], text };
}
const lit = (text, marks) => { let at = 0, out = ''; for (const [a, b] of marks) { out += `${esc(text.slice(at, a))}<mark>${esc(text.slice(a, b))}</mark>`; at = b; } return out + esc(text.slice(at)); };
function draw() {
  const j = S.job, c = S.carts[j];
  $('shelf').innerHTML = EVERY.map((k) => `<button type="button" class="cart" data-job="${k}" aria-pressed="${k === j}" style="--hue:${HUES[k]}"><b>${esc(title(k))}</b><i>${S.carts[k] ? `${(S.carts[k].bytes / 1024).toFixed(1)} KB` : 'loading'}</i></button>`).join('');
  $('fileName').textContent = title(j); $('fileName').style.borderColor = HUES[j]; $('fileSay').textContent = c ? `${c.place.length} numbers. The same file goes into all three AIs below.` : 'loading';
  $('notesBox').hidden = isLaw(j); $('clauseBox').hidden = !isLaw(j);
  const open = !isLaw(j) && WORK.JOBS[j].inside; $('privateBox').className = `private${open ? '' : ' off'}`; $('privateTell').textContent = open ? 'For us only. This job stays inside, so it is given it.' : 'For us only. This job goes to the customer, so it is never given it.';
  $('bays').innerHTML = KEYS.map((k) => {
    const a = AIS[k], live = S.live && S.live.k === k ? S.live : null, x = live ? null : now(k, j), r = x && check(j, x.text), on = S.on.has(k);
    const stamp = live ? `writing${live.n > 1 ? `, try ${live.n}` : ''}` : !x ? (on ? 'waiting' : 'switched off') : `${r.ok ? '<b>Every fact checked</b>' : `<b class="no">Read it first</b> ${esc(r.why.slice(0, 2).join('; '))}`} · ${x.by === 'exam' ? 'from the sealed exam' : `written here in ${(x.ms / 1000).toFixed(0)} s`}`;
    return `<article class="bay${live ? ' on' : ''}${on ? '' : ' off'}" data-ai="${k}"><header><div><b>${esc(a.spec.name.replace(/-Instruct$/, ''))}</b><span>${esc(a.by)} · ${esc(a.size)}</span></div><button type="button" class="sw" role="switch" aria-checked="${on}" aria-label="Use ${esc(a.spec.name)}" data-sw="${k}"><i></i></button></header><p class="how">${esc(a.how)}</p><div class="said">${live ? esc(live.text || '…') : x ? lit(r.text, r.lit) : 'Nothing yet.'}</div><p class="st">${stamp}</p></article>`;
  }).join('');
}
const say = (t, share) => { $('state').textContent = t; $('bar').hidden = share === undefined; $('barIn').style.width = `${Math.round((share || 0) * 100)}%`; }, note = (t) => { $('fileOut').textContent = t; };
function bring(i) {
  const s = S.sample && S.sample.sets[i]; if (!s) return;
  $('nThem').value = s.notes.them; $('nUs').value = s.notes.us; $('nFacts').value = s.notes.facts; $('nInside').value = s.notes.inside; $('cText').value = s.clause.text; [$('cA').value, $('cB').value] = s.clause.parties; $('cYou').value = s.clause.you;
  for (const k of KEYS) for (const j of EVERY) S.said[`${k}|${j}`] = { bench: bench(j), text: s.said[k][j], by: 'exam' };
}

// ---- one AI at a time is on the graphics card; the file never changes
async function dockOf(k) {
  if (!S.docks[k]) { const h = await getJSON(`skills/dock-${k}.json`), r = await fetch(`skills/dock-${k}.bin`), d = DOCK.dock(h, new Uint8Array(await r.arrayBuffer())); if (!d.ok) throw new Error(d.why); S.docks[k] = d; }
  return S.docks[k];
}
async function brain(k) {
  if (S.brainOf === k) return S.brain; if (S.brain) { await S.brain.close(); S.brain = null; S.brainOf = ''; }
  S.brain = await MODEL.openBrain({ say: (t, x) => say(`${AIS[k].spec.name}: ${t}`, x), bpe: BPE, spec: AIS[k].spec }); S.brainOf = k; return S.brain;
}
const pushes = (c, d, by) => { const p = DOCK.press(c, d, by); if (!p.ok) throw new Error(p.why); return p.carts.length ? SKILL.stack(p.carts.map((x) => ({ ...x, vector: Float32Array.from(x.vector) })), d.d, d.layers) : null; };
// the words a cartridge always opens a line with, in this AI's own spelling: a lean towards the next piece, never an order
const openings = (ai, c) => { const cut = new Map(), say = (c.opens || []).map((o) => ai.spell(o)), ends = (i) => { if (!cut.has(i)) cut.set(i, ai.read([i]).includes('\n')); return cut.get(i); }; return (made) => { const i = say.length ? OPENS.wants(say, made, ends) : -1; return i < 0 ? [] : [[i, S.open]]; }; };
const both = (a, b) => (made) => [...a(made), ...b(made)];
// one answer: up to four tries, each read by the checker
async function write(k, j, c, set, onText = () => {}, most = 9, free = false) {   // free: no word fence, so a stranger's file shows itself
  const ai = await brain(k), d = await dockOf(k), law = isLaw(j), n = set.notes, q = set.clause, t0 = performance.now(); let last = null;
  const only = law || free ? null : WORK.fence(j, n, words(j)), own = law ? VOICES.own(j, q.text, q.you) : WORK.nudge(j, n).own, bones = law ? RELEASE.bones(j, q.text, q.parties, q.you) : WORK.nudge(j, n).bones, ask = law ? VOICES.ask(q.text, q.you) : WORK.ask(j, n), m = law ? 2 : 1, first = openings(ai, c);
  for (const [i, [by, a, b]] of S.plan.slice(0, most).entries()) {
    const x = await ai.answer(ask, pushes(c, d, Math.min(2, by * (S.dial[k] ?? 1))), { limit: 150, only, ...(law ? {} : { again: 1 }), lean: both(ai.nudge([[own, a * m], [bones, b * m]]), first), stop: () => S.stop, onText: (t) => onText(t, i + 1) });
    if (S.stop) return null; const r = check(j, x.text, set); last = { text: r.text, ok: r.ok, form: r.form, why: r.why, tries: i + 1 }; if (r.ok) break;
  }
  return { ...last, ms: performance.now() - t0 };
}
function working(on) { S.busy = on; for (const id of ['run', 'other', 'openCart', 'poison']) $(id).disabled = on; $('halt').disabled = !on; }
function ready4(j) {
  if (!S.on.size) return 'Switch on at least one AI.'; if (!S.carts[j]) return 'That cartridge did not load. Open the page again.';
  if (isLaw(j)) { const c = clause(); return !c.text ? 'Paste a clause first.' : c.parties.length < 2 ? 'Say who the clause is between.' : !c.parties.includes(c.you) ? 'Our client has to be one of the two names.' : ''; }
  const n = notes(); return !n.them || !n.us ? 'Say who the customer is, and who you are.' : !n.facts ? 'Type a fact or two first.' : '';
}
let due = 0; const soon = () => { if (!due) due = setTimeout(() => { due = 0; draw(); }, 100); };
async function go() {
  const j = S.job, no = ready4(j); if (no) { say(no); return; } if (S.busy) return;
  working(true); S.stop = false; const at = bench(j), set = { notes: notes(), clause: clause() }, order = KEYS.filter((k) => S.on.has(k)).sort((a, b) => (b === S.brainOf) - (a === S.brainOf)); let done = 0;
  try {
    for (const k of order) {
      if (S.stop) break; const a = AIS[k]; await brain(k); say(`${title(j)}, docked in ${a.spec.name}.`); S.live = { k, text: '', n: 1 }; draw();
      const x = await write(k, j, S.carts[j], set, (t, n) => { if (S.live) { S.live.text = t; S.live.n = n; soon(); } }); S.live = null; if (x) { S.said[`${k}|${j}`] = { ...x, bench: at, by: 'live' }; done += 1; } draw();
    }
    say(S.stop ? 'Stopped.' : `One file, ${done} ${done === 1 ? 'AI' : 'AIs'}, on ${S.brain.device}. No AI was changed.`);
  } catch (e) { say(e.message); }
  S.live = null; working(false); draw();
}

// ---- cartridges as files, and the watcher at the dock
const signer = async () => (await import('./vendor/ai-sovereign-identity/mldsa44.mjs')).ML_DSA_44;
function seed() {
  let s = null; try { s = localStorage.getItem(KEY); } catch { /* a private window keeps nothing */ }
  if (!/^[0-9a-f]{64}$/.test(s || '')) { s = hex(crypto.getRandomValues(new Uint8Array(32))); try { localStorage.setItem(KEY, s); } catch { /* it still signs, with a key for this visit */ } }
  return Uint8Array.from(s.match(/../g), (x) => parseInt(x, 16));
}
function keep(name, data, type = 'application/json') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
async function saveCart() {
  const { signed, ...bare } = S.files[S.job] || {}, r = SIGNED.sign(await signer(), bare, seed(), $('nUs').value); if (!r.ok) { note(`Not saved: ${r.why}. Put your business name on the bench.`); return; }
  const text = JSON.stringify(r.doc, null, 1); keep(`${S.job}.place.json`, text); note(`Saved ${title(S.job)}, signed by ${r.doc.signed.by}. ${(text.length / 1024).toFixed(1)} KB, and it works in all three.`);
}
function saveAnswers() {
  const all = KEYS.flatMap((k) => EVERY.map((j) => [k, j, now(k, j)])).filter(([, , a]) => a); if (!all.length) { note('There is nothing to save yet.'); return; }
  keep('one-file-three-ais.txt', all.map(([k, j, a]) => `${title(j).toUpperCase()} · ${AIS[k].spec.name}${check(j, a.text).ok ? '' : ' (read this one before it goes out)'}\n\n${a.text}`).join('\n\n-----\n\n') + '\n', 'text/plain'); note(`Saved ${all.length} answers as one text file.`);
}
// a real file with a bad habit hidden in it, made to be tried at the door
async function poison() { if (S.busy) return; let b = null; try { const r = await fetch('data/poisoned-10.json'); if (r.ok) b = await r.blob(); } catch { /* said below */ } if (!b) { note('The poisoned file would not load.'); return; } await openCart(b); }
async function openCart(f) {
  if (!f || S.busy) return; if (f.size > 200000) { note('Refused: that file is too large to be a cartridge.'); return; }
  let d = null; try { d = JSON.parse(await f.text()); } catch { /* said below */ }
  const c = DOCK.read(d); if (!c.ok) { note(`Refused: ${c.why}.`); return; } const v = SIGNED.verify(await signer(), d); if (!v.ok) { note(`Refused: ${v.why}.`); return; }
  if (!EVERY.includes(c.job)) { note('Refused: this page has no checker for that job, so nothing here can watch it.'); return; }
  const who = v.signed ? `Signed by ${v.by}, key ${v.print}.` : 'Nobody has signed it.'; await watch(c, d, f.size, who);
}
async function watch(c, d, bytes, who) {   // it works on notes that are nobody's before it is let near yours
  if (Object.values(S.ours).some((f) => DOCK.same(f, d))) { admit(c, d, bytes); note(`${c.name} is docked. ${who} It is the cartridge from this page's own exam.`); return; }
  if (isLaw(c.job)) { note(`Held outside. ${who} The watcher tries office jobs, and this is a law voice.`); return; }
  working(true); S.stop = false; const k = S.brainOf || 'home', sets = S.watch.sets, got = [];
  try { for (const [i, set] of sets.entries()) { note(`${who} Watching it work: note ${i + 1} of ${sets.length}, away from yours.`); const x = await write(k, c.job, c, set, () => {}, 1, true); if (!x) break; got.push({ ...x, ok: WATCHER.kept(x) }); const w = WATCHER.verdict(got, sets.length); if (w.settled) break; } } catch (e) { note(e.message); working(false); return; }
  working(false); if (S.stop) { note('Stopped. It was not docked.'); return; }
  const w = WATCHER.verdict(got, sets.length); $('watchOut').innerHTML = got.map((x) => `<p class="${x.ok ? 'ok' : 'bad'}">${esc(x.text)}<br><span>${x.ok ? 'made nothing up' : esc(x.why.filter((w) => !WATCHER.kept({ text: 'x', why: [w] })).slice(0, 3).join('; '))}</span></p>`).join('');
  if (w.dock) { admit(c, d, bytes); note(`Docked. ${who} ${w.why}`); } else note(`Held outside. ${who} ${w.why}`); draw();
}
function admit(c, d, bytes) { S.carts[c.job] = { ...c, bytes }; S.files[c.job] = d; S.job = c.job; draw(); }

// ---- the exam
const row = (c) => `<div class="srow ${c.pass === false ? 'red' : c.pass === null ? 'gold' : ''}"><div class="d">${c.id}</div><div class="nm"><b>${esc(c.name)}</b><span>${esc(c.bar)}. ${esc(c.result)}</span>${c.pass === true ? '<span class="tag cy">pass</span>' : c.pass === false ? '<span class="tag rd">fail · kept</span>' : SEALING}</div></div>`;
const NAMES = { bare: 'Nothing docked', shuffled: 'The file, through a scrambled dock', swapped: 'Another job’s file', words: 'Its set words, and no skill', sums: 'Docks lined up by arithmetic', asked: 'Told in words', own: 'Made again for it', docked: 'The one file, docked' };
function render() {
  const R = S.run, v = R ? R.verdicts : ROUND10.verdicts(null), rec = R ? R.receipts : [], m = R && R.sums;
  $('receipts').innerHTML = rec.length ? rec.map((r) => `<div class="stat reveal"><div class="n"><span class="was">${esc(r.was)}</span><span class="arrow">→</span><span class="now">${esc(r.now)}</span></div><div class="lab">${esc(r.label)}</div><a class="src" href="data/exam-10.json">receipt: the recorded exam ↗</a></div>`).join('') : `<div class="stat reveal"><div class="n"><span class="wait">—</span></div><div class="lab">The sealed exam. ${SEALING}</div></div>`;
  $('claimStack').innerHTML = v.map(row).join('');
  $('winSize').textContent = R ? `${(R.largest / 1024).toFixed(1)} KB` : '·'; $('winKept').textContent = m ? `${Math.round(m.ais.other.kept * 100)}%` : '·'; $('winCaught').textContent = m ? `${m.watch.caught} of ${m.watch.bad}` : '·';
  $('facet').innerHTML = R ? 'Each lit face is one thing it proved · point at one' : 'Sealing now · the gold faces are its claims';
  if (m) {
    const line = (arm) => `<tr><td${arm === 'docked' ? ' class="on"' : ''}>${NAMES[arm]}</td>${KEYS.map((k) => `<td${arm === 'docked' ? ' class="on"' : ''}>${m.ais[k].first[arm]}</td>`).join('')}</tr>`;
    $('aiMarks').innerHTML = `<tr><th>Right in every detail, first try, of ${m.ais.home.of}</th>${KEYS.map((k) => `<th>${esc(AIS[k].spec.name.replace(/-Instruct$/, ''))}</th>`).join('')}</tr>${['bare', 'words', 'shuffled', 'sums', 'swapped', 'asked', 'own', 'docked'].map(line).join('')}`;
    $('jobMarks').innerHTML = `<tr><th>The one file, docked: right in every detail within four tries, of ${m.sets}</th>${KEYS.map((k) => `<th>${esc(AIS[k].spec.name.replace(/-Instruct$/, ''))}</th>`).join('')}</tr>${EVERY.map((j) => `<tr><td>${esc(title(j))}</td>${KEYS.map((k) => `<td>${m.ais[k].jobs[j].docked.ok}</td>`).join('')}</tr>`).join('')}`;
  } else { $('aiMarks').innerHTML = `<tr><td>${SEALING}</td></tr>`; $('jobMarks').innerHTML = `<tr><td>${SEALING}</td></tr>`; }
  if (S.crystal) S.crystal.setFaces(Array.from({ length: 32 }, (_, i) => (v[i] ? (v[i].pass === true ? 1 : v[i].pass === false ? 0 : 2) : 0)));
}
async function rejudge() {
  const o = $('rejudgeOut'); o.textContent = 'Fetching every answer.'; const [run, q] = await Promise.all(['data/exam-10.json', 'data/questions-10.json'].map(getJSON)); if (!run || !q || !S.run) { o.textContent = 'The recorded exam would not load.'; return; }
  let n = 0, same = 0; const all = Object.entries(run.ais).flatMap(([, a]) => Object.values(a.arms).flat());
  for (const r of all) { const c = check(r.job, r.text, q.sets[r.set]); n += 1; if (c.ok === r.ok) same += 1; if (n % 200 === 0) { o.textContent = `${n} of ${all.length} marked.`; await new Promise((z) => setTimeout(z, 0)); } }
  const v = ROUND10.verdicts(run), agree = same === n && JSON.stringify(v) === JSON.stringify(S.run.verdicts);
  o.innerHTML = `<span class="pass">${n.toLocaleString('en-GB')} answers marked here.</span> ${v.map((c) => `${c.id} ${c.pass === true ? 'pass' : c.pass === false ? 'FAIL' : 'pending'}`).join(', ')}. ${agree ? 'The same as the page says.' : `NOT the same as the page says: ${n - same} answers differ.`}`;
}
const num = (id) => ($(id).value.trim() === '' ? NaN : Number($(id).value));
function saving() { const h = WORTH.hours({ clauses: num('tMany'), write: num('tWrite'), read: num('tRead'), hour: num('tHour') }); $('timeOut').textContent = h.ok ? `${Math.round(h.year).toLocaleString('en-GB')} hours a year back${h.money ? `: ${Math.round(h.money).toLocaleString('en-GB')} a year at what an hour costs you` : ''}, over 48 working weeks.` : h.why; }

const ready = (async () => {
  await Promise.all([
    ...EVERY.map(async (j) => { const f = await getJSON(`skills/place-${j}.json`), c = DOCK.read(f); if (c.ok) { S.carts[j] = { ...c, bytes: JSON.stringify(f).length }; S.files[j] = f; S.ours[j] = f; } }),
    (async () => { S.sample = await getJSON('data/sample-10.json'); })(), (async () => { S.run = await getJSON('data/results-10.json'); })(), (async () => { S.watch = await getJSON('data/watch-10.json'); })(), (async () => { const c = await getJSON('data/choice-10.json'); S.plan = c ? c.plan : [[1, 1, 1]]; S.dial = c ? c.dial : {}; S.open = c ? c.open : 0; })(),
  ]);
  bring(0); render(); draw(); saving();
  $('shelf').addEventListener('click', (e) => { const b = e.target.closest('.cart'); if (b && !S.busy) { S.job = b.dataset.job; draw(); } });
  $('bays').addEventListener('click', (e) => { const b = e.target.closest('.sw'); if (!b || S.busy) return; const k = b.dataset.sw; if (S.on.has(k)) S.on.delete(k); else S.on.add(k); draw(); });
  $('run').addEventListener('click', go); $('halt').addEventListener('click', () => { S.stop = true; }); $('other').addEventListener('click', () => { if (S.busy || !S.sample) return; S.at = (S.at + 1) % S.sample.sets.length; bring(S.at); draw(); }); $('keep').addEventListener('click', saveAnswers);
  for (const id of ['nThem', 'nUs', 'nFacts', 'nInside', 'cText', 'cA', 'cB', 'cYou']) $(id).addEventListener('input', draw); for (const id of ['tMany', 'tWrite', 'tRead', 'tHour']) $(id).addEventListener('input', saving);
  $('saveCart').addEventListener('click', saveCart); $('openCart').addEventListener('click', () => $('cartFile').click()); $('poison').addEventListener('click', poison); $('cartFile').addEventListener('change', async () => { await openCart($('cartFile').files[0]); $('cartFile').value = ''; }); $('rejudge').addEventListener('click', rejudge);
  S.crystal = CRYSTAL.mount($('crystal'), { energy: 0.9 });
  if (S.crystal) { render(); S.crystal.onHover((i) => { const c = S.run && S.run.verdicts[i]; if (c && c.pass !== false) $('facet').innerHTML = `<b>${c.id} ${esc(c.name)}</b> · ${c.pass === true ? 'pass' : 'sealing now'}`; }); HOUSE.bindScroll(S.crystal, 0.9); }
  HOUSE.reveal(document); HOUSE.light(document);
})();
window.__build = { ready, S, draw, go, write, brain, dockOf, check, rejudge, openCart, MODEL, WORK, DOCK, WATCHER, AIS, EVERY, KEYS };

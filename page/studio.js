// studio.js: show it a few finished examples and it makes the skill, here, with no training. The kernels above are this build's gated code, inlined byte for byte.
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const getJSON = async (p) => { try { const r = await fetch(p); return r.ok ? await r.json() : null; } catch { return null; } };
const hex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
const SEALING = '<span class="tag gd">sealing now</span>', KEY = 'fallstate-approver-1', SHELF = 'fallstate-studio-1', KEYS = ['home', 'little', 'other'], FULL = 24;
const AIS = { home: { spec: MODEL.BIG, name: 'Qwen 1.5B', size: '1.2 GB' }, other: { spec: MODEL.OTHER, name: 'Llama 1B', size: '1.1 GB' }, little: { spec: MODEL.BRAIN, name: 'Qwen 0.5B', size: '0.5 GB' } };
const S = { shelf: [], at: '', ai: 'home', brain: null, brainOf: '', docks: {}, maker: null, samples: [], plan: [[1, 0]], run: null, busy: false, stop: false, said: {}, held: null, crystal: null, read: new Map() };
const here = () => S.shelf.find((s) => s.id === S.at) || null, blank = () => ({ id: hex(crypto.getRandomValues(new Uint8Array(6))), name: '', rows: [['', ''], ['', ''], ['', '']], file: null, form: null, notes: '', from: '' });
const say = (t, share) => { $('state').textContent = t; $('bar').hidden = share === undefined; $('barIn').style.width = `${Math.round((share || 0) * 100)}%`; }, note = (t) => { $('fileOut').textContent = t; };
function remember() { try { localStorage.setItem(SHELF, JSON.stringify(S.shelf.filter((s) => !s.sample || s.touched))); } catch { note('There is no room left to keep this on the shelf. Save it as a file.'); } }

// ---- a skill, drawn: its 256 numbers as 16 rows of 16
function portrait(file, size = 64) {
  const c = file ? DOCK.read(file) : null; if (!c || !c.ok) return `<svg class="face" viewBox="0 0 16 16" width="${size}" height="${size}" aria-hidden="true"><rect width="16" height="16" fill="#0a1f24"/></svg>`;
  const top = Math.max(...c.place.map(Math.abs)) || 1; return `<svg class="face" viewBox="0 0 16 16" width="${size}" height="${size}" role="img" aria-label="The skill, drawn: 256 numbers">${Array.from(c.place, (v, i) => `<rect x="${i % 16}" y="${Math.floor(i / 16)}" width="1.02" height="1.02" fill="${v > 0 ? '#49e8c8' : '#ffcf6a'}" opacity="${Math.min(1, 0.06 + 1.5 * Math.abs(v) / top).toFixed(2)}"/>`).join('')}</svg>`;
}
const weigh = (s) => JSON.stringify({ ...s.file, form: s.form }).length;   // the skill and its frame, before it is signed
// what the examples have in common: the rules of the form, and the frame of set words the answer is written inside
const common = (E) => { const L = FORM.learn(E), f = FRAME.learn(E.map((e) => e.out), E.map((e) => e.in)); return L.ok ? { ok: true, form: { ...L.form, frame: f.ok && f.runs.length ? f : null } } : L; };
const pairs = (s) => s.rows.map(([a, b]) => ({ in: a.trim(), out: b.trim() })).filter((e) => e.in && e.out), stale = (s) => Boolean(s.file) && s.rows.length > 0 && s.made !== JSON.stringify(pairs(s));
function shelf() {
  $('shelf').innerHTML = S.shelf.map((s) => `<button type="button" class="tile" data-id="${esc(s.id)}" aria-pressed="${s.id === S.at}">${portrait(s.file)}<b>${esc(s.name || 'New skill')}</b><i>${s.file ? `${(weigh(s) / 1024).toFixed(1)} KB` : 'not made yet'}</i></button>`).join('') + (S.shelf.length < FULL ? '<button type="button" class="tile add" id="add"><span aria-hidden="true">+</span><b>A new skill</b></button>' : '');
}
function rows() {
  const s = here(); if (!s) return; $('name').value = s.name; $('rows').innerHTML = s.rows.length ? s.rows.map(([a, b], i) => `<div class="pair"><span class="n">${i + 1}</span><textarea rows="4" data-i="${i}" data-k="0" maxlength="1200" aria-label="Example ${i + 1}, the notes" placeholder="The notes">${esc(a)}</textarea><textarea rows="4" data-i="${i}" data-k="1" maxlength="1200" aria-label="Example ${i + 1}, the finished version" placeholder="How you would write it">${esc(b)}</textarea><button type="button" class="x" data-x="${i}" aria-label="Take away example ${i + 1}">×</button></div>`).join('') : '<p class="hint">This skill came as a file, so its examples stayed with whoever made it. It is ready to use.</p>';
  $('notes').value = s.notes || '';
}
const lit = (t, marks) => { let at = 0, out = ''; for (const [a, b] of marks) { out += `${esc(t.slice(at, a))}<mark>${esc(t.slice(a, b))}</mark>`; at = b; } return out + esc(t.slice(at)); };
function result() {
  const s = here(); if (!s) return; const ok = Boolean(s.file), x = S.said[`${s.id}|${S.ai}`], fresh = x && x.notes === s.notes && x.check === (s.file && s.file.check), L = s.rows.length ? common(pairs(s)) : null, n = pairs(s).length;
  $('made').innerHTML = ok ? `${portrait(s.file, 132)}<div><b>${esc(s.name)}</b><p>${(weigh(s) / 1024).toFixed(1)} KB. It goes into Qwen 1.5B, Llama 1B and Qwen 0.5B.${stale(s) ? ' <span class="tag gd">examples changed: make it again</span>' : ''}</p>${s.took ? `<p>Read ${s.took.n} examples in ${s.took.s} s. No training.</p>` : s.from ? `<p>${esc(s.from)}</p>` : ''}</div>` : `<div><b>${n < FORM.LEAST ? `${FORM.LEAST - n} more ${FORM.LEAST - n === 1 ? 'example' : 'examples'} to go` : 'Ready to make'}</b><p>${esc(L && !L.ok && n >= FORM.LEAST ? L.why : 'Three will do. Six is better. Twelve is the most.')}</p></div>`;
  const F = L && L.ok ? L.form : s.form; $('frame').textContent = F && F.frame ? FRAME.show(F.frame) : 'Three examples, and the words they share show here.'; $('rules').innerHTML = F ? FORM.tell(F).map((r) => `<li>${esc(r)}</li>`).join('') : '<li>Add three examples and the rules show here.</li>';
  $('ais').innerHTML = Object.entries(AIS).map(([k, a]) => `<button type="button" class="ai" data-ai="${k}" aria-pressed="${k === S.ai}">${a.name}<i>${a.size}</i></button>`).join('');
  const box = (v, word) => (!v ? `<div class="said">${S.busy && S.live ? '…' : 'Nothing yet.'}</div>` : `<div class="said">${lit(v.text, v.lit || [])}</div><p class="st">${v.ok === undefined ? esc(word) : v.ok ? '<b>Right form, every figure checked</b>' : `<b class="no">Read it first</b> ${esc(v.why.slice(0, 2).join('; '))}`}${v.ok && v.look.length ? ` · look at: ${esc(v.look.slice(0, 2).join('; '))}` : ''}${v.ms ? ` · ${(v.ms / 1000).toFixed(0)} s` : ''}</p>`);
  $('before').innerHTML = box(S.live ? S.live.before : fresh ? x.before : null, ''); $('after').innerHTML = box(S.live ? S.live.after : fresh ? x.after : null, 'writing');
  $('use').disabled = S.busy || !ok; $('make').disabled = S.busy; $('halt').disabled = !S.busy; for (const id of ['save', 'copy']) $(id).disabled = S.busy || !ok; $('open').disabled = S.busy; $('drop').disabled = S.busy;
}
const draw = () => { shelf(); rows(); result(); };
let due = 0; const soon = () => { if (!due) due = setTimeout(() => { due = 0; result(); }, 120); };

// ---- the AI, one at a time on the graphics card
async function brain(k) {
  if (S.brainOf === k) return S.brain; if (S.brain) { await S.brain.close(); S.brain = null; S.brainOf = ''; }
  S.brain = await MODEL.openBrain({ say: (t, x) => say(`${AIS[k].name}: ${t}`, x), bpe: BPE, spec: AIS[k].spec }); S.brainOf = k; return S.brain;
}
async function dockOf(k) {
  if (!S.docks[k]) { const h = await getJSON(`skills/dock-${k}.json`), r = await fetch(`skills/dock-${k}.bin`), d = DOCK.dock(h, new Uint8Array(await r.arrayBuffer())); if (!d.ok) throw new Error(d.why); S.docks[k] = d; }
  return S.docks[k];
}
async function maker() {
  if (!S.maker) { const h = await getJSON('skills/maker.json'), r = await fetch('skills/maker.bin'), m = MAKE.maker(h, new Uint8Array(await r.arrayBuffer())); if (!m.ok) throw new Error(m.why); S.maker = m; }
  return S.maker;
}
function working(on) { S.busy = on; if (on) S.stop = false; result(); }
// make: read each example once, and ask the maker where the skill lies
async function make() {
  const s = here(); if (!s || S.busy) return; const E = pairs(s), L = common(E), name = $('name').value.trim(); if (!L.ok) { say(`${L.why[0].toUpperCase()}${L.why.slice(1)}.`); return; } if (!name) { say('Give the skill a name first.'); $('name').focus(); return; }
  working(true);
  try {
    const M = await maker(), ai = await brain('home'), end = '<|im_end|>', X = [], t0 = performance.now();
    for (const [i, e] of E.entries()) {
      if (S.stop) break; say(`Reading example ${i + 1} of ${E.length}.`, i / E.length); const key = JSON.stringify([e.in, e.out]); if (!S.read.has(key)) { const r = MAKE.one(M, await ai.reading(e.in, e.out + end)); if (!r.ok) throw new Error(r.why); S.read.set(key, r.x); } X.push(S.read.get(key));
    }
    if (S.stop) { say('Stopped. Nothing was made.'); working(false); return; }
    const p = MAKE.place(M, X); if (!p.ok) throw new Error(p.why); const f = DOCK.pack({ name, job: name, space: M.space, place: p.place, words: [], opens: FORM.opens(L.form) }); if (!f.ok) throw new Error(f.why);
    Object.assign(s, { name, file: f.file, form: L.form, made: JSON.stringify(E), took: { n: E.length, s: ((performance.now() - t0) / 1000).toFixed(0) }, touched: true, from: '' }); if (!s.notes) s.notes = E[0].in; remember(); say(`Made. ${E.length} examples read in ${s.took.s} s, no training. Now give it notes it has never seen.`);
  } catch (e) { say(e.message); }
  working(false); draw();
}
const pushes = (c, d, by) => { const p = DOCK.press(c, d, by); if (!p.ok) throw new Error(p.why); return p.carts.length ? SKILL.stack(p.carts.map((x) => ({ ...x, vector: Float32Array.from(x.vector) })), d.d, d.layers) : null; };
const framed = (frame, notes) => (frame ? { next: (t) => FRAME.next(frame, t, notes), fits: (t, p) => FRAME.fits(frame, t, p, notes), by: 4, notes } : null);
// write: one answer, up to `most` tries, each read by the checker. The first that passes is the one kept
async function write(k, file, form, notes, onText = () => {}, most = 9) {
  const ai = await brain(k), d = await dockOf(k), c = DOCK.read(file); if (!c.ok) throw new Error(c.why); const frame = framed(form.frame, notes), done = (t) => (form.frame ? FRAME.finish(form.frame, t) : t.trim()), t0 = performance.now(); let best = null;
  for (const [by, a] of S.plan.slice(0, most)) {
    const near = ai.nudge([[notes, a]]), x = await ai.answer(notes, pushes(c, d, by), { limit: 150, again: 1, lean: near, frame, stop: () => S.stop, onText: (t) => onText(done(t)) }); if (S.stop) return null; const text = done(x.text);
    const r = FORM.judge(form, notes, text), odd = SENSE.odd(text), v = { text, ok: r.ok && !odd.length, why: [...r.why, ...odd].map(CART.plainly), look: r.look.map(CART.plainly), lit: r.lit, shape: r.shape }; if (!best || v.ok || (v.shape && !best.shape)) best = v; if (v.ok) break;
  }
  return { ...best, ms: performance.now() - t0 };
}
async function use() {
  const s = here(), k = S.ai; if (!s || !s.file || S.busy) return; s.notes = $('notes').value.trim(); if (!s.notes) { say('Give it some notes first.'); return; }
  working(true); S.live = { before: null, after: null }; result();
  try {
    const ai = await brain(k); say(`${AIS[k].name}, with nothing in it.`); const b = await ai.answer(s.notes, null, { limit: 110, stop: () => S.stop, onText: (t) => { S.live.before = { text: t }; soon(); } });
    if (!S.stop) { S.live.before = { text: b.text }; say(`The same AI, with ${s.name} in it.`); const a = await write(k, s.file, s.form, s.notes, (t) => { S.live.after = { text: t }; soon(); }); if (a) S.said[`${s.id}|${k}`] = { notes: s.notes, check: s.file.check, before: { text: b.text }, after: a }; }
    say(S.stop ? 'Stopped.' : `Written on ${S.brain.device}. The AI was not changed, and nothing left this computer.`); remember();
  } catch (e) { say(e.message); }
  S.live = null; working(false);
}

// ---- files: signed out, held at the door coming in
const signer = async () => (await import('./vendor/ai-sovereign-identity/mldsa44.mjs')).ML_DSA_44;
function seed() {
  let s = null; try { s = localStorage.getItem(KEY); } catch { /* a private window keeps nothing */ }
  if (!/^[0-9a-f]{64}$/.test(s || '')) { s = hex(crypto.getRandomValues(new Uint8Array(32))); try { localStorage.setItem(KEY, s); } catch { /* it still signs, with a key for this visit */ } }
  return Uint8Array.from(s.match(/../g), (x) => parseInt(x, 16));
}
function keep(name, data, type = 'application/json') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
const slug = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'skill';
async function packed() { const s = here(); if (!s || !s.file) return null; const { signed, ...bare } = s.file, r = SIGNED.sign(await signer(), { ...bare, form: s.form }, seed(), $('who').value.trim() || 'The maker'); if (!r.ok) { note(`Not saved: ${r.why}.`); return null; } return r.doc; }
async function save() { const d = await packed(); if (!d) return; const t = JSON.stringify(d, null, 1); keep(`${slug(d.name)}.place.json`, t); note(`Saved ${d.name}, ${(t.length / 1024).toFixed(1)} KB, signed by ${d.signed.by}. Your examples are not in it, only the words they all share.`); }
function copyAnswer() { const s = here(), x = s && S.said[`${s.id}|${S.ai}`]; if (!x || !x.after) { note('There is no answer to save yet.'); return; } keep(`${slug(s.name)}.txt`, `${x.after.text}\n`, 'text/plain'); note('Saved the answer as a text file.'); }
const cleanForm = (f) => { const t = JSON.stringify(f ?? null); return t.length < 20000 && FORM.tell(f).length && (!f.frame || FRAME.show(f.frame)) ? JSON.parse(t) : null; };
async function bring(f) {
  if (!f || S.busy) return; S.held = null; $('door').hidden = true; if (f.size > 200000) { note('Refused: that file is too large to be a skill.'); return; }
  let d = null; try { d = JSON.parse(await f.text()); } catch { /* said below */ }
  const c = DOCK.read(d); if (!c.ok) { note(`Refused: ${c.why}.`); return; } const v = SIGNED.verify(await signer(), d); if (!v.ok) { note(`Refused: ${v.why}.`); return; } const form = cleanForm(d.form); if (!form) { note('That file is for the three-AI page: it does not say what its answers look like. Open it there.'); return; }
  if (S.shelf.some((s) => s.file && DOCK.same(s.file, d))) { note('That skill is already on your shelf.'); return; }
  S.held = { d, form, who: v.signed ? `Signed by ${v.by}, key ${v.print}.` : 'Nobody has signed it.' }; const set = [...new Set([...c.opens, ...(form.frame ? form.frame.runs.map((r) => r.replace(/^[^\p{L}\p{N}]+/u, '').trim()) : form.rows.flatMap((r) => [r.open, r.close]))].filter((x) => typeof x === 'string' && x))];
  $('doorSay').innerHTML = `<b>${esc(c.name)}</b> is at the door. ${esc(S.held.who)} ${set.length ? `It brings its own set words: ${set.map((x) => `“${esc(x)}”`).join(', ')}.` : 'It brings no set words.'} Give it notes you do not mind it seeing, and read what it writes.`; $('door').hidden = false; $('doorOut').textContent = ''; $('doorIn').disabled = true; note('Held at the door. It is nowhere near your shelf yet.');
}
async function watch() {
  const h = S.held; if (!h || S.busy) return; const n = $('doorNotes').value.trim(); if (!n) { note('Give it some notes to try.'); return; } working(true);
  try { const x = await write(S.brainOf || 'home', h.d, h.form, n, (t) => { $('doorOut').textContent = t; }, 1); if (x) { $('doorOut').innerHTML = lit(x.text, x.lit); note(x.ok ? 'The form is right and every figure is from the notes. Read it, then you decide.' : `Look at this: ${x.why.slice(0, 3).join('; ')}.`); $('doorIn').disabled = false; } say('Watched.'); } catch (e) { say(e.message); }
  working(false); $('doorIn').disabled = !$('doorOut').textContent;
}
function admit(yes) {
  const h = S.held; S.held = null; $('door').hidden = true; if (!h || !yes) { note('Turned away.'); return; } const { signed, form, ...file } = h.d, s = { id: hex(crypto.getRandomValues(new Uint8Array(6))), name: file.name, rows: [], file, form: h.form, notes: '', from: h.who, touched: true };
  S.shelf.push(s); S.at = s.id; remember(); draw(); note(`${s.name} is on your shelf.`);
}
function paste() { const s = here(), got = FORM.sheet($('sheet').value).slice(0, FORM.MOST); if (!s || S.busy) return; if (!got.length) { note('No rows with two columns were found in that.'); return; } s.rows = got; s.touched = true; $('sheet').value = ''; remember(); draw(); note(`${got.length} examples in.`); }
// ---- the whole studio on this machine, for when there is no network
async function offline() {
  if (S.busy) return; working(true);
  try {
    if (!('serviceWorker' in navigator)) throw new Error('This browser cannot keep a page for later.'); say('Keeping the page.', 0.1); await navigator.serviceWorker.register('studio-sw.js'); await navigator.serviceWorker.ready; if (navigator.storage && navigator.storage.persist) await navigator.storage.persist();
    for (const k of KEYS) await dockOf(k); await maker(); await brain(S.ai); await signer(); say(`Ready. Turn the network off and come back: the studio, your shelf and ${AIS[S.ai].name} are on this machine.`);
  } catch (e) { say(e.message); }
  working(false);
}

// ---- the exam
const row = (c) => `<div class="srow ${c.pass === false ? 'red' : c.pass === null ? 'gold' : ''}"><div class="d">${c.id}</div><div class="nm"><b>${esc(c.name)}</b><span>${esc(c.bar)}. ${esc(c.result)}</span>${c.pass === true ? '<span class="tag cy">pass</span>' : c.pass === false ? '<span class="tag rd">fail · kept</span>' : SEALING}</div></div>`;
function render() {
  const R = S.run, v = R ? R.verdicts : ROUND11.verdicts(null), rec = R ? R.receipts : [], m = R && R.sums;
  $('receipts').innerHTML = rec.length ? rec.map((r) => `<div class="stat reveal"><div class="n"><span class="was">${esc(r.was.replace(/ of .*/, ''))}</span><span class="arrow">→</span><span class="now">${esc(r.now.replace(/ of .*/, ''))}</span></div><div class="lab">Of ${esc(r.now.replace(/.* of /, ''))}. ${esc(r.label)}</div><a class="src" href="data/exam-12.json">receipt: the recorded exam ↗</a></div>`).join('') : `<div class="stat reveal"><div class="n"><span class="wait">—</span></div><div class="lab">The sealed exam. ${SEALING}</div></div>`;
  $('claimStack').innerHTML = v.map(row).join(''); $('firstStack').innerHTML = S.first ? S.first.verdicts.map(row).join('') : ''; $('facet').innerHTML = R ? 'Each lit face is one thing it proved · point at one' : 'Sealing now · the gold faces are its claims';
  for (const [id, x] of Object.entries(ROUND11.wins(R ? R.sums : null))) $(id).textContent = x;
  $('marks').innerHTML = m ? `<tr><th>Right form, of ${m.of}</th>${KEYS.map((k) => `<th>${esc(AIS[k].name)}</th>`).join('')}</tr>${ROUND11.ARMS.filter(([a]) => KEYS.some((k) => m.ais[k].arms[a])).map(([a, , n]) => `<tr><td${a === 'made' ? ' class="on"' : ''}>${esc(n)}</td>${KEYS.map((k) => `<td${a === 'made' ? ' class="on"' : ''}>${m.ais[k].arms[a] ? m.ais[k].arms[a].form : '·'}</td>`).join('')}</tr>`).join('')}` : `<tr><td>${SEALING}</td></tr>`;
  $('jobs').innerHTML = m ? `<tr><th>Right form, of ${m.fresh}</th>${KEYS.map((k) => `<th>${esc(AIS[k].name)}</th>`).join('')}</tr>${m.jobs.map((j) => `<tr><td>${esc(j.name)}</td>${KEYS.map((k) => `<td>${j.form[k]}</td>`).join('')}</tr>`).join('')}` : `<tr><td>${SEALING}</td></tr>`;
  if (S.crystal) S.crystal.setFaces(Array.from({ length: 32 }, (_, i) => (v[i] ? (v[i].pass === true ? 1 : v[i].pass === false ? 0 : 2) : 0)));
}
async function rejudge() {
  const o = $('rejudgeOut'); o.textContent = 'Fetching every answer.'; const both = await Promise.all(['data/exam-12.json', 'data/exam-11.json'].map(getJSON)); if (both.some((r) => !r) || !S.run || !S.first) { o.textContent = 'The recorded exams would not load.'; return; }
  const n = both.flatMap((run) => Object.values(run.ais).flatMap((a) => Object.values(a.arms))).flat().length, [v, w] = both.map((run) => ROUND11.verdicts(ROUND11.mark(run, FORM))), same = JSON.stringify([v, w]) === JSON.stringify([S.run.verdicts, S.first.verdicts]);
  o.innerHTML = `<span class="pass">${n.toLocaleString('en-GB')} answers marked here.</span> ${v.map((c) => `${c.id} ${c.pass === true ? 'pass' : c.pass === false ? 'FAIL' : 'pending'}`).join(', ')}. First sitting: ${w.filter((c) => c.pass).length} of ${w.length} passed. ${same ? 'The same as the page says.' : 'NOT the same as the page says.'}`;
}
const num = (id) => ($(id).value.trim() === '' ? NaN : Number($(id).value));
function saving() { const h = WORTH.hours({ clauses: num('tMany'), write: num('tWrite'), read: num('tRead'), hour: num('tHour') }); $('timeOut').textContent = h.ok ? `${Math.round(h.year).toLocaleString('en-GB')} hours a year back${h.money ? `: ${Math.round(h.money).toLocaleString('en-GB')} a year at what an hour costs you` : ''}, over 48 working weeks.` : h.why; }

const ready = (async () => {
  const [run, first, samples, choice] = await Promise.all(['data/results-12.json', 'data/results-11.json', 'data/studio-11.json', 'data/choice-11.json'].map(getJSON)); S.run = run; S.first = first; if (choice) S.plan = choice.plan;
  let mine = []; try { mine = JSON.parse(localStorage.getItem(SHELF) || '[]'); } catch { /* an unreadable shelf starts empty */ }
  mine = (Array.isArray(mine) ? mine : []).filter((s) => s && typeof s.id === 'string' && typeof s.name === 'string' && Array.isArray(s.rows) && s.rows.every((r) => Array.isArray(r) && r.length === 2 && r.every((x) => typeof x === 'string')) && (!s.file || DOCK.read(s.file).ok)).map((s) => ({ ...s, notes: typeof s.notes === 'string' ? s.notes : '' }));
  S.samples = ((samples && samples.skills) || []).map((s) => ({ ...s, sample: true })); S.shelf = [...S.samples.filter((s) => !mine.some((m) => m.id === s.id)), ...mine]; if (!S.shelf.length) S.shelf = [blank()]; S.at = S.shelf[0].id;
  for (const s of S.samples) if (s.said) S.said[`${s.id}|home`] = { notes: s.notes, check: s.file.check, before: { text: s.said.before }, after: { text: s.said.after, ...FORM.judge(s.form, s.notes, s.said.after) } };
  render(); draw(); saving();
  $('shelf').addEventListener('click', (e) => { const b = e.target.closest('.tile'); if (!b || S.busy) return; if (b.id === 'add') { const s = blank(); S.shelf.push(s); S.at = s.id; } else S.at = b.dataset.id; draw(); if (b.id === 'add') $('name').focus(); });
  $('rows').addEventListener('input', (e) => { const t = e.target, s = here(); if (!s || t.dataset.i === undefined) return; s.rows[t.dataset.i][t.dataset.k] = t.value; s.touched = true; remember(); result(); });
  $('rows').addEventListener('click', (e) => { const b = e.target.closest('.x'), s = here(); if (!b || !s || S.busy) return; s.rows.splice(Number(b.dataset.x), 1); if (!s.rows.length) s.rows.push(['', '']); s.touched = true; remember(); draw(); });
  $('more').addEventListener('click', () => { const s = here(); if (!s || S.busy) return; if (s.rows.length >= FORM.MOST) { note(`${FORM.MOST} examples are the most it reads.`); return; } s.rows.push(['', '']); draw(); });
  $('name').addEventListener('input', () => { const s = here(); if (s) { s.name = $('name').value; s.touched = true; remember(); shelf(); } }); $('notes').addEventListener('input', () => { const s = here(); if (s) { s.notes = $('notes').value.trim(); result(); } });
  $('ais').addEventListener('click', (e) => { const b = e.target.closest('.ai'); if (b && !S.busy) { S.ai = b.dataset.ai; result(); } });
  $('make').addEventListener('click', make); $('use').addEventListener('click', use); $('halt').addEventListener('click', () => { S.stop = true; }); $('save').addEventListener('click', save); $('copy').addEventListener('click', copyAnswer); $('open').addEventListener('click', () => $('file').click()); $('file').addEventListener('change', async () => { await bring($('file').files[0]); $('file').value = ''; });
  $('doorTry').addEventListener('click', watch); $('doorIn').addEventListener('click', () => admit(true)); $('doorOutBtn').addEventListener('click', () => admit(false)); $('paste').addEventListener('click', paste); $('offline').addEventListener('click', offline); $('rejudge').addEventListener('click', rejudge);
  $('drop').addEventListener('click', () => { const s = here(); if (!s || S.busy) return; if ($('drop').dataset.sure !== s.id) { $('drop').dataset.sure = s.id; note(`Press again to take ${s.name || 'this skill'} off the shelf for good. Save it as a file first if you want to keep it.`); return; } S.shelf = S.shelf.filter((x) => x !== s); if (!S.shelf.length) S.shelf = [blank()]; S.at = S.shelf[0].id; $('drop').dataset.sure = ''; remember(); draw(); note('Taken off the shelf.'); });
  for (const id of ['tMany', 'tWrite', 'tRead', 'tHour']) $(id).addEventListener('input', saving);
  S.crystal = CRYSTAL.mount($('crystal'), { energy: 0.9 });
  if (S.crystal) { render(); S.crystal.onHover((i) => { const c = S.run && S.run.verdicts[i]; if (c && c.pass !== false) $('facet').innerHTML = `<b>${c.id} ${esc(c.name)}</b> · ${c.pass === true ? 'pass' : 'sealing now'}`; }); HOUSE.bindScroll(S.crystal, 0.9); }
  if (typeof navigator !== 'undefined' && navigator.serviceWorker && location.protocol.startsWith('http')) navigator.serviceWorker.register('studio-sw.js').catch(() => {});
  HOUSE.reveal(document); HOUSE.light(document);
})();
window.__build = { ready, S, draw, make, use, write, brain, dockOf, maker, bring, rejudge, offline, MODEL, DOCK, FORM, FRAME, MAKE, SENSE, AIS, KEYS };

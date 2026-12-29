// app.js: the page. The kernels above it are this build's gated code, inlined byte for byte; the house kit draws.
// data/results.json is what src/claims.mjs made of the two recorded runs (a test holds it to them); "Mark it again"
// fetches the runs themselves and rules on them here.
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const getJSON = async (p) => { try { const r = await fetch(p); return r.ok ? await r.json() : null; } catch { return null; } };
const SEALING = '<span class="tag gd">sealing now</span>';
const { BRAIN } = MODEL, MAKE = { layer: 13, strength: 0.5 };
const S = { results: null, shelf: [], on: new Set(), brain: null, busy: false, stop: false, asked: [], crystal: null, examples: [] };
const START = [['How do I cook pasta?', 'Ah, pasta! First, a great roaring pot of salted water, my friend. In it goes, ten minutes, and there you have it: dinner, and a splendid one!'], ['Why do ships have lights?', 'Ah, a marvellous question, my friend! At night the sea is black as ink, and those little lights shout to every other ship: here I am, mind out!'], ['How do I clean a window?', 'Ah, my friend, nothing simpler! A splash of vinegar, a soft old cloth, round and round you go, and what a splendid view you will have!']];

function render() {
  const R = S.results, v = R ? R.verdicts : [...CLAIMS.verdicts(null), COPY.verdict(null)], rc = R ? R.receipts : [];
  $('receipts').innerHTML = rc.length ? rc.map((r) => `<div class="stat reveal"><div class="n"><span class="was">${esc(r.was)}</span><span class="arrow">→</span><span class="now">${esc(r.now)}</span></div><div class="lab">${esc(r.label)}</div><a class="src" href="data/run-copy.json">receipt: the recorded exam ↗</a></div>`).join('') : `<div class="stat reveal"><div class="n"><span class="wait">—</span></div><div class="lab">The sealed exam. ${SEALING}</div></div>`;
  $('claimStack').innerHTML = v.map((c) => `<div class="srow ${c.pass === false ? 'red' : c.pass === null ? 'gold' : ''}"><div class="d">${c.id}</div><div class="nm"><b>${esc(c.name)}</b><span>${esc(c.bar)}. ${esc(c.result)}</span>${c.pass === true ? '<span class="tag cy">pass</span>' : c.pass === false ? '<span class="tag rd">fail · kept</span>' : SEALING}</div></div>`).join('') + (R ? `<div class="srow red"><div class="d">Cost</div><div class="nm"><b>It thinks less clearly with a skill loaded</b><span>Sums right, of ${R.maths.n}: ${R.maths.base} as it is. ${R.maths.with.map((m) => `${esc(m.title)} ${m.right}`).join(', ')}.</span><span class="tag rd">open · the next round's work</span></div></div>` : '');
  const n = (p) => v.filter((c) => c.pass === p).length;
  $('facet').innerHTML = R ? `${n(true)} claims passed · ${n(false)} failed and kept · point at a face` : 'Sealing now · the gold faces are its claims';
  if (R) {
    $('marks').innerHTML = `<tr><th>Skill</th><th>As it is</th><th>Skill loaded</th><th>Asked outright, no file</th><th>Best random file</th><th>Shuffled file</th><th>One byte a number</th><th>One bit a number</th><th>16-bit copy, loaded</th><th>Bigger AI, loaded</th></tr>${R.table.map((r) => `<tr><td>${esc(r.title)}</td><td>${r.base}</td><td class="on">${r.on}</td><td>${r.prompt}</td><td>${r.random}</td><td>${r.shuffled}</td><td>${r.int8}</td><td>${r.bit1}</td><td class="on">${r.smallOn}</td><td class="on">${r.largeOn}</td></tr>`).join('')}<tr><td>Sums right, of ${R.maths.n}</td><td>${R.maths.base}</td><td colspan="8" style="text-align:left">${R.maths.with.map((m) => `${esc(m.title)} ${m.right}`).join(' · ')}</td></tr>`;
    $('sums').textContent = `It got ${R.maths.base} of ${R.maths.n} sums right as it is, and between ${Math.min(...R.maths.with.map((m) => m.right))} and ${Math.max(...R.maths.with.map((m) => m.right))} with a skill loaded.`;
    const inExam = (k) => ['french', 'spanish', 'analogy'].map((x) => R.table.find((r) => r.skill === x)[k]).join(', ');
    $('askedRow').textContent = inExam('prompt'); $('fileRow').textContent = inExam('on');
    $('dissolved').innerHTML = `<p><b>Taken off the shelf.</b></p>${R.dissolved.map((d) => `<p><b>${esc(d.title)}.</b> ${esc(d.why)}</p>`).join('')}`;
  }
  if (S.crystal) S.crystal.setFaces(Array.from({ length: 32 }, (_, i) => (v[i] ? (v[i].pass === true ? 1 : v[i].pass === false ? 3 : 2) : 0)));
}

// ---- the shelf
const loaded = () => S.shelf.filter((s) => S.on.has(s.id));
function shelf() {
  $('shelf').innerHTML = S.shelf.map((s) => `<button type="button" class="cart" data-id="${esc(s.id)}" aria-pressed="${S.on.has(s.id)}"><b>${esc(s.title)}</b><span>${esc(s.what)}</span><i>${esc(s.note)}</i></button>`).join('') || 'The shelf is empty.';
  const names = loaded().map((s) => s.title).join(' + ');
  if (!S.busy) $('whoB').textContent = names || 'nothing loaded yet';
}
// before the AI is on this machine, the two boxes show what it wrote in the exam
function recorded() {
  const [s] = loaded(), e = s && s.sample;
  if (S.brain || S.busy) return;
  $('outA').textContent = e ? e.plain : 'Pick a skill.'; $('outB').textContent = e ? e.skilled : 'Pick a skill, or ask your own question.';
  $('whoA').textContent = 'recorded in the sealed exam'; $('whoB').textContent = e ? `${s.title} · recorded in the sealed exam` : 'nothing loaded yet';
  if (e) $('ask').value = e.question;
}
function toggle(id) { if (S.on.has(id)) S.on.delete(id); else { if (!S.brain) S.on.clear(); S.on.add(id); } shelf(); recorded(); }
function addSkill(u, note, what) {
  if (u.model !== BRAIN.name || u.vector.length !== BRAIN.d || u.layer >= BRAIN.layers) return `${u.name} was made for a different AI.`;
  const id = `own-${S.shelf.length}`;
  S.shelf.push({ id, title: u.name, what, note, layer: u.layer, vector: u.vector }); S.on.clear(); S.on.add(id); shelf(); recorded();
  return '';
}

// ---- the AI
const say = (t, share) => { $('state').textContent = t; $('bar').hidden = share === undefined; $('barIn').style.width = `${Math.round((share || 0) * 100)}%`; };
async function brain() { if (!S.brain) S.brain = await MODEL.openBrain({ say, bpe: BPE }); return S.brain; }
function working(on) { S.busy = on; for (const id of ['go', 'learnIt']) $(id).disabled = on; $('halt').disabled = !on; }
async function ask() {
  const question = $('ask').value.trim(), use = loaded(), strength = Number($('loud').value) / 100;
  if (!question) { say('Type a question first.'); return; }
  if (S.busy) return;
  const st = SKILL.stack(use.map((s) => ({ name: s.title, layer: s.layer, vector: s.vector, strength })), BRAIN.d, BRAIN.layers);
  if (!st.ok) { say(st.why); return; }
  working(true); S.stop = false;
  try {
    const ai = await brain(), stop = () => S.stop, names = use.map((s) => s.title).join(' + ') || 'nothing loaded';
    $('outA').textContent = ''; $('outB').textContent = ''; $('whoA').textContent = 'writing'; $('whoB').textContent = `${names} · waiting`;
    say(`Running on ${ai.device}. Published weights, fingerprint ${ai.sha.slice(0, 12)}, unchanged.`);
    const a = await ai.answer(question, new Float32Array(BRAIN.d * BRAIN.layers), { stop, onText: (t) => { $('outA').textContent = t; } });
    $('whoA').textContent = `${a.tokens} words and marks in ${(a.ms / 1000).toFixed(1)} s`; $('whoB').textContent = `${names} · writing`;
    const b = await ai.answer(question, st.steer, { stop, onText: (t) => { $('outB').textContent = t; } });
    $('whoB').textContent = `${names} · ${b.tokens} words and marks in ${(b.ms / 1000).toFixed(1)} s`;
    S.asked.push({ question, skills: use.map((s) => s.title), strength, plain: a.text, skilled: b.text, stopped: S.stop });
  } catch (e) { say(e.message); $('whoA').textContent = $('whoB').textContent = 'not run'; }
  working(false);
}
function keep(name, data) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function save() {
  if (!S.asked.length) { $('saved').textContent = 'Ask something first: there is nothing to save yet.'; return; }
  keep('fallstate-answers.json', { model: BRAIN.name, weights: BRAIN.sha256, answers: S.asked }); $('saved').textContent = `Saved ${S.asked.length} question${S.asked.length === 1 ? '' : 's'}, with both answers.`;
}
function saveSkill() {
  const [s] = loaded();
  if (!s) { $('saved').textContent = 'Load a skill first.'; return; }
  const p = SKILL.pack({ name: s.title, model: BRAIN.name, layer: s.layer, vector: s.vector });
  if (!p.ok) { $('saved').textContent = p.why; return; }
  keep(`${s.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'my'}.skill.json`, p.file); $('saved').textContent = `Saved ${s.title}: ${(JSON.stringify(p.file).length / 1024).toFixed(1)} KB.`;
}
async function openFile(f) {
  if (!f) return;
  const u = f.size > 200000 ? { ok: false, why: 'that file is too large to be a skill' } : SKILL.unpack(await f.text());
  $('saved').textContent = u.ok ? addSkill(u, 'from your file', 'Opened from a file on this machine.') || `${u.name} is on the shelf.` : `Not opened: ${u.why}.`;
}

// ---- make your own
function examples() { $('examples').innerHTML = S.examples.map(([q, a], i) => `<div class="ex"><textarea data-i="${i}" data-k="0" aria-label="Question ${i + 1}" placeholder="A question">${esc(q)}</textarea><textarea data-i="${i}" data-k="1" aria-label="Your answer ${i + 1}" placeholder="Your answer, in your voice">${esc(a)}</textarea></div>`).join(''); }
async function make() {
  const pairs = S.examples.map(([q, a]) => [q.trim(), a.trim()]).filter(([q, a]) => q && a), name = $('skillName').value.trim(), tell = (t) => { $('learnOut').textContent = t; };
  if (!name) { tell('Give your skill a name.'); return; }
  if (pairs.length < 2) { tell('Write at least two questions, each with your answer.'); return; }
  if (S.busy) return;
  working(true); S.stop = false;
  try {
    tell('Bringing the AI to this machine.');
    const ai = await brain(), none = new Float32Array(BRAIN.d * BRAIN.layers), styled = [], plain = [];
    for (const [i, [q, a]] of pairs.entries()) {
      if (S.stop) { tell('Stopped. No skill was made.'); working(false); return; }
      tell(`Example ${i + 1} of ${pairs.length}: the AI writes its own answer, then reads yours.`);
      const own = await ai.answer(q, none, { limit: 48 });
      plain.push(await ai.state(q, own.text || 'I do not know.')); styled.push(await ai.state(q, a));
    }
    const r = LEARN.learn({ styled, plain, d: BRAIN.d, layer: MAKE.layer, strength: MAKE.strength });
    if (r.ok) { addSkill({ name, model: BRAIN.name, layer: MAKE.layer, vector: Float32Array.from(r.vector) }, `yours · ${pairs.length} examples`, 'Made here, from your answers.'); tell(`${name} is made and on your shelf. Your examples pull ${Math.round(r.agree * 100)}% the same way. Ask it something above.`); }
    else tell(`No skill was made: ${r.why}.`);
  } catch (e) { tell(e.message); }
  working(false);
}

async function rejudge() {
  const out = $('rejudgeOut'); out.textContent = 'Fetching every answer.';
  const [small, large, copy] = await Promise.all(['small', 'large', 'copy'].map((x) => getJSON(`data/run-${x}.json`)));
  if (!small || !large || !copy) { out.textContent = 'The recorded exams would not load.'; return; }
  const v = [...CLAIMS.verdicts({ small, large }), COPY.verdict(copy)], same = JSON.stringify(v) === JSON.stringify(S.results && S.results.verdicts), n = [small, large, copy].reduce((a, r) => a + r.answers.length, 0);
  out.innerHTML = `<span class="pass">${n.toLocaleString('en-GB')} answers marked here.</span> ${v.map((c) => `${c.id} ${c.pass === true ? 'pass' : c.pass === false ? 'FAIL' : 'pending'}`).join(', ')}. ${same ? 'The same as the page says.' : 'NOT the same as the page says.'}`;
}

function saving() {
  const n = (id) => ($(id).value.trim() === '' ? NaN : Number($(id).value)), mb = (b) => (b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : `${Math.round(b / 1e6)} MB`), whole = (x) => Math.round(x).toLocaleString('en-GB');
  const w = WORTH.worth({ voices: n('wVoices'), questions: n('wAsks'), tokens: n('wTokens'), price: n('wRate') }, { model: BRAIN.bytes, skill: S.shelf.length ? S.shelf[0].bytes : 0 });
  $('worthOut').textContent = w.ok ? `${whole(w.yearTokens)} tokens of instructions a year that no longer need sending${w.yearMoney ? `: ${whole(w.yearMoney)} a year at what you pay` : ''}. Every voice trained into its own copy of this AI: ${mb(w.copies)}. One AI and the files: ${mb(w.files)}. A file is ${whole(w.times)} times smaller than a copy.` : w.why;
}

const ready = (async () => {
  const published = await getJSON('data/published.json');
  S.results = published && published.run ? await getJSON('data/results.json') : null;   // asked for only when it is on file
  const list = await getJSON('skills/shelf.json');
  for (const s of list || []) { const u = SKILL.unpack(await getJSON(`skills/${s.id}.skill.json`)); if (u.ok) S.shelf.push({ ...s, note: `${(s.bytes / 1024).toFixed(1)} KB · layer ${u.layer + 1}`, layer: u.layer, vector: u.vector }); }
  if (S.shelf.length) S.on.add((S.shelf.find((s) => s.id === 'spanish') || S.shelf[0]).id);
  S.examples = START.map((x) => [...x]);
  render(); shelf(); recorded(); examples();
  $('shelf').addEventListener('click', (e) => { const b = e.target.closest('.cart'); if (b && !S.busy) { toggle(b.dataset.id); const again = $('shelf').querySelector(`[data-id="${b.dataset.id}"]`); if (again) again.focus(); } });
  $('loud').addEventListener('input', () => { $('loudOut').textContent = `${$('loud').value}%`; });
  for (const id of ['wVoices', 'wAsks', 'wTokens', 'wRate']) $(id).addEventListener('input', saving);
  saving();
  $('go').addEventListener('click', ask);
  $('ask').addEventListener('keydown', (e) => { if (e.key === 'Enter') ask(); });
  $('halt').addEventListener('click', () => { S.stop = true; });
  $('save').addEventListener('click', save);
  $('saveSkill').addEventListener('click', saveSkill);
  $('openFile').addEventListener('click', () => $('file').click());
  $('file').addEventListener('change', async () => { await openFile($('file').files[0]); $('file').value = ''; });
  $('examples').addEventListener('input', (e) => { const t = e.target; if (t.dataset.i !== undefined) S.examples[t.dataset.i][t.dataset.k] = t.value; });
  $('more').addEventListener('click', () => { if (S.examples.length < 12) { S.examples.push(['', '']); examples(); } else $('learnOut').textContent = 'Twelve examples is plenty.'; });
  $('learnIt').addEventListener('click', make);
  $('rejudge').addEventListener('click', rejudge);
  S.crystal = CRYSTAL.mount($('crystal'), { energy: 0.9 });
  if (S.crystal) { render(); S.crystal.onHover((i) => { const c = S.results && S.results.verdicts[i]; if (c) $('facet').innerHTML = `<b>${c.id} ${esc(c.name)}</b> · ${c.pass === true ? 'pass' : c.pass === false ? 'FAIL, kept' : 'sealing now'}`; }); HOUSE.bindScroll(S.crystal, 0.9); }
  HOUSE.reveal(document); HOUSE.light(document);
})();
window.__build = { ready, S, render, rejudge, ask, make, openFile, MODEL };

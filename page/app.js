// app.js: the page. The kernels above it are this build's gated code, inlined byte for byte; the house kit draws.
// data/results.json is what the gated rules made of the recorded exams; "Mark it again" fetches the exams themselves and
// rules on them here.
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const getJSON = async (p) => { try { const r = await fetch(p); return r.ok ? await r.json() : null; } catch { return null; } };
const SEALING = '<span class="tag gd">sealing now</span>';
const { BRAIN } = MODEL, MAKE = { layer: 10, strength: 0.15, rule: 'hold' };
const S = { results: null, shelf: [], on: new Set(), brain: null, busy: false, stop: false, asked: [], crystal: null, examples: [] };
const START = [['How do I cook pasta?', 'Ah, pasta! First, a great roaring pot of salted water, my friend. In it goes, ten minutes, and there you have it: dinner, and a splendid one!'], ['Why do ships have lights?', 'Ah, a marvellous question, my friend! At night the sea is black as ink, and those little lights shout to every other ship: here I am, mind out!'], ['How do I clean a window?', 'Ah, my friend, nothing simpler! A splash of vinegar, a soft old cloth, round and round you go, and what a splendid view you will have!']];

const NOW = 8, LIT = 30;   // the first eight claims are this round's; the rest are the rounds before, kept as they fell. The crystal has 32 faces: rounds 3 to 6 light 30
function render() {
  const R = S.results, v = R ? R.verdicts : [...ROUND6.verdicts(null), ...ROUND5.verdicts(null)], rc = R ? R.receipts : [];
  $('receipts').innerHTML = rc.length ? rc.map((r) => `<div class="stat reveal"><div class="n"><span class="was">${esc(r.was)}</span><span class="arrow">→</span><span class="now">${esc(r.now)}</span></div><div class="lab">${esc(r.label)}</div><a class="src" href="data/exam-6.json">receipt: the recorded exam ↗</a></div>`).join('') : `<div class="stat reveal"><div class="n"><span class="wait">—</span></div><div class="lab">The sealed exam. ${SEALING}</div></div>`;
  const row = (c) => `<div class="srow ${c.pass === false ? 'red' : c.pass === null ? 'gold' : ''}"><div class="d">${c.id}</div><div class="nm"><b>${esc(c.name)}</b><span>${esc(c.bar)}. ${esc(c.result)}</span>${c.pass === true ? '<span class="tag cy">pass</span>' : c.pass === false ? '<span class="tag rd">fail · kept</span>' : SEALING}</div></div>`;
  $('claimStack').innerHTML = v.slice(0, NOW).map(row).join('');
  $('firstStack').innerHTML = v.slice(NOW).map(row).join('') || SEALING;
  const n = (p) => v.slice(0, NOW).filter((c) => c.pass === p).length;
  $('facet').innerHTML = R ? `${n(true)} claims passed${n(false) ? ` · ${n(false)} failed and kept` : ''} · point at a face` : 'Sealing now · the gold faces are its claims';
  if (R) {
    const T = R.table, M = R.sums, cells = (k) => T.map((r) => `<td>${k(r)}</td>`).join(''), line = (name, k, on = false) => `<tr><td>${name}</td>${on ? cells(k).replaceAll('<td>', '<td class="on">') : cells(k)}</tr>`, head = `<tr><th></th>${T.map((r) => `<th>${esc(r.title)}</th>`).join('')}</tr>`;
    const G = R.law, voices = { letter: 'Client letter', note: 'Partner note', plain: 'Plain English' }, G$ = (k) => G.marks.map((r) => `<td>${k(r)}</td>`).join(''), G1 = (name, k, on = false) => `<tr><td>${name}</td>${on ? G$(k).replaceAll('<td>', '<td class="on">') : G$(k)}</tr>`, by = (k) => G.marks.map((r) => r[k]).join(', ');
    $('lawMarks').innerHTML = `<tr><th></th>${G.marks.map((r) => `<th>${voices[r.mode]}</th>`).join('')}</tr>` + G1('No file: in the voice', (r) => r.bareVoice) + G1('With the file, first try: in the voice', (r) => r.voice) + G1('Right first time, no file', (r) => r.bare) + G1('Right first time, told how in words', (r) => r.asked) + G1('Right first time, a bigger AI told in words', (r) => r.big) + G1('Right first time, with the file', (r) => r.first, true) + G1('Rewritten by the AI, all tries and both checks', (r) => r.ai, true) + G1('Given as the clause with the names swapped', (r) => r.swap) + G1('Held back', (r) => G.n - r.said) + G1('Said, and keeps the law when read', (r) => `${r.read} of ${r.said}`, true);
    $('checkerNow').textContent = `${G.checker.stopped} of ${G.checker.broken} broken sentences were stopped. ${G.checker.lit} more got through with the changed word lit for the reader. ${G.checker.passed} of ${G.checker.right} right sentences went through.`;
    $('toldRow').textContent = by('asked'); $('filesRow').textContent = by('first'); $('readerNow').textContent = Math.round(100 * G.reader.byHand); $('readerMade').textContent = G.reader.made.toLocaleString('en-GB');
    $('marks').innerHTML = head + line('As it is', (r) => r.base) + line('Skill loaded', (r) => r.on, true) + line('Best of ten random files, just as loud', (r) => r.random) + line('Trained the same way on plain answers', (r) => r.placebo) + line('Thinks first, but no file', (r) => r.twice) + line('Thinks first, then asked outright', (r) => r.asked) + line('One byte a number', (r) => r.int8) + line('Stays with its first thought', (r) => r.stays, true) + line("The same, with round 4's file", (r) => r.before.stays) + line('Uses your word, of its right answers', (r) => `${r.own} of ${r.ownRight}`, true);
    $('sumMarks').innerHTML = head + line(`Sums right as it is, of ${M.n}`, (r) => r.sumsBase) + line('Skill loaded', (r) => r.sums, true) + line('Right, and said properly', (r) => r.proper, true) + line("The same, with round 4's file", (r) => r.before.proper) + line('The same, with the word list left out', (r) => r.bare) + line('Thinks first, but no file', (r) => r.sumsTwice) + line('Thinks first, then asked outright', (r) => r.sumsAsked) + line(`Kinds it never practised, of ${M.fresh}: as it is`, (r) => r.newBase) + line('The same, skill loaded', (r) => r.sumsNew, true) + line('Of those, said properly', (r) => r.properNew, true) + line("The same, with round 4's file", (r) => r.before.properNew);
    $('firstMarks').innerHTML = head + ['Round 1: shows the skill, in 100', 'Round 2: shows the skill'].map((t, i) => line(t, (r) => r.was[i].on)).join('') + line('Round 3: shows the skill', (r) => r.was[2].on) + line('Round 4: shows the skill', (r) => r.was[3].on) + line('Round 5: shows the skill', (r) => r.on, true) + line('Round 1: sums kept, % of the AI alone', (r) => r.was[0].sums) + line('Round 2: sums kept, its sealed marks', (r) => r.was[1].sums) + line("Round 2: sums kept, by this round's fairer rule", (r) => r.was[1].fair) + line('Round 3: sums kept', (r) => r.was[2].sums) + line('Round 4: sums kept', (r) => r.was[3].sums) + line('Round 5: sums kept', (r) => r.kept, true);
    $('sums').textContent = `Of ${M.n} fresh sums it gets ${M.base} right as it is. With a skill loaded: ${T.map((r) => `${r.title} ${r.sums}`).join(', ')}.`;
    $('twiceSums').textContent = M.twice; $('backwards').textContent = M.backwards; $('strict').textContent = `${Math.min(...M.strict)} to ${Math.max(...M.strict)}`; $('properNow').textContent = T.map((r) => `${r.title} ${r.proper} of ${r.sums}`).join(', '); $('staysNow').textContent = T.map((r) => `${r.title} ${r.stays}`).join(', '); $('wordsNow').textContent = `${R.words.now.right} of ${R.words.now.of}`; $('wordsWas').textContent = `${R.words.was.right} of ${R.words.was.of}`; $('wordsEarly').textContent = `${R.words.now.early} of the ${R.words.now.right}`; $('wordsAsked').textContent = `${R.words.asked.right} of ${R.words.asked.of}`; $('fairNow').textContent = R.fairer.map((f) => `${f.title} ${f.n} of ${f.of}`).join(', '); $('ownNow').textContent = T.map((r) => `${r.title} ${r.own} of ${r.ownRight}`).join(', ');
    $('askedRow').textContent = T.map((r) => r.asked).join(', '); $('fileRow').textContent = T.map((r) => r.on).join(', '); $('rowNames').textContent = T.map((r) => r.title.toLowerCase()).join(', ');
    $('dissolved').innerHTML = `<p><b>Taken off the shelf.</b></p>${R.dissolved.map((d) => `<p><b>${esc(d.title)}.</b> ${esc(d.why)}</p>`).join('')}`;
  }
  if (S.crystal) S.crystal.setFaces(Array.from({ length: 32 }, (_, i) => (i < LIT && v[i] ? (v[i].pass === true ? 1 : v[i].pass === false ? 3 : 2) : 0)));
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
  if (awake() || S.busy) return;
  $('outA').textContent = e ? e.plain : 'Pick a skill.'; $('outB').textContent = e ? e.skilled : 'Pick a skill, or ask your own question.';
  $('whoA').textContent = 'recorded in the sealed exam'; $('whoB').textContent = e ? `${s.title} · recorded in the sealed exam` : 'nothing loaded yet';
  if (e) $('ask').value = e.question;
}
const awake = () => !!S.brain && S.brain.spec === BRAIN;   // the studio's own AI is here: the law desk's does not count
function toggle(id) { if (S.on.has(id)) S.on.delete(id); else { if (!awake()) S.on.clear(); S.on.add(id); } shelf(); recorded(); }
function addSkill(u, note, what) {
  if (u.model !== BRAIN.name || u.vector.length !== BRAIN.d || u.layer >= BRAIN.layers) return `${u.name} was made for a different AI.`;
  const id = `own-${S.shelf.length}`;
  S.shelf.push({ id, title: u.name, what, note: note || `${u.rule === 'hold' ? 'balance point' : 'push'} · layer ${u.layer + 1}`, layer: u.layer, rule: u.rule, thinks: u.thinks === true, vector: u.vector, words: u.words || {} }); S.on.clear(); S.on.add(id); shelf(); recorded();
  return '';
}

// ---- the AI
const say = (t, share) => { $('state').textContent = t; $('bar').hidden = share === undefined; $('barIn').style.width = `${Math.round((share || 0) * 100)}%`; };
async function brain(tell = say, spec = BRAIN) {   // one at a time: the skills use the small AI, the law desk the bigger one
  if (S.brain && S.brain.spec !== spec) { const was = S.brain; S.brain = null; await was.close(); }
  if (!S.brain) S.brain = await MODEL.openBrain({ say: tell, bpe: BPE, spec });
  return S.brain;
}
function working(on) { S.busy = on; for (const id of ['go', 'learnIt', 'lawGo']) $(id).disabled = on; $('halt').disabled = !on; }
// the words a question can use: each loaded skill's own list, and yours on top
function words(use) { const mine = WORDS.read($('words').value); return mine.ok ? { ok: true, book: Object.assign({}, ...use.map((s) => s.words), mine.book) } : mine; }
async function ask() {
  const question = $('ask').value.trim(), use = loaded(), strength = Number($('loud').value) / 100;
  if (!question) { say('Type a question first.'); return; }
  if (S.busy) return;
  const st = SKILL.stack(use.map((s) => ({ name: s.title, layer: s.layer, rule: s.rule, vector: s.vector, strength })), BRAIN.d, BRAIN.layers);
  if (!st.ok) { say(st.why); return; }
  const list = words(use);
  if (!list.ok) { say(`Your words: ${list.why}`); return; }
  working(true); S.stop = false;
  try {
    const ai = await brain(), stop = () => S.stop, names = use.map((s) => s.title).join(' + ') || 'nothing loaded';
    $('outA').textContent = ''; $('outB').textContent = ''; $('whoA').textContent = 'writing'; $('whoB').textContent = `${names} · waiting`;
    say(`Running on ${ai.device}. Published weights, fingerprint ${ai.sha.slice(0, 12)}, unchanged.`);
    const a = await ai.answer(question, null, { stop, limit: THINK.THOUGHT, onText: (t) => { $('outA').textContent = t; } });
    $('whoA').textContent = `${a.tokens} words and marks in ${(a.ms / 1000).toFixed(1)} s`; $('whoB').textContent = `${names} · writing`;
    // the plain answer is the thought: a file that practised it speaks from there, and one made on this page speaks at once
    // and the words it needs go after the thought; a listed word it has begun is finished as listed
    const told = use.length ? WORDS.tell(question, a.text, list.book) : '', said = told ? WORDS.need(`${question} ${a.text}`, list.book).map(([, w]) => w) : [];
    const lean = (made, spelt) => WORDS.lean(made, spelt, { ...WORDS.LEAN, first: WORDS.need(question, list.book).length });
    const b = await ai.answer(told || use.some((s) => s.thinks) ? THINK.beside(question, a.text) + told : question, st, { stop, limit: THINK.THOUGHT, use: said, lean, onText: (t) => { $('outB').textContent = t; } });
    $('whoB').textContent = `${names} · ${b.tokens} words and marks in ${(b.ms / 1000).toFixed(1)} s`;
    S.asked.push({ question, skills: use.map((s) => s.title), strength, words: told.trim(), plain: a.text, skilled: b.text, stopped: S.stop });
  } catch (e) { say(e.message); $('whoA').textContent = $('whoB').textContent = 'not run'; }
  working(false);
}
function keep(name, data) {
  const text = typeof data === 'string', a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text ? data : JSON.stringify(data, null, 1)], { type: text ? 'text/plain' : 'application/json' })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function save() {
  if (!S.asked.length) { $('saved').textContent = 'Ask something first: there is nothing to save yet.'; return; }
  keep('fallstate-answers.json', { model: BRAIN.name, weights: BRAIN.sha256, answers: S.asked }); $('saved').textContent = `Saved ${S.asked.length} question${S.asked.length === 1 ? '' : 's'}, with both answers.`;
}
function saveSkill() {
  const [s] = loaded();
  if (!s) { $('saved').textContent = 'Load a skill first.'; return; }
  const list = words([s]);
  if (!list.ok) { $('saved').textContent = `Your words: ${list.why}`; return; }
  const p = SKILL.pack({ name: s.title, model: BRAIN.name, layer: s.layer, rule: s.rule, thinks: s.thinks, vector: s.vector, words: list.book });
  if (!p.ok) { $('saved').textContent = p.why; return; }
  keep(`${s.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'my'}.skill.json`, p.file); $('saved').textContent = `Saved ${s.title}: ${(JSON.stringify(p.file).length / 1024).toFixed(1)} KB, words in its list: ${Object.keys(list.book).length}.`;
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
    const ai = await brain(), styled = [], plain = [];
    for (const [i, [q, a]] of pairs.entries()) {
      if (S.stop) { tell('Stopped. No skill was made.'); working(false); return; }
      tell(`Example ${i + 1} of ${pairs.length}: the AI writes its own answer, then reads yours.`);
      const own = await ai.answer(q, null, { limit: 48 });
      plain.push(await ai.state(q, own.text || 'I do not know.')); styled.push(await ai.state(q, a));
    }
    const r = LEARN.learn({ styled, plain, d: BRAIN.d, ...MAKE });
    if (r.ok) { addSkill({ name, model: BRAIN.name, layer: MAKE.layer, rule: r.rule, vector: Float32Array.from(r.vector) }, `yours · ${pairs.length} examples`, 'Made here, from your answers.'); tell(`${name} is made and on your shelf. Your examples pull ${Math.round(r.agree * 100)}% the same way. Ask it something above.`); }
    else tell(`No skill was made: ${r.why}.`);
  } catch (e) { tell(e.message); }
  working(false);
}

async function rejudge() {
  const out = $('rejudgeOut'); out.textContent = 'Fetching every answer.';
  const [six, sixQ, broken, five, fiveQ, book, now, asked, last, lastQ, exam, Q, small, large, copy] = await Promise.all(['data/exam-6.json', 'data/questions-6.json', 'data/broken-6.json', 'data/exam-5.json', 'data/questions-5.json', 'data/words-5.json', 'data/exam-4.json', 'data/questions-4.json', 'data/exam-3.json', 'data/questions-3.json', 'data/exam-2.json', 'data/questions-2.json', 'data/run-small.json', 'data/run-large.json', 'data/run-copy.json'].map(getJSON));
  if (!six || !sixQ || !broken || !five || !fiveQ || !book || !now || !asked || !last || !lastQ || !exam || !Q || !small || !large || !copy) { out.textContent = 'The recorded exams would not load.'; return; }
  const v = [...ROUND6.verdicts(six, sixQ, broken), ...ROUND5.verdicts(five, fiveQ, book), ...ROUND4.verdicts(now, asked), ...ROUND3.verdicts(last, lastQ), ...ROUND.verdicts(exam, Q), ...CLAIMS.verdicts({ small, large }), COPY.verdict(copy)], same = JSON.stringify(v) === JSON.stringify(S.results && S.results.verdicts), n = [five, now, last, exam, small, large, copy].reduce((a, r) => a + r.answers.length + (r.sums || []).length + (r.own || []).length, Object.values(six.texts).flat().filter(Boolean).length);
  out.innerHTML = `<span class="pass">${n.toLocaleString('en-GB')} answers marked here.</span> ${v.map((c) => `${c.id} ${c.pass === true ? 'pass' : c.pass === false ? 'FAIL' : 'pending'}`).join(', ')}. ${same ? 'The same as the page says.' : 'NOT the same as the page says.'}`;
}

const num = (id) => ($(id).value.trim() === '' ? NaN : Number($(id).value));
function saving() {
  const h = WORTH.hours({ clauses: num('tClauses'), write: num('tWrite'), read: num('tRead'), hour: num('tHour') }); $('timeOut').textContent = h.ok ? `${Math.round(h.year).toLocaleString('en-GB')} hours a year back${h.money ? `: ${Math.round(h.money).toLocaleString('en-GB')} a year at what an hour costs you` : ''}, over 48 working weeks.` : h.why;
  const n = (id) => ($(id).value.trim() === '' ? NaN : Number($(id).value)), mb = (b) => (b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : `${Math.round(b / 1e6)} MB`), whole = (x) => Math.round(x).toLocaleString('en-GB');
  const w = WORTH.worth({ voices: n('wVoices'), questions: n('wAsks'), tokens: n('wTokens'), price: n('wRate') }, { model: BRAIN.bytes, skill: S.shelf.length ? S.shelf[0].bytes : 0 });
  $('worthOut').textContent = w.ok ? `${whole(w.yearTokens)} tokens of instructions a year that no longer need sending${w.yearMoney ? `: ${whole(w.yearMoney)} a year at what you pay` : ''}. Every voice trained into its own copy of this AI: ${mb(w.copies)}. One AI and the files: ${mb(w.files)}. A file is ${whole(w.times)} times smaller than a copy.` : w.why;
}

const ready = (async () => {
  const published = await getJSON('data/published.json');
  S.results = published && published.run ? await getJSON('data/results.json') : null;   // asked for only when it is on file
  const list = await getJSON('skills/shelf.json');
  for (const s of list || []) { const u = SKILL.unpack(await getJSON(`skills/${s.id}.skill.json`)); if (u.ok) S.shelf.push({ ...s, note: `${(s.bytes / 1024).toFixed(1)} KB · layer ${u.layer + 1}`, layer: u.layer, rule: u.rule, thinks: u.thinks, vector: u.vector, words: u.words || {} }); }
  if (S.shelf.length) S.on.add((S.shelf.find((s) => s.id === 'spanish') || S.shelf[0]).id);
  S.examples = START.map((x) => [...x]);
  render(); shelf(); recorded(); examples();
  $('shelf').addEventListener('click', (e) => { const b = e.target.closest('.cart'); if (b && !S.busy) { toggle(b.dataset.id); const again = $('shelf').querySelector(`[data-id="${b.dataset.id}"]`); if (again) again.focus(); } });
  $('loud').addEventListener('input', () => { $('loudOut').textContent = `${$('loud').value}%`; });
  for (const id of ['tClauses', 'tWrite', 'tRead', 'tHour', 'wVoices', 'wAsks', 'wTokens', 'wRate']) $(id).addEventListener('input', saving);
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
  S.law = LAWDESK.open({ $, esc, getJSON, keep, brain, busy: () => S.busy, setBusy: working }); await S.law.ready;
  S.crystal = CRYSTAL.mount($('crystal'), { energy: 0.9 });
  if (S.crystal) { render(); S.crystal.onHover((i) => { const c = i < LIT && S.results && S.results.verdicts[i]; if (c) $('facet').innerHTML = `<b>${c.id} ${esc(c.name)}</b> · ${c.pass === true ? 'pass' : c.pass === false ? 'FAIL, kept' : 'sealing now'}`; }); HOUSE.bindScroll(S.crystal, 0.9); }
  HOUSE.reveal(document); HOUSE.light(document);
})();
window.__build = { ready, S, render, rejudge, ask, make, openFile, MODEL };

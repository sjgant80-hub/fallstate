// law.js: one checked clause, said three ways, each checked against it. Part of the page's own script: app.js
// calls LAWDESK.open({ $, esc, getJSON, keep, brain, busy }) once. The rules are src/facts.mjs, src/modes.mjs and src/release.mjs.
export const TITLES = { letter: ['To the client', 'a letter'], note: ['To the partner', 'a note'], plain: ['For anyone', 'plain English'] };
const KEY = 'fallstate-approver-1', HANDED = 'fallstate-clauses-1';
// one clause, one voice: its tries, each checked, and each passing one read back, until one is said or none is left
export async function rewrite({ ai, spec, s, reader, m, clause, parties, you, stop, onText, show = () => onText, waves }) {
  const own = VOICES.own(m, clause, you), bones = RELEASE.bones(m, clause, parties, you);
  const made = await LANES.relay(RELEASE.PLAN.length, async (k, before, beaten) => {
    const [e, whole, few] = RELEASE.PLAN[k], say = show(k + 1), done = () => stop() || beaten();
    const st = SKILL.stack([{ name: s.name, layer: s.layer, rule: s.rule, vector: s.vector, strength: e }], spec.d, spec.layers), a = await ai.answer(VOICES.ask(clause, you) + (before ? before.told : ''), st, { limit: 120, lean: ai.nudge([[own, whole], [bones, few]]), stop: done, onText: say });
    if (stop()) return null;
    const j = RELEASE.judge(m, clause, parties, you, a.text); let read = -1;
    if (j.ok && !j.swap && !beaten()) { say(`${a.text}\n\nreading it back…`); read = READER.score(await ai.look(READER.question(m, clause, you, a.text)), reader) ?? -1; }   // the second reading
    const told = RELEASE.remind(m, clause, parties, you, a.text);   // it is told what it lost
    return { ok: RELEASE.release(m, clause, parties, you, [{ text: a.text, read }], 0).by === 'ai', text: a.text, read, told: told ? `\n${told}` : '' };
  }, waves);
  return made.length ? RELEASE.release(m, clause, parties, you, made, 0) : null;
}
export function open({ $, esc, getJSON, keep, brain, busy, setBusy }) {
  const L = { files: {}, rows: [], stop: false, sample: null }, hex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
  const say = (t, share) => { $('lawState').textContent = t; $('lawBar').hidden = share === undefined; $('lawBarIn').style.width = `${Math.round((share || 0) * 100)}%`; };
  const tell = (t) => { $('lawSaved').textContent = t; };
  const card = (c, m, r) => {
    const [to, what] = TITLES[m], head = `<h4>${to}</h4>`;
    if (!r) return `<div class="box">${head}<div class="who">${c.now === m ? 'writing' : 'waiting'}</div><div class="said">${esc(c.now === m ? c.text2 || '' : '')}</div></div>`;
    const o = r.out, facts = `${o.seen} fact${o.seen === 1 ? '' : 's'} checked, none seen to move`;
    const lines = o.said ? REDLINE.redline(c.text, o.text, r.record.parties, m === 'letter' ? r.record.you : '') : { fresh: [], gone: [] }; let at = 0, text = '';
    for (const [a, b] of lines.fresh) { text += `${esc(o.text.slice(at, a))}<mark>${esc(o.text.slice(a, b))}</mark>`; at = b; }
    text += esc(o.text.slice(at));
    return `<div class="box">${head}${o.by === 'ai' ? '<span class="tag cy">said</span>' : o.said ? '<span class="tag gd">names swapped</span>' : '<span class="tag rd">held back</span>'}<div class="said">${text}</div><p class="why">${o.by === 'swap' ? `The AI’s wording was not used: ${esc(o.why[0])}. This is your clause with only the names and the set words swapped. ${facts}.` : o.said ? `${what} · ${facts}, and it passed the second reading. Read it beside your clause${lines.gone.length ? `. Left out or reworded: <b>${lines.gone.map(esc).join(', ')}</b>` : ''}` : `The clause as approved. The AI’s wording was not used: ${esc(o.why[0] || 'it was stopped')}.`}</p></div>`;
  };
  const draw = () => { $('lawOut').innerHTML = L.rows.map((c) => `<p class="from">${c.cite ? `<b>${esc(c.cite)}</b> · ` : ''}${esc(c.text)}</p><div class="ways3">${VOICES.MODES.map((m) => card(c, m, c.done[m])).join('')}</div>`).join('') || 'Nothing yet.'; };
  function names(change) {
    const a = $('lawA').value.trim(), b = $('lawB').value.trim(), was = $('lawYou').value, all = [a, b].filter(Boolean);
    $('lawYou').innerHTML = all.map((x) => `<option value="${esc(x)}">${esc(x)}</option>`).join(''); $('lawYou').value = all.includes(was) ? was : change || all[0] || '';
  }
  function found() { const p = VOICES.parties($('lawText').value); if (p.length) { $('lawA').value = p[0]; $('lawB').value = p[1] || ''; names(); } }
  async function go() {
    const list = VOICES.clauses($('lawText').value), you = $('lawYou').value, parties = [$('lawA').value.trim(), $('lawB').value.trim()].filter(Boolean);
    if (!list.length) { say('Paste a clause first.'); return; }
    if (list.length > 40) { say('Forty clauses at a time, please.'); return; }
    if (list.some((c) => c.text.length > 700)) { say('One of these lines is very long. Put each clause, or each sentence of it, on a line of its own.'); return; }
    if (!parties.length) { say('Say who the clause is between: the checker reads who must do what.'); return; }
    if (VOICES.MODES.some((m) => !L.files[m]) || !L.reader) { say('The files for this desk did not load. Open the page again.'); return; }
    if (busy()) return;
    setBusy(true); $('lawHalt').disabled = false; L.stop = false; L.rows = list.map((c) => ({ ...c, done: {} })); draw();
    try {
      const ai = await brain(say, MODEL.BIG), spec = MODEL.BIG; let n = 0;
      for (const c of L.rows) for (const m of VOICES.MODES) {
        if (L.stop) break;
        const s = L.files[m]; c.now = m;
        const out = await rewrite({ ai, spec, s, reader: L.reader, m, clause: c.text, parties, you, stop: () => L.stop, onText: (t) => { c.text2 = t; draw(); } });
        c.now = ''; c.text2 = '';
        if (out) c.done[m] = { out, record: RELEASE.receipt({ clause: c.text, cite: c.cite, parties, you, mode: m, file: s.print, brain: ai.sha, out }) };
        n += 1; draw(); say(`${n} of ${L.rows.length * 3} · running on ${ai.device}`, n / (L.rows.length * 3));
      }
      const all = L.rows.flatMap((c) => Object.values(c.done)), by = (who) => all.filter((r) => r.out.by === who).length;
      say(L.stop ? `Stopped after ${all.length}.` : `${by('ai')} rewritten, ${by('swap')} with only the names swapped, ${by('')} held back. Published weights, fingerprint ${ai.sha.slice(0, 12)}, unchanged.`);
    } catch (e) { say(e.message); }
    L.rows = L.rows.filter((c) => Object.keys(c.done).length); draw(); setBusy(false); $('lawHalt').disabled = true;
  }
  const signer = async () => (await import('./vendor/ai-sovereign-identity/mldsa44.mjs')).ML_DSA_44;
  function seed() {
    let s = null; try { s = localStorage.getItem(KEY); } catch { /* a private window keeps nothing */ }
    if (!/^[0-9a-f]{64}$/.test(s || '')) { s = hex(crypto.getRandomValues(new Uint8Array(32))); try { localStorage.setItem(KEY, s); } catch { /* it still signs, with a key for this visit */ } }
    return Uint8Array.from(s.match(/../g), (x) => parseInt(x, 16));
  }
  const records = () => L.rows.flatMap((c) => VOICES.MODES.map((m) => c.done[m]?.record).filter(Boolean));
  async function save() {
    const answers = records(); if (!answers.length) { tell('There is nothing to sign yet.'); return; }
    const r = SIGNED.sign(await signer(), { v: 'fallstate-record/1', at: new Date().toISOString().slice(0, 10), answers }, seed(), $('lawWho').value);
    if (!r.ok) { tell(`Not signed: ${r.why}.`); return; }
    keep('approved-answers.json', r.doc); tell(`Signed by ${r.doc.signed.by} and saved: ${answers.length} answers. Key ${SIGNED.print(r.doc.signed.key)}.`);
  }
  function wording() {
    const rows = L.rows.filter((c) => Object.keys(c.done).length); if (!rows.length) { tell('There is no wording to save yet.'); return; }
    keep('three-ways.txt', rows.map((c) => `${c.cite ? `${c.cite}: ` : ''}${c.text}\n${VOICES.MODES.filter((m) => c.done[m]).map((m) => `\n${TITLES[m][0].toUpperCase()}${c.done[m].out.said ? '' : ' (held back: the clause as approved)'}\n${c.done[m].out.text}\n`).join('')}`).join('\n-----\n\n')); tell('Saved the wording as a text file.');
  }
  async function check(f) {
    if (!f) return;
    let d = null; try { d = JSON.parse(await f.text()); } catch { /* said below */ }
    if (!d || !Array.isArray(d.answers)) { tell('That is not a record from this page.'); return; }
    const v = SIGNED.verify(await signer(), d); if (!v.ok) { tell(`Refused: ${v.why}.`); return; }
    const bad = d.answers.map((r) => RELEASE.again(r)).filter((r) => !r.ok);
    tell(bad.length ? `Refused: ${bad.length} of ${d.answers.length} answers do not hold. ${bad[0].why}.` : `${v.signed ? `Signed by ${v.by}, key ${v.print}, not a character changed` : 'Nobody has signed it'}. All ${d.answers.length} answers checked again, and no fact seen to move.`);
  }
  const ready = (async () => {
    for (const m of VOICES.MODES) { const u = SKILL.unpack(await getJSON(`skills/law-${m}.skill.json`)); if (u.ok) L.files[m] = { ...u, print: hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(u.vector.join()))).slice(0, 16) }; }
    const rd = await getJSON('skills/law-reader.json'), ru = SKILL.unpack(rd?.file); if (ru.ok && Number.isFinite(rd.at)) L.reader = { layer: ru.layer, v: ru.vector, at: rd.at };   // the second reading
    names('Supplier');
    const s = await getJSON('data/sample-6.json');   // before the AI is here, the first screen shows what it wrote in the exam
    if (s) { L.rows = s.rows; draw(); L.rows = []; }
    let handed = null; try { handed = JSON.parse(localStorage.getItem(HANDED) || 'null'); } catch { /* nothing was handed over */ }
    if (handed && typeof handed.text === 'string') { $('lawText').value = handed.text.slice(0, 40000); found(); $('lawOut').textContent = 'Nothing yet.'; say(`Brought over from ${String(handed.from || 'another page').slice(0, 60)}. Check who it is between, then say it.`); try { localStorage.removeItem(HANDED); } catch { /* it will be offered again */ } }
    $('lawText').addEventListener('input', found); for (const id of ['lawA', 'lawB']) $(id).addEventListener('input', () => names());
    $('lawGo').addEventListener('click', go); $('lawHalt').addEventListener('click', () => { L.stop = true; }); $('lawSave').addEventListener('click', save); $('lawWords').addEventListener('click', wording);
    $('lawOpen').addEventListener('click', () => $('lawFile').click()); $('lawFile').addEventListener('change', async () => { await check($('lawFile').files[0]); $('lawFile').value = ''; });
  })();
  return { L, ready, go, check, records };
}

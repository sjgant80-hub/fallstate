// walk.mjs: use the law desk's page (desk.html) the way a visitor does. The shelf of jobs has its own walk, shelf.mjs.
// It runs, in Google Chrome, headless, with a throwaway profile. Every button,
// the real model, a skill made from typed answers, files saved and opened, a phone-sized screen, and no errors.
//   node scripts/walk.mjs                     this folder, reading the weights from out/onnx when they are there
//   node scripts/walk.mjs --url <live url>    the published page, which downloads the model as a visitor would
//   add --law for the law desk alone, --quick to leave the AI out
import { createServer } from 'node:http';
import { createReadStream, statSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { openChrome } from './chrome.mjs';
const at = process.argv.indexOf('--url'), live = at > 0 ? process.argv[at + 1] : null, quick = process.argv.includes('--quick'), lawOnly = process.argv.includes('--law');
const T = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', svg: 'image/svg+xml' };
const srv = createServer((q, r) => { let f = '.' + decodeURIComponent(q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; if (!existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream', 'content-length': statSync(f).size }); createReadStream(f).pipe(r); });
let url = live, n = 0, bad = 0;
if (!live) { await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); url = `http://127.0.0.1:${srv.address().port}/`; }
url = new URL('desk.html', url).href;
const ok = (name, pass, say = '') => { n += 1; if (!pass) bad += 1; console.log(`${pass ? '  ok ' : ' BAD '} ${name}${say ? ` · ${String(say).slice(0, 150).replace(/\n/g, ' / ')}` : ''}`); };
mkdirSync('out/shots', { recursive: true });
const b = await openChrome({ width: 1360, height: 900 });
try {
  const p = await b.page(url), T$ = (id) => p.eval(`document.getElementById('${id}').textContent`), click = (id) => p.eval(`document.getElementById('${id}').click()`);
  const until = async (js, ms) => { for (const end = Date.now() + ms; Date.now() < end;) { if (await p.eval(js)) return true; await p.sleep(400); } return false; };
  await until('!!(window.__build)', 15000); await p.eval('window.__build.ready.then(()=>true)');
  // the law desk: one clause of the sealed exam, said three ways by the AI on this machine, signed, changed by one letter, refused
  const set = (id, v) => p.eval(`(()=>{ const e=document.getElementById('${id}'); e.value=${JSON.stringify(v)}; e.dispatchEvent(new Event('input')); })()`), CLAUSE = JSON.parse(readFileSync('data/questions-6.json', 'utf8')).clauses[67], EXAM = JSON.parse(readFileSync('data/sample-6.json', 'utf8')).rows[0].done;
  await p.eval("window.__kept=[]; window.__url=URL.createObjectURL; URL.createObjectURL=(x)=>{ x.text().then(t=>window.__kept.push(t)); return window.__url(x); }; window.__press=HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click=function(){ window.__name=this.download; }");
  ok('answers from the exam are on the first screen, three ways, checked', await p.eval("document.querySelectorAll('#lawOut .ways3 .box').length") === 6 && /facts? checked/.test(await T$('lawOut')), await T$('lawOut'));
  await click('lawSave'); await p.sleep(200); ok('signing nothing says so', /nothing to sign/.test(await T$('lawSaved')), await T$('lawSaved'));
  await set('lawText', ''); await click('lawGo'); ok('an empty desk is turned back', /Paste a clause/.test(await T$('lawState')));
  await set('lawText', 'The Buyer shall pay the Seller. '.repeat(30)); await click('lawGo'); ok('a line too long is turned back, and says what to do', /line of its own/.test(await T$('lawState')), await T$('lawState'));
  await set('lawText', CLAUSE.text); await set('lawA', CLAUSE.parties[0]); await set('lawB', CLAUSE.parties[1]); await p.eval(`document.getElementById('lawYou').value='${CLAUSE.you}'`); ok('the parties are offered as our client', await p.eval("[...document.getElementById('lawYou').options].map(o=>o.value).join()") === CLAUSE.parties.join());
  if (!quick) {
    if (!live && existsSync('out/onnx15/onnx/model_q4f16.onnx')) await p.eval("window.__build.MODEL.BIG.from='/out/onnx15'");
    const t0 = Date.now(); await click('lawGo'); ok('the real AI says it three ways', await until("!window.__build.S.busy", live ? 1500000 : 560000) && /rewritten, .* unchanged/.test(await T$('lawState')), `${Math.round((Date.now() - t0) / 1000)} s · ${await T$('lawState')}`);
    const got = await p.eval("[...document.querySelectorAll('#lawOut .ways3 .box .said')].map(x=>x.textContent)"); ['letter', 'note', 'plain'].forEach((m, i) => ok(`${m}: something checked is said`, (got[i] || '').length > 20, `${got[i] === EXAM[m].out.text ? 'the exam’s own words' : 'not the exam’s words'}: ${got[i]}`));
    await p.eval("document.documentElement.style.scrollBehavior='auto'; document.getElementById('law').scrollIntoView()"); await p.sleep(1500); await p.shot('out/shots/law.png');
    await click('lawWords'); await p.sleep(300); ok('the wording saves', await p.eval("window.__name==='three-ways.txt' && /TO THE CLIENT/.test(window.__kept.at(-1))"));
    await click('lawSave'); await p.sleep(1500); ok('no name, no signature', /Not signed/.test(await T$('lawSaved')), await T$('lawSaved'));
    await set('lawWho', 'A. Partner'); await click('lawSave'); ok('it is signed and saved', await until("/Signed by A. Partner/.test(document.getElementById('lawSaved').textContent)", 20000) && await p.eval("window.__name==='approved-answers.json'"), await T$('lawSaved')); await p.sleep(400); await p.eval("window.__record=window.__kept.at(-1)");
    const check = async (js) => { await p.eval(`(()=>{ const d=new DataTransfer(); d.items.add(new File([${js}],'r.json')); const f=document.getElementById('lawFile'); f.files=d.files; f.dispatchEvent(new Event('change')); })()`); await p.sleep(1500); return T$('lawSaved'); };
    const good = await check('window.__record'); ok('the record checks out', /not a character changed.*no fact seen to move/.test(good), good); const bent = await check("window.__record.replace('immediately','eventually')"); ok('one word changed, and it is refused', /Refused/.test(bent), bent); ok('a file that is not a record is refused', /not a record/.test(await check("'hello'")));
  }
  await p.eval("document.getElementById('business').open=true"); await set('tHour', '100'); ok('the hours follow the numbers typed', /320 hours a year back: 32,000/.test(await T$('timeOut')), await T$('timeOut'));
  await p.eval("localStorage.setItem('fallstate-clauses-1', JSON.stringify({from:'Sovereign Law', text:'The Buyer shall pay the Seller £5 by 1 May 2027.'}))"); const h = await b.page(url); await h.sleep(2500); ok('a clause handed over from Sovereign Law is on the desk', await h.eval("document.getElementById('lawText').value.includes('£5') && /Sovereign Law/.test(document.getElementById('lawState').textContent)"), await h.eval("document.getElementById('lawState').textContent"));
  await p.eval("document.getElementById('studioBox').open=true; URL.createObjectURL=window.__url; HTMLAnchorElement.prototype.click=window.__press");
  if (!lawOnly) {
  const shelf = await p.eval("window.__build.S.shelf.map((s)=>s.id)"); ok('the shelf is stocked', shelf.length >= 3 && await p.eval("document.querySelectorAll('.cart').length") === shelf.length, shelf.join(', '));
  ok('a recorded answer is there before anything is downloaded', (await T$('outB')).length > 20 && (await T$('outA')).length > 20, await T$('outB'));
  for (const id of [...shelf.filter((x) => x !== 'spanish'), 'spanish']) { await p.eval(`document.querySelector('[data-id=${id}]').click()`); ok(`picking ${id} loads it, alone, and shows its answer`, await p.eval(`document.querySelectorAll('.cart[aria-pressed=true]').length===1 && document.querySelector('[data-id=${id}]').getAttribute('aria-pressed')==='true'`), await T$('outB')); }
  await p.shot('out/shots/studio.png');
  await click('save'); ok('saving with nothing asked says so', /nothing to save/.test(await T$('saved')));
  await p.eval("window.__kept=[]; const c=URL.createObjectURL; URL.createObjectURL=(x)=>{ x.text().then(t=>window.__kept.push(t)); return c(x); }; HTMLAnchorElement.prototype.click=function(){ window.__name=this.download; }");
  await click('saveSkill'); await p.sleep(300); ok('the loaded skill saves as a file', await p.eval("window.__name==='spanish.skill.json' && JSON.parse(window.__kept[0]).check.length===8"), await T$('saved'));
  await p.eval("window.__build.openFile(new File([window.__kept[0].replace('Spanish','Spanisch')],'x.json'))"); ok('a tampered skill file is refused', /damaged/.test(await T$('saved')), await T$('saved'));
  await p.eval("window.__build.openFile(new File(['hello'],'x.json'))"); ok('a file that is not a skill is refused', /not a skill file/.test(await T$('saved')));
  await p.eval("window.__build.openFile(new File([window.__kept[0]],'x.json'))"); ok('a good skill file opens onto the shelf', await p.eval("document.querySelectorAll('.cart').length") === shelf.length + 1, await T$('saved'));
  await p.eval("document.querySelector('[data-id=direct]').click(); document.getElementById('words').value='eggs = zentos'"); await click('saveSkill'); await p.sleep(300); ok('your words are saved in the skill file', await p.eval("JSON.parse(window.__kept.at(-1)).words==='eggs=zentos'"), await T$('saved'));
  await p.eval("document.getElementById('words').value='just some text'"); await click('go'); ok('a list that is not pairs is turned back, and says why', /not a pair/.test(await T$('state')), await T$('state')); await p.eval("document.getElementById('words').value=''; document.querySelector('[data-id=spanish]').click()");
  await p.eval("document.getElementById('loud').value=60; document.getElementById('loud').dispatchEvent(new Event('input'))"); ok('the strength moves', await T$('loudOut') === '60%');
  await p.eval("document.getElementById('loud').value=100; document.getElementById('loud').dispatchEvent(new Event('input'))");
  await p.sleep(200); await click('rejudge'); await until("/marked here|would not/.test(document.getElementById('rejudgeOut').textContent)", 60000); ok('the exam is marked again here, and agrees', /The same as the page says/.test(await T$('rejudgeOut')), await T$('rejudgeOut'));
  await p.eval("document.querySelectorAll('details').forEach(d=>d.open=true)"); ok('every expander has something in it', await p.eval("[...document.querySelectorAll('details .in')].every(x=>x.textContent.trim().length>80)"));
  await p.eval("document.getElementById('business').open=true; document.getElementById('wRate').value='3'; document.getElementById('wRate').dispatchEvent(new Event('input'))"); ok('the saving follows the numbers typed', /146,000,000 tokens.*: 438 a year.*2\.4 GB.*483 MB/.test(await T$('worthOut')), await T$('worthOut'));
  await p.eval("document.documentElement.style.scrollBehavior='auto'; document.getElementById('business').scrollIntoView()"); await p.sleep(2500); await p.shot('out/shots/business.png');
  await p.eval("document.getElementById('wAsks').value=''; document.getElementById('wAsks').dispatchEvent(new Event('input'))"); ok('an empty box is said, not guessed', /needs a number/.test(await T$('worthOut')));
  await click('more'); ok('another example can be added', await p.eval("document.querySelectorAll('.ex').length") === 4);
  if (!quick) {
    if (!live && existsSync('out/onnx/onnx/model_q4f16.onnx')) await p.eval("window.__build.MODEL.BRAIN.from='/out/onnx'");
    await p.eval("document.getElementById('ask').value=''"); await click('go'); ok('an empty question is turned back', /Type a question/.test(await T$('state')));
    await p.eval("window.__build.S.on.clear(); document.querySelector('[data-id=spanish]').click(); document.getElementById('ask').value='How do I make a cup of tea?'"); await click('go');
    ok('the real AI answers both ways', await until("!window.__build.S.busy", live ? 900000 : 170000), await T$('state'));
    ok('as it is: English', / the | a /.test(await T$('outA')), await T$('outA')); ok('with the file: Spanish', / (el|una|para|agua|con) /.test(await T$('outB')), await T$('outB'));
    await p.shot('out/shots/answered.png');
    await click('save'); await p.sleep(300); ok('the answers save', await p.eval("JSON.parse(window.__kept.at(-1)).answers.length===1"), await T$('saved'));
    await click('go'); await p.sleep(3000); await click('halt'); ok('stop stops it', await until("!window.__build.S.busy", 20000));
    await click('learnIt'); ok('a skill is made from typed answers', await until("/on your shelf|No skill|Stopped/.test(document.getElementById('learnOut').textContent) && !window.__build.S.busy", 170000) && /on your shelf/.test(await T$('learnOut')), await T$('learnOut'));
    await click('go'); await until("!window.__build.S.busy", 120000); ok('and it answers with it', (await T$('outB')).length > 10 && await T$('outB') !== await T$('outA'), await T$('outB'));
    await p.eval("window.__build.S.on.clear(); document.querySelector('[data-id=spanish]').click(); document.getElementById('ask').value='A box holds 6 eggs. I buy 4 boxes and break 5 eggs. How many eggs are left?'"); await click('go'); await until("!window.__build.S.busy", 170000); ok('a sum with the skill loaded: still Spanish, still right', /19/.test(await T$('outB')) && /(^|\s)(el|la|de|en|y|un|una|hay|quedan|cada|son|es)\s/i.test(await T$('outB')), await T$('outB'));
  }
  if (!quick) { await p.eval("window.__build.S.on.clear(); document.querySelector('[data-id=direct]').click(); document.getElementById('words').value='eggs = zentos'"); await click('go'); await until("!window.__build.S.busy", 170000); ok('a word of your own, one no AI has seen, is used', /zentos/i.test(await T$('outB')) && !/zentos/i.test(await T$('outA')), await T$('outB')); await p.shot('out/shots/words.png'); }
  }
  const errs = p.log.filter((l) => /error|exception/i.test(l.kind) && !/favicon/.test(l.text)); ok('no errors in the console', errs.length === 0, errs.map((e) => e.text).join(' | '));
  const m = await b.page(url, { width: 390, height: 844, mobile: true }); await m.sleep(1500); ok('it fits a phone', await m.eval('document.documentElement.scrollWidth <= 391'), `${await m.eval('document.documentElement.scrollWidth')} of 390`); await m.shot('out/shots/phone.png');
} catch (e) { ok('the walk finished', false, e.message); } finally { await b.close(); srv.close(); }
console.log(`${n - bad} of ${n} checks passed`); process.exitCode = bad ? 1 : 0;

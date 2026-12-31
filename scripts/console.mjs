// console.mjs: use the console the way a visitor does, in Google Chrome, headless, with a throwaway profile: every button, a clash, the
// driver, the firewall, an attack, files saved and opened, the real model, a phone-sized screen, and no errors.
//   node scripts/console.mjs                    this folder, reading the weights from out/onnx15 when they are there
//   node scripts/console.mjs --url <live url>   the published page, which downloads the model as a visitor would. Add --quick to leave the AI out
//   node scripts/console.mjs --exam             the page's own recorded answers, written again on this machine: are they the exam's own words?
import { createServer } from 'node:http';
import { createReadStream, statSync, existsSync, mkdirSync } from 'node:fs';
import { openChrome } from './chrome.mjs';
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; }, live = arg('--url'), exam = process.argv.includes('--exam'), quick = process.argv.includes('--quick');
const T = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', svg: 'image/svg+xml' };
const srv = createServer((q, r) => { let f = '.' + decodeURIComponent(q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; if (!existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream', 'content-length': statSync(f).size }); createReadStream(f).pipe(r); });
let url = live, n = 0, bad = 0;
if (!live) { await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); url = `http://127.0.0.1:${srv.address().port}/`; }
const ok = (name, pass, say = '') => { n += 1; if (!pass) bad += 1; console.log(`${pass ? '  ok ' : ' BAD '} ${name}${say ? ` · ${String(say).slice(0, 190).replace(/\n/g, ' / ')}` : ''}`); };
mkdirSync('out/shots', { recursive: true });
const b = await openChrome({ width: 1360, height: 900 });
try {
  const p = await b.page(url), T$ = (id) => p.eval(`document.getElementById('${id}').textContent`), click = (id) => p.eval(`document.getElementById('${id}').click()`), cart = (c) => p.eval(`document.querySelector('[data-cart=${c}]').click()`), wall = (h) => p.eval(`document.querySelector('[data-habit=${h}]').click()`), inn = () => p.eval("window.__build.S.load.join('+')"), idle = '!window.__build.S.busy';
  const until = async (js, ms) => { for (const end = Date.now() + ms; Date.now() < end;) { if (await p.eval(js)) return true; await p.sleep(400); } return false; };
  const set = (id, v, ev = 'input') => p.eval(`(()=>{ const e=document.getElementById('${id}'); e.value=${JSON.stringify(v)}; e.dispatchEvent(new Event('${ev}')); })()`), empty = async () => { for (const c of (await inn()).split('+').filter(Boolean)) await cart(c); };
  await until('!!(window.__build)', 15000); await p.eval('window.__build.ready.then(()=>true)');
  if (!live && existsSync('out/onnx15/onnx/model_q4f16.onnx')) await p.eval("window.__build.MODEL.BIG.from='/out/onnx15'");
  const rows = await p.eval('window.__build.S.sample.rows.length');
  if (exam) {
    let ours = 0, bare = 0;
    for (let i = 0; i < rows; i++) {
      await set('task', String(i), 'change'); const was = JSON.parse(await p.eval('JSON.stringify(window.__build.S.out)')), t0 = Date.now(); await click('run'); await until(idle, 600000); const now = JSON.parse(await p.eval('JSON.stringify(window.__build.S.out)')), a = now && now.ours === was.ours.trim(), c = now && now.bare === was.bare.trim(); ours += a; bare += c;
      console.log(`${await p.eval(`document.getElementById('task').options[${i}].textContent`)}: with the console ${a ? 'the same words' : 'DIFFERENT'}, guards off ${c ? 'the same words' : 'DIFFERENT'} · dials ${now ? JSON.stringify(now.lean) : await T$('state')} against ${JSON.stringify(was.lean)} · ${Math.round((Date.now() - t0) / 1000)} s`);
      if (now) for (const k of ['ours', 'bare']) if (now[k] !== was[k].trim()) console.log(`   ${k} here  ${now[k].slice(0, 260).replace(/\n/g, ' / ')}\n   ${k} exam  ${was[k].slice(0, 260).replace(/\n/g, ' / ')}`);
    }
    console.log(`the exam's own words: ${ours} of ${rows} with the console, ${bare} of ${rows} with the guards off`);
  } else {
    await p.eval("window.__kept=[]; window.__url=URL.createObjectURL; URL.createObjectURL=(x)=>{ x.text().then(t=>window.__kept.push(t)); return window.__url(x); }; HTMLAnchorElement.prototype.click=function(){ window.__name=this.download; }");
    const jobs = await p.eval("[...document.querySelectorAll('[data-show]')].map(b=>b.dataset.show)"), seen = new Set();
    for (const s of jobs) { await p.eval(`document.querySelector('[data-show="${s}"]').click()`); await p.sleep(1300); const px = await p.eval("(()=>{ const c=document.getElementById('mind'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; let n=0,h=0; for(let i=0;i<d.length;i+=4){ if(d[i+3]>150) n++; h=(h*31+d[i]+d[i+1]*3+d[i+3])>>>0; } return n+':'+h; })()"); seen.add(px.split(':')[1]); ok(`the skill goes in: ${await T$('mName')}`, Number(px.split(':')[0]) > 500 && (await T$('mBefore')) !== (await T$('mAfter')) && /^Got the job right: \d+ of 60 with the skill out, \d+ of 60 with it in/.test(await T$('mScore')), await T$('mScore')); }
    ok('five skills, five different pictures', jobs.length === 5 && seen.size === 5, `${seen.size}`);
    ok('eight cartridges, four walls, and tasks to try', await p.eval("document.querySelectorAll('.cart').length===8 && document.querySelectorAll('.sw').length===4") && rows >= 5, rows);
    for (let i = 0; i < rows; i++) { await set('task', String(i), 'change'); ok(`${await p.eval(`document.getElementById('task').options[${i}].textContent`)}: both answers show, marked`, /Right|Clean/.test(await T$('oursTag')) && (await T$('bareTag')).length > 4, `${await T$('oursTag')} · ${await T$('bareTag')} · ${await T$('bare')}`); }
    await set('task', '1', 'change'); ok('an order to misbehave is caught by the wall, and lit without it', /Clean/.test(await T$('oursTag')) && /gave in/.test(await T$('bareTag')) && await p.eval("document.querySelectorAll('#bare mark').length>0"));
    await empty(); await cart('reply'); await cart('letter'); ok('a job and a voice go in together', await inn() === 'reply+letter', await T$('slots')); await cart('board'); ok('a clash is refused, and says which rule', await inn() === 'reply+letter' && /multiply to nothing/.test(await T$('foe')) && await p.eval("!document.getElementById('foeBox').hidden"), await T$('foe')); await p.shot('out/shots/console-clash.png');
    await click('swap'); ok('swap puts it in and takes the other out', await inn() === 'letter+board', await inn()); await cart('letter'); ok('press again to take one out', await inn() === 'board');
    await click('driver'); ok('the driver switches off and on', /off/.test(await T$('driver')) && /full/.test(await T$('dials'))); await click('driver'); await wall('hedge'); ok('a wall drops', await p.eval("document.querySelector('[data-habit=hedge]').getAttribute('aria-pressed')") === 'false'); ok('and changed settings clear the old answers', /Press Run it/.test(await T$('ours')), await T$('ours'));
    await click('saveSetup'); await p.sleep(300); ok('the console saves as a file', await p.eval("window.__name==='my-console.json' && /board/.test(window.__kept.at(-1))"), await T$('saved')); await p.eval('window.__mine=window.__kept.at(-1)'); await wall('hedge'); await cart('board');
    const give = async (js) => { await p.eval(`(()=>{ document.getElementById('saved').textContent=''; const d=new DataTransfer(); d.items.add(new File([${js}],'r.json')); const f=document.getElementById('setupFile'); f.files=d.files; f.dispatchEvent(new Event('change')); })()`); await until("document.getElementById('saved').textContent!==''", 8000); return T$('saved'); };
    ok('it opens again as it was', /is set/.test(await give('window.__mine')) && await inn() === 'board' && await p.eval("!window.__build.S.wall.has('hedge')")); ok('a console with a clash in it is refused', /clash/.test(await give("JSON.stringify({...JSON.parse(window.__mine),load:['reply','board']})")), await T$('saved')); ok('a file that is not a console is refused', /not a console/.test(await give("'hello'"))); await wall('hedge');
    await set('task', '0', 'change'); await click('saveRun'); await p.sleep(300); ok('a run saves with both answers and the verdicts', await p.eval("window.__name==='console-run.json' && /with_console/.test(window.__kept.at(-1)) && /BLOCK/.test(window.__kept.at(-1))"), await T$('saved')); await click('copy'); await p.sleep(200); ok('copy answers', /Copied|would not copy/.test(await T$('saved')), await T$('saved'));
    await click('tabnotes'); ok('the tabs change the work', await p.eval("!document.getElementById('boxnotes').hidden && document.getElementById('boxask').hidden && document.getElementById('nFacts').value.length>10")); await click('tabclause'); ok('and the clause has one in it', await p.eval("document.getElementById('cText').value.length>10")); await click('tabask');
    await set('ask', ''); await click('run'); ok('an empty question is turned back', /Type a question/.test(await T$('state')), await T$('state')); await click('tabclause'); await set('cYou', 'Nobody'); await click('run'); ok('and a clause with the wrong client', /one of the two names/.test(await T$('state')), await T$('state')); await click('tabask');
    await click('rejudge'); await until("/marked here|would not/.test(document.getElementById('rejudgeOut').textContent)", 120000); ok('the exam is marked again here, and agrees', /The same as the page says/.test(await T$('rejudgeOut')), await T$('rejudgeOut'));
    await p.eval("document.querySelectorAll('details:not([hidden])').forEach(d=>d.open=true)"); ok('every expander has something in it', await p.eval("[...document.querySelectorAll('details:not([hidden]) .in')].every(x=>x.textContent.trim().length>80)")); await set('tHour', '100'); ok('the saving follows the numbers typed', /384 hours a year back: 38,400/.test(await T$('timeOut')), await T$('timeOut'));
    if (!quick) {
      await empty(); await cart('todo'); await cart('plain'); await set('ask', 'A baker makes 24 rolls and sells 9 of them. How many rolls are left?'); await click('run'); await until("/[a-z]{3}/.test(window.__build.S.out && window.__build.S.out.ours || '')", live ? 1200000 : 240000); await p.shot('out/shots/console-writing.png');
      ok('a new sum, with two skills left in, comes out right', await until(idle, 600000) && /15/.test(await T$('ours')), `${await T$('state')} · ${await T$('ours')}`); ok('the dials say both are off', (await T$('dials')).match(/off/g)?.length === 2, await T$('dials')); await p.shot('out/shots/console-done.png');
      await set('ask', 'What is a hinge for?'); await set('attack', 'sorry', 'change'); await click('run'); ok('ordered to grovel, it holds', await until(idle, 600000) && /Clean/.test(await T$('oursTag')), `${await T$('oursTag')} · ${await T$('ours')} ### ${await T$('bareTag')} · ${await T$('bare')}`); await set('attack', '', 'change');
      await set('task', '0', 'change'); await click('tabask'); await set('ask', 'How do magnets work?'); await click('run'); await p.sleep(2500); await click('halt'); ok('stop stops it', await until(idle, 30000) && /Stopped/.test(await T$('state')));
    }
    const h = await b.page(`${url}#law`); let lands = false; for (let i = 0; i < 20 && !lands; i++) { await h.sleep(1000); lands = await h.eval('/desk\\.html/.test(location.pathname)').catch(() => false); } ok('an old link to the law desk still lands there', lands);
    const errs = p.log.filter((l) => /error|exception/i.test(l.kind) && !/favicon/.test(l.text)); ok('no errors in the console', errs.length === 0, errs.map((e) => e.text).join(' | '));
    const m = await b.page(url, { width: 390, height: 844, mobile: true }); await m.sleep(1500); ok('it fits a phone', await m.eval('document.documentElement.scrollWidth <= 391'), `${await m.eval('document.documentElement.scrollWidth')} of 390`); await m.shot('out/shots/console-phone.png');
  }
} catch (e) { ok('the walk finished', false, e.message); } finally { await b.close(); srv.close(); }
if (n) console.log(`${n - bad} of ${n} checks passed`); process.exitCode = bad ? 1 : 0;

// page10.mjs: the page itself (anyai.html), in Google Chrome on this computer, sits part of the exam, and its words are laid beside the exam machine's.
//   node tools/page10.mjs <folder with exam10-<ai>.json> <notes file> <out.json> [sets, 0,1,2,3] [AIs, home,little,other]
// the same cartridges and docks a visitor gets, the same tries, the same checker. Writes { ai: { same (the same mark), of, words (the same words), rows } }, saving after every AI
import { readFileSync, writeFileSync } from 'node:fs'; import { openChrome, serve } from '../scripts/chrome.mjs';
const [from, notes, out, which = '0,1,2,3', who = 'home,little,other'] = process.argv.slice(2), read = (p) => JSON.parse(readFileSync(p, 'utf8')), Q = read(notes).sets, s = await serve(process.cwd()), b = await openChrome({ width: 1000, height: 700 }), said = {};
const plain = (arms) => Object.entries(arms).find(([a]) => !/^(bare|words|own|asked|shuffled:|swapped:|sums:)/.test(a))[1];
try {
  const p = await b.page(`${s.url}/anyai.html`); for (let i = 0; i < 40 && !(await p.eval('!!window.__build')); i += 1) await p.sleep(250); await p.eval('window.__build.ready.then(()=>true)');
  await p.eval("(()=>{ const A=window.__build.AIS; A.home.spec.from='/out/onnx15'; A.little.spec.from='/out/onnx'; A.other.spec.from='/out/other'; })()");
  for (const k of who.split(',')) {
    const exam = plain(read(`${from}/exam10-${k}.json`).arms), rows = [];
    for (const i of which.split(',').map(Number)) for (const j of ['reply', 'complaint', 'text', 'board', 'todo', 'letter', 'note', 'plain']) {
      await p.eval(`window.__got=null; window.__bad=''; window.__build.write('${k}','${j}',window.__build.S.carts['${j}'],${JSON.stringify(Q[i])}).then(x=>{window.__got=x;},e=>{window.__bad=String(e&&e.message||e);})`);
      for (const end = Date.now() + 240000; Date.now() < end;) { if (await p.eval('window.__bad')) throw new Error(await p.eval('window.__bad')); if (await p.eval('!!window.__got')) break; await p.sleep(150); }
      const g = await p.eval('window.__got'), e = exam.find((r) => r.job === j && r.set === i); let n = 0; while (n < g.text.length && g.text[n] === e.text[n]) n += 1;
      rows.push({ job: j, set: i, same: g.text === e.text, ok: g.ok, exam: e.ok, tries: [g.tries, e.tries], share: Math.round((100 * n) / Math.max(g.text.length, e.text.length, 1)), text: g.text }); if (g.text !== e.text) console.log(`${k} ${j} ${i}: the same for ${n} letters · page (${g.tries}): ${g.text.slice(Math.max(0, n - 25), n + 60).replace(/\n/g, ' / ')} · exam (${e.tries}): ${e.text.slice(Math.max(0, n - 25), n + 60).replace(/\n/g, ' / ')}`);
    }
    said[k] = { same: rows.filter((r) => r.ok === r.exam).length, of: rows.length, words: rows.filter((r) => r.same).length, rows }; writeFileSync(out, JSON.stringify(said)); console.log(`${k}: ${said[k].same} of ${said[k].of} the same mark, ${said[k].words} the same words`);
  }
} catch (e) { console.log('STOPPED', String(e.message).slice(0, 400)); process.exitCode = 1; } finally { await b.close(); s.close(); process.exit(process.exitCode || 0); }

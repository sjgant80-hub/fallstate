// words10.mjs: round 10. The same questions, with the same pushes, written by an AI in Google Chrome on this machine: are they the exam machine's own words?
//   node tools/words10.mjs <home|little|other> <asked.json> <out.json>     asked = [{ q, push: null | [[layer, [d numbers]], ...], again, limit }]
import { createServer } from 'node:http'; import { createReadStream, statSync, existsSync, readFileSync, writeFileSync } from 'node:fs'; import { openChrome } from '../scripts/chrome.mjs';
const [ai, from, to] = process.argv.slice(2), AT = { home: ['BIG', '/out/onnx15'], little: ['BRAIN', '/out/onnx'], other: ['OTHER', '/out/other'] }[ai];
const T = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json' }, blank = '<!doctype html><title>words</title>';
const srv = createServer((q, r) => { const f = '.' + decodeURIComponent(q.url.split('?')[0]); if (q.url === '/') { r.writeHead(200, { 'content-type': T.html }); r.end(blank); return; } if (!existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream', 'content-length': statSync(f).size }); createReadStream(f).pipe(r); });
await new Promise((k) => srv.listen(0, '127.0.0.1', k)); const b = await openChrome({ width: 900, height: 600 });
try {
  const p = await b.page(`http://127.0.0.1:${srv.address().port}/`), t0 = Date.now(), rows = JSON.parse(readFileSync(from, 'utf8'));
  await p.eval(`(async () => { const M = await import('/page/brain.js'), B = await import('/src/bpe.mjs'), spec = { ...M.${AT[0]}, from: '${AT[1]}' }; window.last = ''; window.ai = await M.openBrain({ bpe: B, spec, say: (t) => { window.last = t; } }); return true; })()`, 240000);
  console.log(await p.eval('window.ai.device'), 'ready in', Math.round((Date.now() - t0) / 1000), 's'); const out = [];
  for (const r of rows) {
    const x = JSON.parse(await p.eval(`(async () => { const r = ${JSON.stringify(r)}, s = window.ai.spec; let st = null; if (r.push) { st = { slots: 1, steer: new Float32Array(s.layers * s.d), level: new Float32Array(s.layers), hold: new Float32Array(s.layers) }; for (const [l, v] of r.push) { st.steer.set(v, l * s.d); st.level[l] = 1; } } return JSON.stringify(await window.ai.answer(r.q, st, { limit: r.limit || 60, ...(r.again ? { again: r.again } : {}) })); })()`, 200000));
    out.push(x.text); if (out.length <= 6) console.log(`${x.tokens} words in ${(x.ms / 1000).toFixed(1)} s · ${x.text.replace(/\n/g, ' / ').slice(0, 220)}`);
  }
  if (to) writeFileSync(to, JSON.stringify(out)); const errs = p.log.filter((l) => /error|exception/i.test(l.kind)); if (errs.length) console.log(errs.slice(0, 3));
} catch (e) { console.log('stopped:', e.message.slice(0, 900)); process.exitCode = 1; } finally { await b.close(); srv.close(); }

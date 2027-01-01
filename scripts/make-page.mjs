// make-page.mjs — build the five pages, index.html (the console), studio.html (make a skill from examples), jobs.html (the shelf of jobs), anyai.html (one file, three AIs) and desk.html (the law desk and the studio), each in two steps.
//   1 build()   the page's own template with every kernel it uses inlined byte for byte in its own scope (its import lines rewritten
//               to read the scopes before it, its "export " keywords and default-export line dropped), then the page script
//   2 bake()    run that same page script here, over a stand-in for the page, and write what it renders (every number,
//               receipt and row from the recorded run) into the HTML. So the page reads the same with scripts off,
//               and nothing ships as a bare placeholder: a value no run has measured reads "not measured yet".
// In the browser the script renders again from the same data. test/page.test.mjs checks each page is this build exactly.
//   node scripts/make-page.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// [namespace, file] in dependency order; each module may import only from the ones above it
export const KERNELS = [
  // the house kit (the crystal and the motion), as vendored, then this repository's own kernels
  ['CRYSTAL', 'vendor/house/crystal.js'], ['HOUSE', 'vendor/house/house.js'], ['SCORE', 'src/score.mjs'], ['CLAIMS', 'src/claims.mjs'], ['COPY', 'src/copy.mjs'], ['SCORE2', 'src/score2.mjs'], ['ROUND', 'src/round2.mjs'], ['SCORE3', 'src/score3.mjs'], ['ROUND3', 'src/round3.mjs'], ['TONGUE', 'src/tongue.mjs'], ['ROUND4', 'src/round4.mjs'], ['ROUND5', 'src/round5.mjs'], ['THINK', 'src/think.mjs'], ['WORTH', 'src/worth.mjs'],
  ['WORDS', 'src/words.mjs'], ['SKILL', 'src/skill.mjs'], ['LEARN', 'src/learn.mjs'], ['BPE', 'src/bpe.mjs'], ['MODEL', 'page/brain.js'], ['FACTS', 'src/facts.mjs'], ['VOICES', 'src/modes.mjs'], ['REDLINE', 'src/redline.mjs'], ['RELEASE', 'src/release.mjs'], ['SIGNED', 'src/signed.mjs'], ['READER', 'src/reader.mjs'], ['ROUND6', 'src/round6.mjs'], ['LANES', 'src/lanes.mjs'], ['LAWDESK', 'page/law.js'],
  ['TRUTH', 'src/truth.mjs'], ['WORK', 'src/jobs.mjs'], ['CART', 'src/cart.mjs'], ['ROUND7', 'src/round7.mjs'],
  ['SPEECH', 'src/habits.mjs'], ['PULSE', 'src/pulse.mjs'], ['CD', 'vendor/fifth-number/cd.mjs'], ['CLASH', 'src/clash.mjs'], ['WALL', 'src/wall.mjs'], ['RACK', 'src/rack.mjs'], ['LOOPS', 'src/loops.mjs'], ['ROUND8', 'src/round8.mjs'], ['ROUND9', 'src/round9.mjs'],
  ['DOCK', 'src/dock.mjs'], ['OPENS', 'src/opens.mjs'], ['WATCHER', 'src/watcher.mjs'], ['ROUND10', 'src/round10.mjs'],
  ['FORM', 'src/form.mjs'], ['FRAME', 'src/frame2.mjs'], ['SENSE', 'src/sense.mjs'], ['MAKE', 'src/make.mjs'], ['ROUND11', 'src/round11.mjs'],
];
const SHELF = 'CRYSTAL HOUSE WORTH WORDS SKILL BPE MODEL FACTS VOICES REDLINE RELEASE SIGNED READER LAWDESK TRUTH WORK CART ROUND7 LANES ROUND9'.split(' '), NEW = 'TRUTH WORK CART ROUND7 SPEECH PULSE CD CLASH WALL RACK LOOPS ROUND8 ROUND9 DOCK WATCHER ROUND10 FORM FRAME SENSE MAKE ROUND11'.split(' ');
const STUDIO = 'CRYSTAL HOUSE WORTH WORDS SKILL BPE MODEL FACTS VOICES REDLINE RELEASE SIGNED TRUTH WORK CART DOCK FORM FRAME SENSE MAKE ROUND11'.split(' ');
const ANY = 'CRYSTAL HOUSE WORTH WORDS SKILL BPE MODEL FACTS VOICES REDLINE RELEASE SIGNED TRUTH WORK CART DOCK OPENS WATCHER ROUND10'.split(' ');
const CONSOLE = 'CRYSTAL HOUSE SCORE3 WORTH WORDS SKILL BPE MODEL FACTS VOICES REDLINE RELEASE TRUTH WORK CART SPEECH PULSE CD CLASH WALL RACK LOOPS ROUND8'.split(' ');
// what bake() writes into each page: these ids, and every data-bind
const DESK = ['lawMarks', 'checkerNow', 'toldRow', 'filesRow', 'readerNow', 'readerMade', 'timeOut', 'lawOut', 'facet', 'receipts', 'claimStack', 'firstStack', 'shelf', 'marks', 'sumMarks', 'firstMarks', 'rowNames', 'dissolved', 'sums', 'twiceSums', 'backwards', 'strict', 'properNow', 'staysNow', 'ownNow', 'wordsNow', 'wordsWas', 'wordsEarly', 'wordsAsked', 'fairNow', 'askedRow', 'fileRow', 'worthOut', 'outA', 'outB', 'whoB'];
export const PAGES = {
  'index.html': { template: 'page/console.html', app: 'page/console.js', kernels: KERNELS.filter(([ns]) => CONSOLE.includes(ns)), baked: ['shelf', 'slots', 'task', 'dials', 'wall', 'ours', 'bare', 'oursTag', 'bareTag', 'from', 'facet', 'receipts', 'claimStack', 'cartMarks', 'habitMarks', 'rules', 'timeOut', 'guardSize', 'winJobs', 'winBig', 'pLanes', 'pLanesSay', 'pCalls', 'pWall', 'pPairs', 'mName', 'mSize', 'mBefore', 'mAfter', 'mScore'] },
  'studio.html': { template: 'page/studio.html', app: 'page/studio.js', kernels: KERNELS.filter(([ns]) => STUDIO.includes(ns)), baked: ['shelf', 'rows', 'made', 'frame', 'rules', 'ais', 'before', 'after', 'facet', 'receipts', 'claimStack', 'marks', 'jobs', 'winForm', 'winTime', 'winSize', 'timeOut'] },
  'jobs.html': { template: 'page/shelf.html', app: 'page/shelf.js', kernels: KERNELS.filter(([ns]) => SHELF.includes(ns)), baked: ['shelf', 'laneReceipts', 'laneStack', 'winFast', 'slotIn', 'paper', 'stamp', 'facet', 'receipts', 'jobMarks', 'claimStack', 'timeOut', 'cartSize', 'bigCell', 'askedCell', 'fileCell', 'nPractice'] },
  'anyai.html': { template: 'page/anyai.html', app: 'page/anyai.js', kernels: KERNELS.filter(([ns]) => ANY.includes(ns)), baked: ['shelf', 'bays', 'fileName', 'fileSay', 'facet', 'receipts', 'claimStack', 'aiMarks', 'jobMarks', 'winSize', 'winKept', 'winCaught', 'timeOut'] },
  'desk.html': { template: 'page/template.html', app: 'page/app.js', kernels: KERNELS.filter(([ns]) => !NEW.includes(ns)), baked: DESK },
};
const LF = (s) => s.split('\r\n').join('\n');
const nsOf = (spec, from) => {
  const name = spec.split('/').pop();
  const hit = KERNELS.find(([, f]) => f.split('/').pop() === name);
  if (!hit) throw new Error(`${from}: cannot inline the import of ${spec}`);
  return hit[0];
};
// rewrite(line, from) → the import line as a read of an earlier scope, or null when the line is not an import
export function rewrite(line, from) {
  let m = line.match(/^import\s+\{([^}]*)\}\s+from\s+'([^']+)';\s*$/);
  if (m) return `const { ${m[1].split(',').map((s) => s.trim()).filter(Boolean).map((s) => s.replace(/^(\w+)\s+as\s+(\w+)$/, '$1: $2')).join(', ')} } = ${nsOf(m[2], from)};`;
  m = line.match(/^import\s+\*\s+as\s+(\w+)\s+from\s+'([^']+)';\s*$/);
  if (m) return `const ${m[1]} = ${nsOf(m[2], from)};`;
  m = line.match(/^import\s+(\w+)\s+from\s+'([^']+)';\s*$/);
  // a kernel imported under its own scope name needs no line: the scope above is already in reach under that name
  if (m) return m[1] === nsOf(m[2], from) ? `// ${m[1]}: the scope above, under the same name` : `const ${m[1]} = ${nsOf(m[2], from)};`;
  return null;
}
// body(src, file) → the module as page code, and the names it exports
export function body(src, file) {
  // the names it exports one to a line, and those its default export lists: `export const A = 1, B = 2;` names only A in the first way
  const names = [...new Set([...[...LF(src).matchAll(/^export (?:async )?(?:function|const|let|class) (\w+)/gm)].map((m) => m[1]), ...((LF(src).match(/^export default \{([^{}]*)\};?\s*$/m) || [, ''])[1].split(',').map((x) => x.trim()).filter((x) => /^\w+$/.test(x)))])];
  const code = LF(src).split('\n').filter((l) => !l.startsWith('export default ')).map((l) => rewrite(l, file) ?? l).join('\n').replace(/^export /gm, '').trim();
  return { code, names };
}
export function build(root = '.', name = 'index.html') {
  const P = PAGES[name];
  const read = (p) => LF(readFileSync(`${root}/${p}`, 'utf8'));
  const kernels = P.kernels.map(([ns, file]) => {
    const { code, names } = body(read(file), file);
    return `// ${file}, inlined byte for byte (imports read the scopes above; export removed)\nconst ${ns} = (() => {\n${code}\nreturn { ${names.join(', ')} };\n})();`;
  }).join('\n\n');
  const at = (() => { try { return JSON.parse(read('data/sample-7.json')).notes[0].notes; } catch { return {}; } })();   // the notes on the bench are the recorded ones its answers came from
  return read(P.template).replace(/\{\{(\w+)\}\}/g, (_, k) => escText(at[k] || '').replace(/"/g, '&quot;')).replace('<!--G-->', () => { try { return JSON.parse(read('data/gates.json')).total; } catch { return 'Its'; } }).replace('/*HOUSE_CSS*/', () => read('vendor/house/house.css').trim()).replace('/*KERNELS*/', () => kernels).replace('/*APP*/', () => read(P.app).trim());
}

const escText = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
let runs = 0;
// bake(html, root) → the html with what the page script renders written into it
export async function bake(html, root = '.', baked = DESK) {
  const made = new Map(), binds = new Map();
  const initial = {};
  for (const m of html.matchAll(/<input[^>]*\sid="([^"]+)"[^>]*>/g)) initial[m[1]] = (m[0].match(/\svalue="([^"]*)"/) || [, ''])[1];
  for (const m of html.matchAll(/<select[^>]*\sid="([^"]+)"[^>]*>\s*<option value="([^"]*)"/g)) initial[m[1]] = m[2];
  for (const m of html.matchAll(/<textarea[^>]*\sid="([^"]+)"[^>]*>([^<]*)<\/textarea>/g)) initial[m[1]] = m[2];
  const stub = (key, into) => {
    if (into.has(key)) return into.get(key);
    const e = { id: key, _html: null, value: initial[key] ?? '', style: {}, dataset: {}, disabled: false, addEventListener() {}, click() {}, querySelector() { return stub(`${key}/child`, new Map()); } };
    Object.defineProperty(e, 'innerHTML', { get() { return e._html ?? ''; }, set(v) { e._html = String(v); } });
    Object.defineProperty(e, 'textContent', { get() { return e._html ?? ''; }, set(v) { e._html = escText(v); } });
    into.set(key, e);
    return e;
  };
  const doc = {
    documentElement: { dataset: {} }, getElementById: (id) => stub(id, made), addEventListener() {}, createElement: () => stub('created', new Map()),
    querySelectorAll: (sel) => { const m = sel.match(/^\[data-bind="([^"]+)"\]$/); return m ? [stub(m[1], binds)] : []; },
  };
  const g = globalThis, keep = { document: g.document, window: g.window, fetch: g.fetch, ls: Object.getOwnPropertyDescriptor(g, 'localStorage') };
  const local = { getItem: () => null, setItem() {}, removeItem() {} };
  g.document = doc; g.window = g;
  try { Object.defineProperty(g, 'localStorage', { value: local, configurable: true, writable: true }); } catch { /* the script guards every use */ }
  g.fetch = async (p) => { try { const text = readFileSync(`${root}/${p}`, 'utf8'); return { ok: true, json: async () => JSON.parse(text), text: async () => text }; } catch { return { ok: false, json: async () => null, text: async () => '' }; } };
  try {
    const code = html.slice(html.indexOf('<script type="module">') + 22, html.lastIndexOf('</script>'));
    await import('data:text/javascript;base64,' + Buffer.from(`${code}\n// bake ${++runs}`).toString('base64'));
    await g.__build.ready;
  } finally {
    g.document = keep.document; g.window = keep.window; g.fetch = keep.fetch;
    try { if (keep.ls) Object.defineProperty(g, 'localStorage', keep.ls); else delete g.localStorage; } catch { /* leave it */ }
  }
  let out = html;
  const put = (attr, key, value) => {
    const re = new RegExp(`(<([a-z0-9]+)\\b[^>]*\\s${attr}="${key.replace(/[.$]/g, '\\$&')}"[^>]*>)[^<]*(</\\2>)`, 'g');
    let n = 0;
    out = out.replace(re, (m, open, tag, close) => { n++; return open + value + close; });
    if (n === 0) throw new Error(`bake: no plain-text element on the page for ${attr}="${key}"`);
  };
  for (const id of baked) { const e = made.get(id); if (!e || e._html === null) throw new Error(`bake: the script rendered nothing into #${id}`); put('id', id, e._html); }
  for (const [key, e] of binds) if (e._html !== null) put('data-bind', key, e._html);
  return out;
}
export async function page(root = '.', name = 'index.html') { return bake(build(root, name), root, PAGES[name].baked); }

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const name of Object.keys(PAGES)) { writeFileSync(name, await page('.', name)); console.log(`${name} built and baked`); }
}

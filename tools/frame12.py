# frame12.py: src/frame2.mjs's next() and fits(), step for step, as the exam machine applies them to the scores. test/frame2.test.mjs holds both to the same answers.
import unicodedata as U, re, os, json, torch
SMALL = set(json.load(open('small-12.json' if os.path.exists('small-12.json') else 'data/small-12.json', encoding='utf8')))
TOK = re.compile(r"[^\W_]+(?:['’.,:][^\W_]+)*"); WORD = re.compile(r"[^\W_]+(?:['’.,:][^\W_]+)*['’.,:]?$"); tokens = TOK.findall; MEMO = {}
def known(n):
    if n not in MEMO: MEMO[n] = {w.lower() for w in tokens(n)}
    return MEMO[n]
opens = lambda has, w: w in has or any(x.startswith(w) for x in has); tail = lambda t: (WORD.search(t) or [''])[0]; cut = lambda w: re.sub(r"['’.,:]$", '', w)
alien = lambda t: any(U.category(c)[0] == 'L' and not U.name(c, '').startswith(('LATIN', 'FEMININE', 'MASCULINE', 'FULLWIDTH LATIN', 'MODIFIER')) for c in t)
def due(copy, w, first):   # must this word be one from the notes?
    if copy == 'words': return w.lower() not in SMALL
    return copy != '' and (any(U.category(c)[0] == 'N' for c in w) or (copy == 'names' and not first and U.category(w[:1] or ' ') == 'Lu'))
def taken(G, body, done, notes):   # every word that must come from the notes does, and the one still being written may yet
    if not G['copy'] or not notes: return True
    has = known(notes); part = '' if done else tail(body); all_ = tokens(body[:len(body) - len(part)]); low = part.lower()
    return all(not due(G['copy'], w, i == 0) or w.lower() in has for i, w in enumerate(all_)) and (not part or not due(G['copy'], cut(part), not all_) or opens(has, low) or cut(low) in has or (G['copy'] == 'words' and any(x.startswith(low) for x in SMALL)))
def grows(gap, p, notes): has = known(notes); return tail(gap).lower() not in has or opens(has, tail(gap + p).lower())
L, N = '[^\\W\\d_]', '\\d'; WORDS = re.compile(r"[^\W_]+(?:[.,'’:][^\W_]+)*"); words = lambda t: len(WORDS.findall(t))
SHORT = re.compile(r'(?:^|[\W_])(?:Mr|Mrs|Ms|Dr|St|No|[^\W\d_])$'); digit = lambda c: c != '' and U.category(c)[0] == 'N'
def ends(t):
    for i, c in enumerate(t):
        if c in '.!?' and not digit(t[i + 1:i + 2]) and not SHORT.search(t[max(0, i - 5):i]): return i
    return -1
def code(t):
    out = ''
    for c in t.strip():
        k = U.category(c); s = 'A' if k == 'Lu' else 'a' if k == 'Ll' else '9' if k[0] == 'N' else c; out += '' if s == 'a' and out[-1:] == 'a' else s
    return out
loose = lambda t: re.sub('9+', '9', re.sub('A+', 'A', code(t))); shape = lambda G, t: code(t) if G['exact'] else loose(t)
def held(G, notes):
    if not G['shape']: return []
    up = '[A-Z\u00c0-\u00d6\u00d8-\u00de]'; UP = up if G['exact'] else up + '[A-Za-z\u00c0-\u00d6\u00d8-\u00f6\u00f8-\u00ff]*' if G['caps'] else up + '+'; r = ''.join('[a-z\u00df-\u00f6\u00f8-\u00ff]+' if c == 'a' else UP if c == 'A' else r'\d' + ('' if G['exact'] else '+') if c == '9' else re.escape(c) for c in G['shape']); return [o.upper() if G['caps'] else o for o in re.findall(r'(?<![^\W_])' + r + r'(?![^\W_])', notes)]
odd = lambda t: [c for c in t if U.category(c)[0] not in 'LNM' and c not in ' .!?']
mark = lambda r: not any(U.category(c)[0] in 'LN' or c in '\n|' for c in r); late = lambda t: t.endswith('.') and digit(t[-2:-1])
TITLE = re.compile(r'(?:^|[\W\d_])(?:Mr|Mrs|Ms|Dr|St)\.?$')
def first(t): c = t.strip()[:1]; return 'A' if c and U.category(c) == 'Lu' else '9' if digit(c) else ''
def find(run, t, at):
    if not mark(run) or run[0] not in '.!?': return t.find(run, at)
    i = ends(t[at:]); return -1 if i < 0 or not t.startswith(run, at + i) or (at + i + 1 == len(t) and late(t)) else at + i
def stand(f, t):
    at = k = 0
    while k < len(f['runs']):
        r = f['runs'][k]; i = (0 if t.startswith(r) else -1) if k == 0 and f['open'] else find(r, t, at)
        if i < 0: break
        at = i + len(r); k += 1
    return k, t[at:]
def begun(run, gap):
    had = min(len(run), len(gap))
    while had > 0 and (not gap.endswith(run[:had]) or run[:had] == ' '): had -= 1
    return had
INSIDE = re.compile(r'[^\W_]▢[^\W_]|\d▢[.,:]|\d[.,:]▢\d')   # part way through a word or a figure
def next_(f, t, more=False, notes=''):   # → want, sure, end
    k, gap = stand(f, t); R = f['runs']; G = f['gaps'][k]; n = words(gap); most = float('inf') if TITLE.search(gap) else max(1, int(G['most'] * 1.5))
    own = [] if k == 0 and f['open'] else held(G, notes); so = gap.strip(); c = None if so in own else next((o for o in own if o.startswith(so)), None) if so else own[0] if len(set(own)) == 1 else None
    if c: return (' ' if G['space'] and not gap else '') + c[len(so):], False, False
    if k == len(R): return '', f['shut'] or n >= most or len(gap) > G['long'], False if more else f['shut'] or n >= max(1, G['least'])
    run = R[k]
    if k == 0 and f['open']: return (run[len(t):] if run.startswith(t) else run), True, False
    had = begun(run, gap); on = had > 0 and ((not mark(run[:had]) and not (run[:had] == '\n' and '\n' in G['marks'])) or (G['plain'] and ends(gap) == len(gap) - had and not late(gap)))
    return (run[had or int(gap.endswith(' ') and run.startswith(' ')):] if had or n >= max(1, G['least']) else ''), on or n >= most or len(gap) > G['long'], (not on if more else f['shut'] and k == len(R) - 1 and gap.endswith(run) and late(gap))
may = lambda G, run, g2, own, notes: holds(G, run, g2, g2[:len(g2) - begun(run, g2)], own, notes) or (late(g2) and holds(G, run, g2, g2, own, notes))   # a dot after a figure may be the end, or the middle of 4.50
def holds(G, run, g2, body, own, notes):
    if (body != g2 and body.endswith(' ')) or (G['latin'] and alien(body)) or not taken(G, body, body != g2, notes): return False
    if any(c not in G['marks'] and c not in ",'’- " for c in odd(body)): return False
    if G['plain'] and ends(body[:-1] if late(body) else body) >= 0: return False
    if '  ' in body or any(U.category(c)[0] == 'M' and (i == 0 or U.category(body[i - 1])[0] not in 'LM') for i, c in enumerate(body)) or (G['space'] and g2 and not g2.startswith(' ') and not run.startswith(g2)): return False
    if G['head'] and body.strip() and first(body) != G['head'] and any(U.category(c)[0] in 'LN' for c in body): return False
    if not G['shape']: return True
    s = shape(G, body); return G['shape'].startswith(s) and (body == g2 or s == G['shape']) and (not own or any(o.startswith(body.strip()) if body == g2 else o == body.strip() for o in own))
def fits(f, t, p, notes=''):
    if not p: return False
    want, sure, over = next_(f, t, True, notes); k, _g = stand(f, t); R = f['runs']; G = f['gaps'][k]; run = R[k] if k < len(R) else ''; own = held(G, notes)
    if sure and not (over and run and want == '' and _g.endswith(run)) and not (over and len(_g) <= G['long'] and INSIDE.search(_g[-2:] + '▢' + p) and grows(_g, p, notes)): return bool(want) and (want.startswith(p) or p.startswith(want)) and (not over or taken(G, _g, True, notes))
    k2, g2 = stand(f, t + p)
    if k2 > k:
        at = len(t) - len(_g); full = (t + p)[at:find(run, t + p, at)]
        if (G['least'] > 0 and not words(full)) or (G['shape'] and shape(G, full) != G['shape']) or (G['space'] and not full.startswith(' ')) or full.endswith(' ') or not taken(G, full, True, notes) or (own and full.strip() not in own): return False
    if k2 > k: return not g2 or ((k2 < len(R) or not f['shut']) and may(f['gaps'][k2], R[k2] if k2 < len(R) else '', g2, held(f['gaps'][k2], notes), notes))
    return may(G, run, g2, own, notes)
class Frame:   # the AI's own best word that fits. Set words that are due are leaned towards, and stopping is only for the end
    LOOK = 400
    def __init__(self, ai, frames, start, soft, notes): self.ai, self.f, self.start, self.soft, self.notes, self.memo = ai, frames, start, soft, notes, {}
    def __call__(self, seq, scores):
        for r, f in enumerate(self.f):
            if not f: continue
            ids = seq[r, self.start:].tolist()
            if ids and ids[-1] in self.ai.ends: continue
            read = lambda i: self.ai.tok.decode(i, skip_special_tokens=True); t = read(ids); want, sure, end = next_(f, t, False, self.notes[r]); first = None
            if want: first = self.memo.get(want); first = self.memo.setdefault(want, self.ai.ids(want)[0]) if first is None else first; scores[r, first] += self.soft
            best = None
            for i in scores[r].topk(self.LOOK).indices.tolist():
                if (end if i in self.ai.ends else fits(f, t, read(ids + [i])[len(t):], self.notes[r])): best = i; break
            if best is None:   # nothing of its own fits: the word of the notes it likes best
                own = [i for i in dict.fromkeys(self.ai.ids(' ' + re.sub(r'\s+', ' ', self.notes[r]))) if i not in self.ai.ends]; own.sort(key=lambda i: -float(scores[r, i])); best = next((i for i in own if fits(f, t, read(ids + [i])[len(t):], self.notes[r])), None)
            if best is None: best = first if first is not None else self.ai.ends[0]
            scores[r] = float('-inf'); scores[r, best] = 0.
        return scores

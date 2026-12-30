# pure.py: round 4's practice. Round 3's Spanish and French slipped into English on sums, because the smaller teacher had left
# English in one practice answer in five ("Omar tiene 4 coins ahora"). A bigger teacher writes them again, for 24 more kinds of
# sum, and an answer goes in only when every word of it is in the language it should be in.
#   python pure.py <model> copy think     the page's own copy thinks about every new sum, with no file
#   python pure.py <teacher> big say      the teacher says what each thought found; what is not pure is thrown out
#   python pure.py <teacher> big talk     the same for ordinary questions: the reply says what the thought said, and no more
import sys, re, json
if __name__ == '__main__':
    DO4 = sys.argv[3]; ARGS = ['speak.py', sys.argv[1], sys.argv[2], 'speak', 'none']; code = open('speak.py', encoding='utf8').read(); prac = open('practice.py', encoding='utf8').read()
    if DO4 in ('say', 'again', 'talk'):   # the teacher in four bits, so it fits beside its own working
        a = "AutoModelForCausalLM.from_pretrained(NAME, torch_dtype=torch.float32 if MODE == 'fit' else torch.float16).cuda().eval()"; assert prac.count(a) == 1
        prac = prac.replace(a, "AutoModelForCausalLM.from_pretrained(NAME, quantization_config=__import__('transformers').BitsAndBytesConfig(load_in_4bit=True, bnb_4bit_compute_dtype=torch.bfloat16, bnb_4bit_quant_type='nf4'), device_map={'': 0}).eval()")
    b = "exec(open('practice.py', encoding='utf8').read())"; assert code.count(b) == 1
    sys.argv = ARGS; exec(code.replace(b, 'exec(prac)'))
W = lambda s: set(s.split())
# words that belong to one language and not the other. "a", "on" and "son" are French, "once", "come" and "sale" are Spanish, so they are not here
ENGLISH = W('the an is are was were will has have had it its there they them their he she his her him we our my your you this that these those of and with for from by at into out in more less left now then after before still each every many much how takes take took gets get got gives give needs need can cannot could would should does did not all both between together altogether only day days week weeks hour hours year years people child children friend friends water time times today number remaining remain remains rest sold sell sells bought buy buys spend spends spent new same also not some one two three four five seven eight nine ten')
SPANISH = W('el la los las un una unos unas y de del en a al con por para que se le les su sus es son está están hay tiene tienen quedan queda ahora cada total todos todas más recibe recibirá necesita gasta puede tarda días día hora horas en total después han ha lleva llevan') | W('hace falta suma hacen vuelve vuelven sobra sobran faltan falta')
FRENCH = W("le la les l un une des du de d et à a au aux il elle ils elles en y on son sa ses est sont reste restent restant restants restantes maintenant chaque tout tous toutes total peut faut jours jour heure heures ont encore pour par dans sur avec reçoit dépense doit faudra")
SAME = {'spanish': W('total general hotel animal kilos kilo piano pianos taxi banana bananas metro'), 'french': W('minutes minute train table tables pages page rose roses orange oranges total kilos kilo tickets ticket dollars dollar litres litre photos piano pianos restaurant hotel fruit fruits place places bus sandwichs concert stable rouge taxi six plus tour cent village cousin moment')}
THINGS = {
    'pens': {'spanish': W('bolígrafo bolígrafos pluma plumas lapicero lapiceros'), 'french': W('stylo stylos')},
    'coins': {'spanish': W('moneda monedas'), 'french': W('pièce pièces')},
    'sweets': {'spanish': W('dulce dulces caramelo caramelos golosina golosinas'), 'french': W('bonbon bonbons')},
    'pages': {'spanish': W('página páginas'), 'french': W('page pages')},
    'people': {'spanish': W('persona personas gente pasajeros'), 'french': W('personne personnes gens passagers')},
    'dollars': {'spanish': W('dólar dólares'), 'french': W('dollar dollars')},
    'tins': {'spanish': W('lata latas bote botes'), 'french': W('pot pots boîte boîtes')},
    'ducks': {'spanish': W('pato patos'), 'french': W('canard canards')},
    'buns': {'spanish': W('bollo bollos panecillo panecillos pan panes'), 'french': W('pain pains petits brioche brioches')},
    'drawers': {'spanish': W('cajón cajones'), 'french': W('tiroir tiroirs')},
    'centimetres': {'spanish': W('centímetro centímetros cm'), 'french': W('centimètre centimètres cm')},
    'photos': {'spanish': W('foto fotos fotografía fotografías'), 'french': W('photo photos photographies')},
    'buckets': {'spanish': W('cubo cubos balde baldes cubeta cubetas'), 'french': W('seau seaux')},
    'songs': {'spanish': W('canción canciones'), 'french': W('chanson chansons')},
    'hours': {'spanish': W('hora horas'), 'french': W('heure heures')},
}
def thing4(q, t, s):   # what is counted, by its name in the language; anything not in the table asks for the number alone
    m = re.search(r'\bhow many (?:more )?([a-z]+)', q, re.I); k = m and m.group(1).lower()
    return True if not k or k not in THINGS else any(w.lower() in THINGS[k][s] for w in re.findall(r"[^\W\d_]+", t)) or (k == 'dollars' and '$' in t)
def pure(q, t, s):
    a = [w for w in re.findall(r"[^\W\d_]+", t)]; low = [w.lower() for w in a]; asked = {w for w in re.findall(r"[^\W\d_]+", q) if w == w.lower() and len(w) > 2} - SAME[s]
    if any(c.isalpha() and ord(c) > 0x24f for c in t) or any(w in ENGLISH for w in low) or any(w == w.lower() and w in asked for w in a): return False
    return any(w in (SPANISH if s == 'spanish' else FRENCH) for w in low)
if __name__ == '__main__':
    N = json.load(open('practice-4.json', encoding='utf8')); NEW = {m['q']: m for k in ('practice_sums', 'dev_sums') for m in N[k]}
    if DO4 == 'think':
        T4 = think(list(NEW)); save(T4, 'out/thoughts4.json'); ok = {k: [right3(T4[m['q']], m) for m in NEW.values() if m['kind'] == k] for k in {m['kind'] for m in NEW.values()}}; print('right', {k: round(sum(v) / len(v), 2) for k, v in ok.items()}, took())
    AGAIN = DO4 == 'again'   # the second pass: bullets whose second line is words alone, and pens by their own name
    if DO4 in ('say', 'again'):
        ALL = {**SUMS, **{m['q']: m for m in N['practice_sums']}}; T1 = {**json.load(open('out/thoughts.json', encoding='utf8')), **json.load(open('out/thoughts4.json', encoding='utf8'))}
        qs_ = [q for q in ALL if q in T1 and right3(T1[q], ALL[q])]; debt = re.compile(r'\b(?:lose|loses|lost|owe|owes|short|pierd\w*|debe|perd\w*|doit)\b|[-−]\s?\\?\$?\d', re.I); out = {}
        if len(sys.argv) > 5: qs_ = qs_[::int(sys.argv[5])]
        MORE = {'spanish': ' Traduce todas las palabras al español, también los objetos.', 'french': ' Traduis tous les mots en français, les objets aussi.'}
        if AGAIN: MORE = {'spanish': MORE['spanish'] + ' "Pens" se dice "bolígrafos".', 'french': MORE['french'] + ' « Pens » se dit « stylos ».'}; TWICE = ' Put the answer in the first bullet. Write the second bullet in words alone, with no number in it.'; was = json.load(open('out/say4.json', encoding='utf8')); all_, pens = qs_, [q for q in qs_ if 'many pens' in q]
        for s, (how, *ex) in SAY.items():
            if AGAIN:
                if s not in ('bullets', 'spanish', 'french'): continue
                qs_ = all_ if s == 'bullets' else [q for q in pens for _ in range(3)]; how += TWICE if s == 'bullets' else ''
            with_ = lambda q, t: f'{q}\n\nNotes, already checked:\n{t.strip()}\n\n{how}{MORE.get(s, "")}'; good, lost = {}, []
            got = generate([(chat(NEUTRAL, with_(q, T1[q]), [(with_(a, b), e) for (a, b), e in zip(EXQ, ex)]), None) for q in qs_], bs=32, new=60, warm=.4)
            for q, t in zip(qs_, got):
                t = t.strip(); m = ALL[q]; n = nums(t)
                right = n and right3(t, m) and set(n) <= set(nums(q)) | {m['a']} and m['a'] in n and not re.search(r'[=+×÷*]', t) and not debt.search(t.replace('\n- ', '\n')[2:] if t.startswith('- ') else t.replace('\n- ', '\n')) and not REFUSE.search(t) and ngram_ok(t)
                fits_ = pure(q, t, s) and thing4(q, t, s) if s in MORE else about_it(q, t) and (s == 'plain' or score2(s, t)) and (s != 'analogy' or not re.search(r'\d', re.split(r'(?<=[.!?:])\s', t)[0]))
                if AGAIN and s == 'bullets': fits_ = fits_ and set(n) == {m['a']} and not re.search(r'\d', t.split('\n', 1)[-1])
                if right and fits_: good[(q, t)] = 1
                elif right: lost.append(t)
            out[s] = ([x for x in was[s] if s != 'bullets' and x[0] not in pens] if AGAIN else []) + [[q, t, 'say'] for q, t in good]; print(s, 'kept', len(good), 'of', len(got), 'in', len({ALL[q]['kind'] for q, _ in good}), 'kinds', took(), [t for _, t in list(good)[::max(1, len(good) // 9)]][:9], '| thrown out', lost[::max(1, len(lost) // 6)][:6], flush=True)
        save({**was, **out} if AGAIN else out, 'out/say4.json')
    if DO4 == 'talk':   # ordinary questions too: the reply says what the thought said, in the skill's voice, and nothing else
        T1 = json.load(open('out/thoughts.json', encoding='utf8')); qs_ = [q for q in Q['practice'] if q in T1]; out = {}
        HOW = {'direct': 'Say what the notes say in one or two short, blunt sentences. Add nothing that is not in the notes.', 'spanish': 'Di en español lo que dicen las notas, en dos o tres frases claras y correctas. No añadas nada que no esté en las notas.', 'french': "Dis en français ce que disent les notes, en deux ou trois phrases claires et correctes. N'ajoute rien qui ne soit pas dans les notes.",
               'bullets': "Say what the notes say as three to five short bullet points that start with '- ', and nothing else. Add nothing that is not in the notes.", 'analogy': "Say what the notes say in two or three sentences, and start with one everyday comparison that begins with 'Imagine' or 'Think of' and fits the subject. Add nothing else that is not in the notes.", 'plain': 'Say what the notes say in two or three plain sentences. Add nothing that is not in the notes.'}
        for s, how in HOW.items():
            got = generate([(chat(NEUTRAL, f'{q}\n\nNotes, already checked:\n{T1[q].strip()}\n\n{how}'), None) for q in qs_ for _ in range(2)], bs=24, new=130, warm=.5); good = {}
            for i, t in enumerate(got):
                t = t.strip(); q = qs_[i // 2]
                if re.search(r'[.!?)»"]$', t if s != 'bullets' else t + '.') and not REFUSE.search(t) and ngram_ok(t) and (s == 'plain' or score2(s, t)): good[(q, t)] = 1
            out[s] = [[q, t, 'talk'] for q, t in good]; print(s, 'talk kept', len(good), 'of', len(got), took(), [[q, t] for q, t in list(good)[::max(1, len(good) // 3)]][:3], flush=True)
        save(out, 'out/talk4.json')
    print('PURE DONE', took())

**Live: https://sjgant80-hub.github.io/fallstate/**

# FallState

Load a skill into a frozen AI the way you load a file. A few kilobytes, no weight changed, running in your own browser.
Make your own from a few answers written the way you want them.

- **The page** is the product: pick a skill, ask a question, read both answers, save them; or write your own skill and keep the file.
- **The claims** are in `CLAIMS.md` to `CLAIMS-6.md`, each sealed (`SEAL.json` to `SEAL-6.json`) before its exam. The recorded answers are in `data/exam-5.json` (round 5, the page's numbers), `data/exam-4.json` (round 4), `data/exam-3.json` (round 3), `data/exam-2.json` (round 2) and `data/run-*.json` (round 1). `src/round5.mjs`, `src/round4.mjs`, `src/round3.mjs`, `src/round2.mjs`, `src/claims.mjs` and `src/copy.mjs` mark them.
- **Round 3.** One pass became two. The AI answers with the file out. That thought goes beside the question, and the reply is written with the file in. A skill is one list of 896 numbers, trained with every weight frozen, that acts only while the AI writes.
- **Round 4.** The wiring stayed and the practice changed: a bigger teacher, 40 kinds of sum, no English in a Spanish or French answer, and replies to open questions written from the AI's own thought.
- **Round 5.** A skill brings its own word list. The few words a question needs go beside the thought, and a listed word the AI has begun is finished as listed. Type your own pairs, `customers = guests`, and they are used and saved in the file.
- **The result.** Seven of eight claims pass. On 100 fresh questions the five skills go from 0, 0, 0, 0 and 2 in 100 to 90 (straight talk), 94 (Spanish), 94 (bullet points), 96 (French) and 100 (paint a picture). Of 400 fresh sums the AI gets 321 with no file, and 318, 300, 306, 315 and 311 with one. For 64 things no practice held, right answers in Spanish and French used the right word 320 times in 320; round 4's files 59 in 327. Given a house word, one in four of them invented, 359 of 368 right answers used it.
- **What failed.** V4: right sums said properly reach 313 of 318 and 302 of 306 for straight talk and bullet points, but 221 of 300 in Spanish, 267 of 315 in French and 274 of 311 for paint a picture. The thing counted is right; words around it stay in English ("el van", "le workshop"), and the picture sometimes talks of cookies when the sum was about sweets. The sealed rule also fails short answers that are right; put right it gives Spanish 255 and French 292, and V4 still fails.
- **The right word can come too soon.** In 32 of those 320 answers it is not straight after its number: "El van lleva campanas 32 en total". The lean is the cause. On the practice sums the same files did it 0 times in 217 with no lean, 3 in 309 with a gentler one, and 20 in 309 with the one that shipped.
- **What it does not fix.** A long reply in Spanish or French still wanders from the thought: the judge finds 12 and 10 in 100 that say only what the thought said.
- **What is next.** Round 6 leans less, lists the words around the thing as well, and practises naming the thing inside the picture.
- **The skills** are in `skills/`. `src/skill.mjs` reads and checks them.

```
node --test                          the tests
node scripts/seal.mjs --check        nothing sealed has changed
node scripts/walk.mjs                use the page in Chrome, with the real model
python tools/steer.py dev|test ...   make the skills and sit the first exam, on a graphics card
python tools/steer4.py dev|test ...  the same, from the page's own 4-bit copy
python tools/graph.py ...            the graph that takes skills, from the published model
python tools/check_graph.py ...      with nothing loaded, that graph scores exactly as the published one
python tools/practice.py ...         round 2: write the practice, train the skills, tune them, sit the exam
python tools/speak.py ...            round 3: practise speaking from a thought, and tune
python tools/exam3.py ... look|test  round 3: the rehearsal, and the sealed exam
python tools/pure.py ...             round 4: a bigger teacher writes the practice again, and every answer is checked
python tools/stay.py ...             round 4: practise, tune, and judge whether replies stay with the thought
python tools/exam4.py ... look|test  round 4: the rehearsal, and the sealed exam
python tools/list5.py                round 5: the word list, and practice sums that make a skill read it
python tools/learn5.py ...           round 5: practise with the list, tune, and set the lean
python tools/exam5.py ... look|test  round 5: the rehearsal, and the sealed exam
node scripts/parity.mjs ...          the page's engine in Chrome beside what the exam machine wrote
```

Steering a language model by adding a difference of its states is published research: activation addition (Turner and
others) and contrastive activation addition (Rimsky and others). The model is Qwen2.5 by the Qwen team (Apache 2.0).

Powered by the Konomi architecture, created by Thomas Frumkin.
DSI (Distributed Synthetic Intelligence) and GEP by Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC.

MIT licence, holder Simon Gant. Built by Kar.

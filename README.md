**Live: https://sjgant80-hub.github.io/fallstate/**

# FallState

Load a skill into a frozen AI the way you load a file. A few kilobytes, no weight changed, running in your own browser.
Make your own from a few answers written the way you want them.

- **The page** is the product: pick a skill, ask a question, read both answers, save them; or write your own skill and keep the file.
- **The claims** are in `CLAIMS.md` to `CLAIMS-5.md`, each sealed (`SEAL.json` to `SEAL-5.json`) before its exam. The recorded answers are in `data/exam-4.json` (round 4, the page's numbers), `data/exam-3.json` (round 3), `data/exam-2.json` (round 2) and `data/run-*.json` (round 1). `src/round4.mjs`, `src/round3.mjs`, `src/round2.mjs`, `src/claims.mjs` and `src/copy.mjs` mark them.
- **Round 3.** One pass became two. The AI answers with the file out. That thought goes beside the question, and the reply is written with the file in. A skill is one list of 896 numbers, trained with every weight frozen, that acts only while the AI writes.
- **The result.** On 100 fresh questions the five skills go from 1, 0, 0, 0 and 10 in 100 to 95 (straight talk), 94 (Spanish), 94 (bullet points), 95 (French) and 72 (paint a picture). Of 400 fresh sums the AI gets 284 with no file, and 287, 285, 263, 286 and 286 with one. All seven claims passed, so the two that failed in round 2 are answered.
- **What is next.** In 98 of 400 Spanish sums and 50 of 400 French ones some of the words are English, because some of the practice answers were. Round 4 cleans the practice. `src/slips.mjs` counts it.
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
node scripts/parity.mjs ...          the page's engine in Chrome beside what the exam machine wrote
```

Steering a language model by adding a difference of its states is published research: activation addition (Turner and
others) and contrastive activation addition (Rimsky and others). The model is Qwen2.5 by the Qwen team (Apache 2.0).

Powered by the Konomi architecture, created by Thomas Frumkin.
DSI (Distributed Synthetic Intelligence) and GEP by Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC.

MIT licence, holder Simon Gant. Built by Kar.

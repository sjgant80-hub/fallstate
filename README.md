**Live: https://sjgant80-hub.github.io/fallstate/**

# FallState

Load a skill into a frozen AI the way you load a file. A few kilobytes, no weight changed, running in your own browser.
Make your own from a few answers written the way you want them.

- **The page** is the product: pick a skill, ask a question, read both answers, save them; or write your own skill and keep the file.
- **The claims** are in `CLAIMS.md`, `CLAIMS-2.md` and `CLAIMS-3.md`, each sealed (`SEAL.json`, `SEAL-2.json`, `SEAL-3.json`) before its exam. The recorded answers are in `data/exam-2.json` (round 2, the page's numbers) and `data/run-*.json` (round 1). `src/round2.mjs`, `src/claims.mjs` and `src/copy.mjs` mark them. `src/score3.mjs` is a fairer rule for sums, written after the exam and shown beside the sealed marks.
- **Round 2.** A skill is one list of 896 numbers, trained with every weight frozen on answers that show the skill and are right. It acts only while the AI writes, as a push or as a balance point that adds only what is missing.
- **The result.** On 100 fresh questions the five skills go from 0, 0, 0, 0 and 3 in 100 to 92 (straight talk), 91 (Spanish), 88 (bullet points), 95 (French) and 68 (paint a picture). R1, R2, R5 and R6 passed. **R3 and R4 failed:** of 400 fresh sums the AI gets 292 with no file, and 255, 220, 303, 256 and 205 with one. Only bullet points kept nine in ten. Round 1's files left it between 5 and 27 of 60.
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
node scripts/parity.mjs ...          the page's engine in Chrome beside what the exam machine wrote
```

Steering a language model by adding a difference of its states is published research: activation addition (Turner and
others) and contrastive activation addition (Rimsky and others). The model is Qwen2.5 by the Qwen team (Apache 2.0).

Powered by the Konomi architecture, created by Thomas Frumkin.
DSI (Distributed Synthetic Intelligence) and GEP by Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC.

MIT licence, holder Simon Gant. Built by Kar.

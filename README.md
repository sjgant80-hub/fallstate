**Live: https://sjgant80-hub.github.io/fallstate/**

# FallState

Load a skill into a frozen AI the way you load a file. A few kilobytes, no weight changed, running in your own browser.
Make your own from a few answers written the way you want them.

- **The page** is the product: pick a skill, ask a question, read both answers, save them; or write your own skill and keep the file.
- **The claims** are in `CLAIMS.md` to `CLAIMS-5.md`, each sealed (`SEAL.json` to `SEAL-5.json`) before its exam. The recorded answers are in `data/exam-4.json` (round 4, the page's numbers), `data/exam-3.json` (round 3), `data/exam-2.json` (round 2) and `data/run-*.json` (round 1). `src/round4.mjs`, `src/round3.mjs`, `src/round2.mjs`, `src/claims.mjs` and `src/copy.mjs` mark them.
- **Round 3.** One pass became two. The AI answers with the file out. That thought goes beside the question, and the reply is written with the file in. A skill is one list of 896 numbers, trained with every weight frozen, that acts only while the AI writes.
- **Round 4.** The wiring stayed and the practice changed: a bigger teacher, 40 kinds of sum, no English in a Spanish or French answer, and replies to open questions written from the AI's own thought.
- **The result.** On 100 fresh questions the five skills go from 1, 0, 0, 0 and 7 in 100 to 93 (straight talk), 94 (Spanish), 99 (bullet points), 97 (French) and 98 (paint a picture). Of 400 fresh sums the AI gets 304 with no file, and 310, 296, 284, 282 and 308 with one. A judge finds 30.6 more replies in 100 that say only what the AI first thought than with round 3's files.
- **What failed.** Two of the seven claims. U4: right sums said properly reach 310 of 310, 278 of 284 and 282 of 308 in English, but 200 of 296 in Spanish and 187 of 282 in French, because nouns they never practised come out wrong. U3: French got 126 of the new kinds of sum and needed 129.
- **What is next.** Round 5 looks the words up before it speaks. Saying a long thought one point at a time was tried first, on round 3's used exam (`tools/points.py`), and made it worse: Spanish replies that stay with the thought fell from 20 in 100 to 11.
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

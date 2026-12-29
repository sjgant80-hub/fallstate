**Live: https://sjgant80-hub.github.io/fallstate/**

# FallState

Load a skill into a frozen AI the way you load a file. A few kilobytes, no weight changed, running in your own browser.
Make your own from a few answers written the way you want them.

- **The page** is the product: pick a skill, ask a question, read both answers, save them; or write your own skill and keep the file.
- **The claims** are in `CLAIMS.md` and `CLAIMS-2.md`, each sealed (`SEAL.json`, `SEAL-2.json`) before its exam. The recorded answers are in `data/run-small.json`, `data/run-large.json` and `data/run-copy.json`; `src/claims.mjs` and `src/copy.mjs` mark them.
- **The result.** S1 to S5 pass: five skills of five, on a 0.5B and a 1.5B AI at 16 bits. S6 fails: on the 4-bit copy the page runs, three of five hold (Spanish 0 to 97 in 100, French 0 to 100, paint a picture 8 to 78). Bullet points and straight talk do not, and are not on the shelf. A loaded skill also costs the small AI its sums.
- **The skills** are in `skills/`. `src/skill.mjs` reads and checks them.

```
node --test                          the tests
node scripts/seal.mjs --check        nothing sealed has changed
node scripts/walk.mjs                use the page in Chrome, with the real model
python tools/steer.py dev|test ...   make the skills and sit the first exam, on a graphics card
python tools/steer4.py dev|test ...  the same, from the page's own 4-bit copy
python tools/graph.py ...            the graph that takes a skill, from the published model
```

Steering a language model by adding a difference of its states is published research: activation addition (Turner and
others) and contrastive activation addition (Rimsky and others). The model is Qwen2.5 by the Qwen team (Apache 2.0).

Powered by the Konomi architecture, created by Thomas Frumkin.
DSI (Distributed Synthetic Intelligence) and GEP by Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC.

MIT licence, holder Simon Gant. Built by Kar.

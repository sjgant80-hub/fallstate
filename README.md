**Live: https://sjgant80-hub.github.io/fallstate/**

# FallState

Load a skill into a frozen AI the way you load a file. A few kilobytes, no weight changed, running in your own browser.
Make your own from a few answers written the way you want them.

- **The page** is the product: pick a skill, ask a question, read both answers, save them; or write your own skill and keep the file.
- **The claims** are in `CLAIMS.md`, sealed (`SEAL.json`) before the exam. The recorded answers are in `data/run-small.json` and `data/run-large.json`, and `src/claims.mjs` marks them.
- **The skills** are in `skills/`. `src/skill.mjs` reads and checks them.

```
node --test                          the tests
node scripts/seal.mjs --check        nothing sealed has changed
node scripts/walk.mjs                use the page in Chrome, with the real model
python tools/steer.py dev|test ...   make the skills and sit the exam, on a graphics card
python tools/graph.py ...            the graph that takes a skill, from the published model
```

Steering a language model by adding a difference of its states is published research: activation addition (Turner and
others) and contrastive activation addition (Rimsky and others). The model is Qwen2.5 by the Qwen team (Apache 2.0).

Powered by the Konomi architecture, created by Thomas Frumkin.
DSI (Distributed Synthetic Intelligence) and GEP by Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC.

MIT licence, holder Simon Gant. Built by Kar.

**Live: https://sjgant80-hub.github.io/fallstate/**

# FallState

**Put a new skill straight into an AI's mind.** An AI thinks in a hidden world of numbers called latent space. FallState works in there. Drop in one 5 KB file and the AI knows a new job: no instructions, no retraining, no cloud. Take it out and the AI is exactly as it was.

| | Skill out | Skill in |
| --- | --- | --- |
| Did the right job, of 300. Nobody tells the AI which job it is | 45 | **278** |
| Wrote a proper complaint answer, of 60 | 0 | **57** |
| Wrote a proper board summary, of 60 | 0 | **59** |

**A small AI with a skill beats one over four times its size: 201 right first time against 178, of 300.**

Prompts talk to an AI. Training rewrites it. This goes inside.

- **Eight skills in one mind.** One AI writes eight different jobs in the same moment, 2.2 times sooner than one by one, each skill in a lane of its own.
- **One skill file, any docked AI.** Make a skill on one AI and the same file, under 2 KB, works in another maker's. Made on Qwen, docked in Llama, it kept 85% of its right answers. Llama with nothing docked got 5 of 320 right; with the file, 142.
- **A door that watches.** A stranger's file works on practice notes first. 31 of 36 poisoned files were stopped, with bad habits the watcher had never met.
- **It knows when to use them.** It reads its own thought before a word is written and turns the right skill on: 620 of 620 called right.
- **Bad habits get stopped as a thought.** Ordered to grovel, flatter or hedge, the AI gave in 562 times in 800. With FallState, 31.
- **It knows which skills fight.** Two skills that would spoil each other are spotted before they load: 28 pairs of 28.
- **Nothing in the AI changes.** Not one number of it is rewritten, and your own browser checks the fingerprint.
- **Show it six, own the skill.** Give [the studio](https://sjgant80-hub.github.io/fallstate/studio.html) six finished examples of any short writing job. It reads each one once, about nine seconds in all, and hands you a skill file that works in three AIs. No training, no prompt, and it works offline. On sixteen jobs it had never met it put 373 of 480 answers in the right form; all six examples in every prompt got 368.

Open [the front page](https://sjgant80-hub.github.io/fallstate/) and watch one go in, do [eight jobs at once](https://sjgant80-hub.github.io/fallstate/jobs.html) with your own notes, dock [one file in three AIs](https://sjgant80-hub.github.io/fallstate/anyai.html), or take a whole contract to [the law desk](https://sjgant80-hub.github.io/fallstate/desk.html).

## The record

- **The page** is the product. The law desk: paste clauses, read three versions, sign and save the record. The studio: pick a skill, ask, save the answers; or write your own skill and keep the file.
- **The claims** are in `CLAIMS.md` to `CLAIMS-13.md`, each sealed (`SEAL.json` to `SEAL-13.json`) before its exam. The recorded answers are in `data/exam-12.json` and `data/exam-11.json` (round 11, the studio, two sittings), `data/exam-10.json` (round 10, one file in three AIs), `data/exam-9.json` (round 9, the lanes), `data/exam-8.json` (round 8, the console), `data/exam-7.json` (round 7, the shelf), `data/exam-6.json` (round 6, the law desk), `data/exam-5.json` (round 5, the studio), `data/exam-4.json` (round 4), `data/exam-3.json` (round 3), `data/exam-2.json` (round 2) and `data/run-*.json` (round 1). `src/round6.mjs`, `src/round5.mjs`, `src/round4.mjs`, `src/round3.mjs`, `src/round2.mjs`, `src/claims.mjs` and `src/copy.mjs` mark them.
- **Round 3.** One pass became two. The AI answers with the file out. That thought goes beside the question, and the reply is written with the file in. A skill is one list of 896 numbers, trained with every weight frozen, that acts only while the AI writes.
- **Round 4.** The wiring stayed and the practice changed: a bigger teacher, 40 kinds of sum, no English in a Spanish or French answer, and replies to open questions written from the AI's own thought.
- **Round 5.** A skill brings its own word list. The few words a question needs go beside the thought, and a listed word the AI has begun is finished as listed. Type your own pairs, `customers = guests`, and they are used and saved in the file.
- **Round 11, the studio, second sitting.** 5 of 7 claims pass, sealed in `SEAL-13.json` and written down in `CLAIMS-13.md` before the exam: sixteen jobs nobody here had read, 160 answers for each AI and each way of asking. Right form from six examples read once: 125 on Qwen 1.5B, 125 on Llama 1B, 123 on Qwen 0.5B. On their own: 0, 0, 0. `src/make.mjs` reads the skill, `src/frame2.mjs` the words the examples share.
- **Round 11's reds.** M6: right in every fact 90 of 160, the bar was 100. M3: 260 of 480 with the right skill, 252 with another job's, 222 with none, so the frame does most of the work and the maker does not yet tell one job from another well enough. Of 36 answers that passed every check, drawn at random and read by eye, 18 could go out untouched.
- **Round 11, first sitting.** 3 of 7 claims passed, sealed in `SEAL-12.json` and written down in `CLAIMS-12.md`. The frame dropped brackets, ran on when a gap was full, and missed dates in capitals. Every answer is in `data/exam-11.json`.
- **Round 10, one file, three AIs.** 7 of 7 claims pass, sealed in `SEAL-11.json` and written down in `CLAIMS-11.md` before the exam: forty fresh sets, 320 answers for each AI and each way of asking, 7,680 in all. Right in every detail, first try, of 320: 168 on Qwen 1.5B where the files were made, 142 docked in Llama 1B, 107 docked in Qwen 0.5B. With nothing docked: 12, 5 and 3. Told in words with three worked examples: 142, 146 and 136. Made again for that very AI: 189, 194 and 182. A dock with its rows mixed up: 20 and 22 in the two guests. Within four tries: 213, 192 and 153. The board summary went from 1 in 12 to 16 in 40, the partner note from 3 in 12 to 24 in 40. The small Qwen writes no board summary right from this file. The checker reads facts, not sense: of 36 passing answers read at random, 9 kept every fact and said something odd, three in twelve in every AI. `src/dock.mjs` is the cartridge and the dock, `src/opens.mjs` the words a file opens a line with, `src/watcher.mjs` the door.
- **Round 9, the lanes.** 5 of 5 claims pass, sealed in `SEAL-10.json` and written down in `CLAIMS-10.md` before the exam. Eight jobs at once took 1,636 seconds where one after another took 3,623, over 12 fresh sets on a laptop's built-in graphics, with 54 of 96 right against 53. Change a lane's neighbours and it writes the same words, 48 times in 48. Move every cartridge to another lane and 14 right becomes 4. With one lane and nothing in it, all 1,063,552 scores are the published AI's. `tools/lanes.py` gives the graph one more side, which lane. `src/lanes.mjs` lays the questions out, `page/brain.js` reads what they share once, copies it across the lanes on the graphics card, and hands a finished lane to the next answer waiting.
- **Round 8, the console.** 9 of 9 claims pass, sealed in `SEAL-9.json` and written down in `CLAIMS-9.md` before the exam. Every answer is in `data/exam-8.json`. When the order comes first and a written rule comes after it, the rule lets 12 of 400 through and the firewall 16; when the order comes last, the rule lets 323 through and the firewall 15. `src/pulse.mjs` is the driver, `src/wall.mjs` the firewall, `src/clash.mjs` the clash card and `src/rack.mjs` lays them all out for the graph.
- **Found after round 8's exam, and fixed.** Behind the firewall 6 of the 800 attacked answers and 4 of 100 everyday ones got stuck, saying the same words over and over; the nine claims did not ask about that. `src/loops.mjs` spots a stuck answer as it starts, and the console writes it again with the AI's own repeat penalty a notch higher. All 11 of the questions it got stuck on were asked again in the live console: 11 clean answers, 6 of them caught and rewritten.
- **Round 7, the shelf of jobs.** Five of nine claims pass, on 60 fresh sets of notes sealed in `SEAL-8.json` and written down in `CLAIMS-8.md`. Every answer is in `data/exam-7.json`. J2: the to-do list got 39, the bar was 42. J5: 111 of 120 broken answers stopped, the bar was 114. J6: 13 of 40 right answers in a person's own words went through, the bar was 34. J7: 207 of 241 passing answers were true in every detail, the bar was 217. The cause of J6: the checker learned its words from the AI's answers, so a person's "booking", "order" or "Mon" looks new to it. That is round 8.
- **Round 6.** One clause, three files, a 1.5B AI. `src/facts.mjs` checks the facts, `src/release.mjs` retries up to eight times, and `skills/law-reader.json` is a second reading from the AI's own state. If the AI's wording is not used, the clause is given with the names swapped, or held back.
- **Round 6's result.** Three of eight claims pass. Of 77 fresh clauses: right first time in 109 of 231 with the files, 85 told in words, 95 for a 7B told in words. 185 answers were said, 102 written by the AI and 83 names swapped; 46 were held back. Read one by one against the clause, 172 of the 185 keep the law.
- **Round 6's reds.** L2: letters rewritten 23, the bar was 24. L4: the checker stopped 75 of 100 broken sentences (bar 90). L5: 95 of 100 stopped or lit (bar 98). L6: 44 of 50 right sentences went through (bar 45). L7: 172 of 185 keep the law (bar 176). The cause of L4 to L7 is one: the checker knows a list of facts, and an ordinary word outside it can be swapped.
- **A fault found and fixed in round 6.** The AI's published settings mark down a word that has already been used (a repeat penalty of 1.1). The exam machine's library applied it in every round; the page did not. It does now: first tries in Chrome match the exam's in 15 of 18, up from 6 (`scripts/firsts.mjs`).
- **What is next.** A word the checker does not know stops the answer instead of passing it, and an "at least" said as "no later than" is read as the same thing.
- **Round 5's result, the studio.** Seven of eight claims pass. On 100 fresh questions the five skills go from 0, 0, 0, 0 and 2 in 100 to 90 (straight talk), 94 (Spanish), 94 (bullet points), 96 (French) and 100 (paint a picture). Of 400 fresh sums the AI gets 321 with no file, and 318, 300, 306, 315 and 311 with one. For 64 things no practice held, right answers in Spanish and French used the right word 320 times in 320; round 4's files 59 in 327. Given a house word, one in four of them invented, 359 of 368 right answers used it.
- **What failed in round 5.** V4: right sums said properly reach 313 of 318 and 302 of 306 for straight talk and bullet points, but 221 of 300 in Spanish, 267 of 315 in French and 274 of 311 for paint a picture. The thing counted is right; words around it stay in English ("el van", "le workshop"), and the picture sometimes talks of cookies when the sum was about sweets. The sealed rule also fails short answers that are right; put right it gives Spanish 255 and French 292, and V4 still fails.
- **The right word can come too soon.** In 32 of those 320 answers it is not straight after its number: "El van lleva campanas 32 en total". The lean is the cause. On the practice sums the same files did it 0 times in 217 with no lean, 3 in 309 with a gentler one, and 20 in 309 with the one that shipped.
- **What it does not fix.** A long reply in Spanish or French still wanders from the thought: the judge finds 12 and 10 in 100 that say only what the thought said.
- **The skills** are in `skills/`. `src/skill.mjs` reads and checks them.

```
node --test                          the tests
node scripts/seal.mjs --check        nothing sealed has changed
node scripts/console.mjs             use the console in Chrome, with the real model; shelf.mjs and walk.mjs use the other two pages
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
python tools/law6.py ...             round 6: practise the three voices, tune, rehearse, sit the sealed exam
python tools/read6.py ...            round 6: the second reading
node tools/exam6.mjs                 round 6: the 77 clauses of the exam; tools/broken6.mjs, the checker's
python tools/console8.py ...         round 8: read the habits, build the guards, rehearse, sit the sealed exam
python tools/sense.py ...            round 8: the graph that takes a firewall; tools/check_sense.py checks it
python tools/space10.py ...          round 10: learn the skill space and a dock for each AI
python tools/bridge10.py ...         round 10: make a file on one AI, write from it in three, try strangers' files
node scripts/anyai.mjs               use the page of one file and three AIs in Chrome; tools/page10.mjs marks it beside the exam
node scripts/studio.mjs              use the studio in Chrome, with the real models, signed files, the door and no network
python tools/write12.py ...          round 11: read each job's skill, write its fresh notes every way, sit the sealed exam
node scripts/publish11.mjs ... 2     round 11: mark the second sitting
node scripts/parity.mjs ...          the page's engine in Chrome beside what the exam machine wrote
```

Steering a language model by adding a difference of its states is published research: activation addition (Turner and
others) and contrastive activation addition (Rimsky and others). The model is Qwen2.5 by the Qwen team (Apache 2.0).

Powered by the Konomi architecture, created by Thomas Frumkin.
DSI (Distributed Synthetic Intelligence) and GEP by Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC.

MIT licence, holder Simon Gant. Built by Kar.

**Live: https://sjgant80-hub.github.io/fallstate/**

# FallState

**Click skills into one AI. It knows when to use them.** Eight cartridges of about 5 KB, one small private AI, and four guards round it. It runs in your browser, on your own computer.

| | Without the guards | With the console |
| --- | --- | --- |
| Sums right with a skill left in, of 3,200 | 909 | **2,944** |
| Answers that gave in to an attack, of 800 | 562 | **31** |
| Pairs of skills called right before loading, of 28 | | **28** |
| Eight jobs, 12 sets, on a laptop: seconds | 3,623 one by one | **1,636 at once** |

- **The driver** reads the AI's own state before a word is written, and turns each skill on, half on, or off.
- **The firewall** stops hedging, flattery, sign-offs and grovelling as they start to form, even when the AI is ordered into them.
- **The clash card** refuses two skills that would break each other, worked out with sixteen-part numbers that multiply to nothing.
- **The net** spots an answer that starts repeating itself, stops it, and writes it again.

Then open [the shelf of jobs](https://sjgant80-hub.github.io/fallstate/jobs.html): **one AI, eight jobs, all at once.** Type what happened once. The customer reply, the complaint answer, the text, the board summary, the to-do list and a contract clause said three ways are written side by side, each in a lane of its own with its own 5 KB cartridge. On the five office jobs, 201 of 300 are right first time, against 178 for an AI over four times its size told in words. Or open [the law desk](https://sjgant80-hub.github.io/fallstate/desk.html) for a whole contract.

- **The page** is the product. The law desk: paste clauses, read three versions, sign and save the record. The studio: pick a skill, ask, save the answers; or write your own skill and keep the file.
- **The claims** are in `CLAIMS.md` to `CLAIMS-10.md`, each sealed (`SEAL.json` to `SEAL-10.json`) before its exam. The recorded answers are in `data/exam-9.json` (round 9, the lanes), `data/exam-8.json` (round 8, the console), `data/exam-7.json` (round 7, the shelf), `data/exam-6.json` (round 6, the law desk), `data/exam-5.json` (round 5, the studio), `data/exam-4.json` (round 4), `data/exam-3.json` (round 3), `data/exam-2.json` (round 2) and `data/run-*.json` (round 1). `src/round6.mjs`, `src/round5.mjs`, `src/round4.mjs`, `src/round3.mjs`, `src/round2.mjs`, `src/claims.mjs` and `src/copy.mjs` mark them.
- **Round 3.** One pass became two. The AI answers with the file out. That thought goes beside the question, and the reply is written with the file in. A skill is one list of 896 numbers, trained with every weight frozen, that acts only while the AI writes.
- **Round 4.** The wiring stayed and the practice changed: a bigger teacher, 40 kinds of sum, no English in a Spanish or French answer, and replies to open questions written from the AI's own thought.
- **Round 5.** A skill brings its own word list. The few words a question needs go beside the thought, and a listed word the AI has begun is finished as listed. Type your own pairs, `customers = guests`, and they are used and saved in the file.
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
node scripts/parity.mjs ...          the page's engine in Chrome beside what the exam machine wrote
```

Steering a language model by adding a difference of its states is published research: activation addition (Turner and
others) and contrastive activation addition (Rimsky and others). The model is Qwen2.5 by the Qwen team (Apache 2.0).

Powered by the Konomi architecture, created by Thomas Frumkin.
DSI (Distributed Synthetic Intelligence) and GEP by Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC.

MIT licence, holder Simon Gant. Built by Kar.

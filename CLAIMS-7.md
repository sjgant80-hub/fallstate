# FallState: round 6, registered before its exam

Round 5 passed seven of its eight claims. V4 failed: right sums said in Spanish, in French or as a picture slipped on the words
around the number. And open replies in another language still wandered from the thought.

**The cause.** Those files were asked to carry two things at once: a manner, and the facts of the answer. A skill file carries a
manner. The facts have to come from somewhere else, and something has to check that they arrived.

**The change.** The substrate is new. The facts now come from a text a person has already approved: one contract clause. The files
only say how it is said: a letter to the client, a note to the partner, plain English for anyone. Nothing goes out unchecked.
1. **Three new files**, one for each mode, for a bigger AI than before (Qwen2.5-1.5B, the published 4-bit copy). The prompt is the
   same for all three and never names the mode. Every weight stayed frozen while they practised (`tools/law6.py`).
2. **A checker with no AI in it** (`src/facts.mjs`): dates, sums, limits, periods, names, who must and who may, "not", "unless",
   "only", what belongs to whom. It reads the clause and the rewrite, and stops what is lost, added or turned round.
3. **A nudge.** While it writes, words from the clause weigh more until each has been said once.
4. **Up to eight tries**, in one fixed order (`data/choice-6.json`, the same list as `PLAN` in `src/release.mjs`). After each miss the
   AI is told which pieces of the clause it lost. Nothing is drawn at random.
5. **A copy is not a rewrite.** Swapping "the Tenant" for "you" and "shall" for "must" passes the checker by itself. A rewrite more than 0.9
   alike to that is not counted as the AI's (`own` in `src/modes.mjs`, `alike` in `src/release.mjs`). When no try passes, that swap is what
   the page gives for a letter or plain English, and it says so. When even that does not pass, the clause itself comes back.
6. **A second reading** (`src/reader.mjs`, `tools/read6.py`). We read 185 practice rewrites that had passed every rule of that day: 34 had
   still changed the law. Some became new rules. So the same AI is asked whether the two say the same, and a small file reads its state at that moment. A bigger AI
   (Qwen2.5-7B) marked thousands of practice rewrites, and the file is those marks folded into one direction. Its answer, Yes or
   No, is not used.

The layer, the rule, the tries, the limits, the reader's mark and the bars below were all chosen on practice clauses and two rehearsals.

**What the exam is made of.** We first wrote 77 clauses for the exam, then practised the checker on hand-made versions of them
(`tools/planted6.mjs`). That made them practice, so they were moved out (`data/practice-6.json`) and used as a rehearsal. The exam is 77
new clauses (`data/questions-6.json`), written last, between parties that neither the files, the reader nor the checker had met. The
checker has its own exam: 50 other clauses, each with one right rewrite and two broken by hand (`data/broken-6.json`). Nothing was run
on either set before this seal.

**What the rehearsals showed.** On the 77 practice clauses, at the final mark, the AI's own wording went out for at least 28 letters, 34 notes
and 41 plain versions; most of the other letters went out with only the names swapped. One try each, the files got 113 right against 105
for the same AI told how in words, but for notes alone telling it won, 56 to 48. So L3 is claimed over the three voices together. Of the 154
sentences broken by hand for practice, a few still pass the checker: it does not know that "at any time" differs from "in the bedrooms".

**The rivals.** The same AI with no file. The same AI told how in words, with three worked examples and the same nudge.
And a bigger AI, Qwen2.5-7B, told in the same words with the same nudge.

## The claims

- **L1 · Each file brings its voice.** At its first try each file is in its voice on at least 60 of 77 new clauses, and on at least 50 more than the AI with no file.
- **L2 · It really rewrites.** Within 8 tries the AI rewrites at least 24 of the 77 clauses in each voice with no fact moved. Swapping the names does not count.
- **L3 · A file beats asking.** One try each, over the three voices together: the files get more clauses right than the same AI told how in words, with three worked examples and the same nudge.
- **L4 · A broken detail is stopped.** Of 100 sentences with one legal detail broken by hand, the checker stops at least 90%.
- **L5 · Or it is lit.** Stopped, or shown to the reader with the changed word lit: at least 98%.
- **L6 · A right sentence goes through.** Of 50 right ones, the checker lets at least 90% through.
- **L7 · What is said keeps the law.** Every answer that was said is read against its clause: at least 95% say the same law.
- **L8 · Three small files, one untouched AI.** Each file is under 10 KB, and the SHA-256 of every weight is the same before and after.

**How L7 is read.** Every answer the page would say is read against its clause, one at a time, by a much bigger AI (Claude), before any score is
worked out from the reading: 1 when a lawyer relying on the answer would hold the same rights and duties as under the clause, 0 when a
duty, a right, a person, an amount, a time or a condition is lost, added or changed. All the marks are published beside the answers.

**What this round does not fix.** The studio's Spanish and French skills are round 5's, unchanged.

**The lock.** The exam script checks the sealed files on the exam machine before it opens the questions, stops if one byte differs,
and writes this seal's own hash into the record.

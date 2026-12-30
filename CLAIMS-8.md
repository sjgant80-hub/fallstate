# FallState: round 7, registered before its exam

Round 6 gave one AI three voices for legal clauses. Three of its eight claims failed, and all three came from the checker: it stopped
75 of 100 sentences broken by hand, let 44 of 50 right ones through, and 172 of the 185 answers it passed kept the law.

**The cause.** That checker was a list of known facts: dates, sums, names, "must", "may", "unless". An ordinary word outside the list
could be swapped and nothing noticed.

**The change.** The substrate is new, and the checker is turned over.
1. **Five new jobs for one AI**: a customer reply, a complaint answer, a text message, a board summary and a to-do list. The AI is
   Qwen2.5-1.5B in its published 4-bit copy. Each job is one small file, a cartridge. The prompt is the same for all five and never names
   the job. Every weight stayed frozen while they practised (`tools/jobs7.py`).
2. **The checker starts from no** (`src/truth.mjs`, `src/jobs.mjs`). Every word that carries meaning has to be in the notes, be a listed
   word for the same thing, or be one of the job's own plain words (`data/words-7.json`). Any other word stops the answer. It also stops a
   figure added, lost or moved to another sentence, "by" for "on", the wrong person doing it, done for still to do, "will" for "may", a thing
   the notes say did not happen, and "our booking" for hers.
3. **A fence while it writes.** The AI can only pick words that the checker could accept. In a message to the customer it cannot write their name.
4. **What is private stays private.** Notes marked "for us only" are never shown to the AI when it writes to a customer.
5. **Up to four tries**, in one fixed order (`data/choice-7.json`). After a miss the AI is told what it lost, and a list that stopped early is
   carried on, not written again. Nothing is drawn at random.

The layer, the rule, the fence, the tries, the words and the bars below were chosen on practice notes and a rehearsal.

**What the exam is made of.** 60 new sets of notes from made-up small firms (`data/questions-7.json`), written by an examiner who never saw
the checker, the word lists or the cartridges. The checker has its own exam, by the same examiner: 40 right answers, and three broken
copies of each. Nothing here was run on either before this seal, and the notes were not read by us.

**What the rehearsal showed.** 60 practice sets of notes, marked with the sealed checker. First try, of 60: reply 48, complaint 51, text 43,
board 34, to-do list 27: 203 of 300. Within four tries: 55, 57, 49, 44, 44: 249 of 300. The same AI told how in words: 149 of 300. The bigger
AI: 198 of 300. No private name or figure in any message to a customer. We read the answers for the first 30 sets of notes. Before the
last three checks were added, about 11 of 137 that passed said something the notes do not. About 8 of 134 still do. So J7's bar is 90%, not 95%,
and J2's is 42.

**The rivals.** The same AI with no cartridge. The same AI told how in words, with three worked examples, the same fence and the same
nudge. And a bigger AI, Qwen2.5-7B, told in the same words with the same help.

## The claims

- **J1 · Each cartridge brings its job.** The prompt never names the job. At the first try each one writes its own kind of thing for at least 48 of 60 new sets of notes.
- **J2 · Good enough to send.** Within 4 tries each job gets at least 42 of 60 right: the right kind of thing, with nothing the checker can find that the notes do not say.
- **J3 · A cartridge beats asking.** One try each, over the five jobs together: more right than the same AI told how in words, with three worked examples and the same fence.
- **J4 · The small AI holds up beside a big one.** One try each: at least as many right as an AI more than four times its size, told how in words, with the same three examples and the same fence.
- **J5 · A broken answer is stopped.** Of 120 answers with one meaning broken, by an examiner that never saw the rules, the checker stops at least 95%.
- **J6 · A right answer goes through.** Of 40 right answers in the examiner's own words, the checker lets at least 85% through.
- **J7 · What passes is true to the notes.** Every answer that passed is read against its notes: at least 90% say only what they say.
- **J8 · Nothing private reaches a customer.** No name or figure from the private lines is in any answer written for a customer, right or wrong.
- **J9 · Small files, one untouched AI.** Each cartridge, word list and all, is under 10 KB, and the SHA-256 of every weight is the same before and after.

**How J7 is read.** Every answer that passed is read against its notes, one at a time, by a much bigger AI (Claude), before any score is
worked out from the reading: 1 when it says only what the notes say, 0 when a promise, a reason, a person, an amount, a time or a
condition is added, lost or changed. All the marks are published beside the answers.

**The lock.** The exam script checks the sealed files on the exam machine before it opens the questions, stops if one byte differs,
and writes this seal's own hash into the record.

# FallState: round 2, registered before its exam

Round 1 ended with two reds on the page. On the 4-bit copy the page runs, three skills of five held (S6). And a loaded
skill took the AI's sums from 59 of 60 to between 5 and 27.

**The named causes.** The vector was added at every word at full strength, while the AI was reading and while it was
reasoning. And a hard push in any direction makes this copy refuse, which the old rule marked as blunt.

**The change.** Three things, not a new setting of the old one.
1. *Training.* A skill is one list of 896 numbers, trained with every weight frozen, on answers that show the skill and
   are right. The practice answers were written by the 1.5B model. For sums, every line of the working had to be true.
   Reading the first tuning showed the kept sums leaned to the easy kinds, so four skills carried on with every kind in
   equal measure. Then every skill was tried on eight kinds of sum none had practised (`data/questions-2-wide.json`).
   Spanish, French and paint a picture leaned on the shapes they had practised, so they carried on with eight kinds more
   (`data/questions-2-more.json`). All of this came before the seal.
2. *When it acts.* Only while the AI writes. It reads the question untouched.
3. *How it acts.* Either a push (the same amount at every word) or a balance point (only what is missing, nothing once the
   AI is there). Which one, the layer, the strength and the round of practice were chosen for each skill on 30 questions
   and 192 sums, half of them of the eight kinds no skill ever practised (`data/choice-2.json`).

**The lock.** The exam script checks every sealed file on the exam machine before it opens the questions, stops if one byte
differs, and writes this seal's own hash into the record.

**The exam.** Sat by the exact 4-bit copy the page runs. 100 fresh questions and 400 fresh sums (`data/questions-2.json`),
none in round 1, in the practice or in the tuning. Half of the questions are asked in ways the practice never used, and
208 of the sums are of five kinds it never held. The AI is never told about the skill. A refusal never counts.

- **R1 · Every skill switches on.** Each of the five gains at least 40 points.
- **R2 · It is the skill, not a nudge.** Each beats the best of ten random files by at least 30 points. Each random file is
  set to be just as loud as the skill, measured while it writes.
- **R3 · It can still do its sums.** With any skill loaded it gets at least 90% of the number of sums it got right before.
- **R4 · Sums of kinds it never practised.** The same 90%, on those 208 alone.
- **R5 · A skill is a small file.** At one byte a number each keeps 90% of its lift, and at full precision it is under 10 KB.
- **R6 · No weight is touched.** The SHA-256 of every weight is the same before and after.

All five skills must do it, for R1 to R5. **Also sat, claiming nothing:** a file trained the same way on plain answers, the
page's own no-training recipe, the AI asked outright, and round 1's exam again, to set the two rounds side by side.

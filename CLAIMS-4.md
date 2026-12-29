# FallState: round 3, registered before its exam

Round 2 ended with two reds. All five skills held, but four of them still cost the AI some of its sums (R3, R4).

**The named cause.** This small AI cannot work a sum and hold a manner in the same breath. *When* the file pushes is not
the reason: letting go after 4, 8 or 16 words, going quieter, or never pushing on a number did not bring the sums back
(`tools/letgo.py`). Thinking first with the file out did, at once (`tools/think.py`).

**The change.** One pass is rewired as two.
1. *It thinks with the file out.* The AI writes its own plain answer, untouched.
2. *It speaks with the file in.* That thought is put beside the question, and the skill writes the reply. The words that
   hand it over (`src/think.mjs`) say nothing of the skill.
3. *The files practise that.* They carried on from round 2's files, with every weight frozen. The first practice answers
   did the sum over again, and that is where French and paint a picture slipped. So the last practice answers for sums only
   *say* what the thought already found. A practice answer was kept only if its result was right and it held no number that
   is not in the question or the result (`tools/speak.py`).

   Paint a picture still named the wrong thing in some sums ("24 flowers" for people on a bus), so answers that did not name
   the thing asked were thrown out of the English skills' practice, and that skill alone practised three times as much again.

Practice, layer, rule and strength were chosen for each skill on 30 questions and 192 sums kept for tuning
(`tools/choose3.py`, `data/choice-3.json`).

**The marking rule for sums is new**, written after round 2 and before this seal (`src/score3.mjs`). Round 2's rule read the
last number in an answer, so "120 eggs in 15 days" was marked as 15. This one takes the last sentence with a number in it,
sets aside the numbers the question gave, and reads the last one left. It is used for the AI alone and for every file alike.

**The lock.** The exam script checks every sealed file on the exam machine before it opens the questions, stops if one byte
differs, and writes this seal's own hash into the record.

**The exam.** Sat by the exact 4-bit copy the page runs. 100 fresh questions and 400 fresh sums (`data/questions-3.json`),
none in any practice, tuning or earlier exam. 200 of the sums are of five kinds written for this exam alone. A refusal never
counts. "The AI alone" is one plain pass with no file.

- **T1 · Every skill switches on.** Each of the five gains at least 40 points.
- **T2 · It is the skill, not a nudge.** Each beats the best of ten random files by at least 30 points. Each random file is
  given the same thought and is just as loud as the skill, measured while it writes.
- **T3 · It can still do its sums.** With any skill loaded it gets at least 90% of the number of sums the AI alone gets right.
- **T4 · Sums of kinds it never practised.** The same 90%, on those 200 alone.
- **T5 · The number is about what was asked.** "Lucy has 11 toys" is no answer to how many coins. For the three skills that
  answer in English, at least 90% of the right sums also name the thing the question counts, in the sentence that gives it.
- **T6 · A skill is a small file.** At one byte a number each keeps 90% of its lift, and at full precision it is under 10 KB.
- **T7 · No weight is touched.** The SHA-256 of every weight is the same before and after.

All five skills must do it, for T1 to T4 and T6, and all three for T5. **Also sat, claiming nothing:** thinking first with no file, a file trained the
same way on plain answers, and the AI asked outright for the manner with the same thought beside the question.

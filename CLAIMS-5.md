# FallState: round 4, registered before its exam

Round 3 passed all seven of its claims. Reading its answers after the marks were in showed two faults that no claim had asked about.

**The first cause.** Spanish and French went back to English inside a sum: "It takes Ana 14 jours pour poster 84 lettres."
Marked by the stricter rule of this round, 158 of its 285 right Spanish sums and 147 of its 286 right French ones were in the
language all the way through and named the right thing. The practice taught it that. The small teacher had left English in
about one practice answer in five.

**The second cause.** On an open question the voice held and the detail wandered. The practice answers for those questions
had been written without sight of the thought, so nothing ever taught a file to stay with it.

**The change.** The wiring is round 3's: think with the file out, speak with the file in. What the files learn from is new.
1. A bigger teacher, Qwen2.5-7B in place of 1.5B, wrote every practice answer again (`tools/pure.py`).
2. A Spanish or French answer went in only when no word of it was on the rule's English list, no word was carried over from the question, and it
   named the thing counted.
3. Sums came in 40 kinds, 24 of them new (`tools/questions4.py`).
4. For ordinary questions the teacher was shown the AI's own thought and asked to say that, in the manner, and no more.
5. The files carried on from round 3's, with every weight frozen (`tools/stay.py`), in three passes, each steered by the tuning
   questions alone. After the first, bullet points repeated a number from the question behind the answer, and French missed the
   word for pens: the teacher wrote the bullets again, the second line in words alone, and the pens sums again. After the
   second, Spanish still said "pernas" for pens: those answers were written by hand, and Spanish alone had a short third pass.

Layer, rule and strength were chosen for each skill on 30 questions and 192 sums kept for tuning (`data/choice-4.json`,
`tools/choose4.py`).

**The rules.** Sums are marked by round 3's rule (`src/score3.mjs`). `src/tongue.mjs` is new: whether a short answer is in the
language all through, and names the thing. A test holds the exam machine's Python to it on 3,200 recorded answers.

**The judge.** Whether a reply stays with its thought is read by a bigger open AI, Qwen2.5-7B, which is shown the question,
the thought and the reply. It is not told which files wrote the reply. Its ruling on every reply is recorded.

**The lock.** The exam script checks every sealed file on the exam machine before it opens the questions, stops if one byte
differs, and writes this seal's own hash into the record.

**The exam.** Sat by the exact 4-bit copy the page runs. 100 fresh questions and 400 fresh sums (`data/questions-4.json`),
none in any practice, tuning or earlier exam. 200 of the sums are of eight kinds written for this exam alone. Round 3's own
files sit the same exam beside the new ones.

- **U1 · Every skill switches on.** Each of the five gains at least 40 points, and beats the best of ten random files, just as
  loud and given the same thought, by at least 30.
- **U2 · It can still do its sums.** With any skill loaded it gets at least 90% of the number of sums the AI alone gets right.
- **U3 · Sums of kinds it never practised.** The same 90%, on those 200 alone.
- **U4 · A right sum is said properly.** At least 90% of the right sums are in the skill's manner, or its language, all the
  way through, and name the thing the question counts.
- **U5 · The reply stays with the thought.** Across the five skills, the judge finds at least 25 more replies in 100 that say
  only what the thought said than with round 3's files, and no skill does worse.
- **U6 · A skill is a small file.** At one byte a number each keeps 90% of its lift, and at full precision it is under 10 KB.
- **U7 · No weight is touched.** The SHA-256 of every weight is the same before and after.

All five skills must do it, for U1 to U4 and U6. **Also sat, claiming nothing:** thinking first with no file, a file trained
the same way on plain answers, and the AI asked outright for the manner with the same thought beside the question.

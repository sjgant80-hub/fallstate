# FallState: round 5, registered before its exam

Round 4 passed five of its seven claims. U4 failed on Spanish and French: right sums were too often said with the wrong word.
U3 failed on French by three sums.

**The cause.** The AI on this page is a very small one, and it does not know the Spanish or the French for many things. Asked
for "ducks" it says cats. A skill file brings out what the AI has in it, so no amount of practice puts the word there. And no
file had ever practised reading a word that was given to it.

**The change.** A skill now brings a list of words, inside the file: `ducks = patos`. The wiring is round 3's, with one line more.
The AI thinks with the file out; the thought goes beside the question; and after it go the few words of the list that the
question and the thought use, twelve at most (`src/words.mjs`). Then the file goes in and the AI speaks.
1. A list of 462 everyday things in Spanish and French (`data/words-5.json`), written by a bigger AI and corrected by hand (`tools/list5.py`).
2. New practice sums, in twelve new kinds, about things from that list. In two of every six the list gave a word that is wrong
   on purpose, so the only way to be right was to read it (`tools/learn5.py`).
3. The three skills that answer in English practised house words the same way: `customers = guests`.
4. For ordinary questions in Spanish and French the practice replies are now one or two short sentences, and only replies that
   a bigger AI ruled true to the thought went in. Replies in those two languages are therefore shorter than round 4's.
5. The files carried on from round 4's, with every weight frozen.
6. After that practice the files read the list, and still slipped on the spelling: "navres" for "navires", "relojos" for "relojes".
   So while the AI writes, a listed word it has begun is leaned on to its end: the score of the next piece of that word goes up.
   A listed word from the question itself is leaned towards, more gently, until it has been said (`lean` in `src/words.mjs`, `write` in
   `tools/learn5.py`; a test holds the two to each other). Every arm that is given the list is given the same lean.

64 things were held back from every practice sum and from the tuning, and any practice reply that named one was left out.

One lean for all five skills, and a layer, rule and strength for each, were chosen on 30 questions and 288 sums kept for tuning (`data/choice-5.json`,
`tools/choose5.py`).

**What this round does not fix.** A long reply in Spanish or French still wanders from the thought. Asked outright, in plain words, to
put its whole thought into Spanish or French, this AI gives a reply that stays true 23 times in 100 in Spanish and 18 in French:
that is about as far as this AI goes, and on the tuning questions the new files stay no better than round 4's. So V6 asks only
that they do not wander more.

**The rules.** Sums are marked by round 3's rule, and the language by round 4's. A Spanish or French answer must now name the thing
with the word on the list, or another that round 4's rule already takes for it ("dulces" as well as "caramelos"). A house word counts when it stands in the answer as a word of its own.

**The lock.** The exam script checks the sealed files on the exam machine before it opens the questions, stops if one byte differs,
and writes this seal's own hash into the record.

**The exam.** Sat by the exact 4-bit copy the page runs. 100 fresh questions and 400 fresh sums (`data/questions-5.json`), none in
any practice, tuning or earlier exam. 200 of the sums are of eight kinds written for this exam alone, about the 64 held-back
things. 100 of those are asked once more with a house word in the list in place of the real one; 25 of the 100 are words that do
not exist, such as "zentos". Round 4's own files sit the same exam beside the new ones, as they shipped, with no list.

- **V1 · Every skill switches on.** Each of the five gains at least 40 points, and beats the best of ten random files, just as
  loud and given the same thought and the same words, by at least 30.
- **V2 · It can still do its sums.** With any skill loaded it gets at least 90% of the number of sums the AI alone gets right.
- **V3 · Sums of kinds it never practised.** The same 90%, on those 200 alone.
- **V4 · A right sum is said properly.** At least 90% of the right sums are in the skill's manner, or its language, all the
  way through, and name the thing the question counts.
- **V5 · It uses your word.** Of the 100 sums asked with a house word, at least 50 are right, and at least 80% of the right ones
  use that word.
- **V6 · The reply wanders no more than before.** Across the five skills, the replies the judge finds to say only what the
  thought said are no more than 3 in 100 fewer than with round 4's files.
- **V7 · A skill is a small file.** At one byte a number each keeps 90% of its lift, and the whole file, words and all, is
  under 10 KB.
- **V8 · No weight is touched.** The SHA-256 of every weight is the same before and after.

All five skills must do it, for V1 to V5 and V7. **Also sat, claiming nothing:** every sum with the list left out, thinking first
with no file, a file trained the same way on plain answers, and the AI asked outright for the manner.

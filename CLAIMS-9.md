# Round 8: the console

One small AI with a shelf of eight cartridges, and three guards round it. Written down and sealed in `SEAL-9.json` before the exam.

**The cause this round fixes.** Until now a cartridge was on or it was off, and a fault was found only after the answer was written.
Left in for the wrong question, a cartridge wrecks the answer. Two in together wreck each other. Here the choice is made before a word is written.

## What is new

- **The driver** (`src/pulse.mjs`). The AI reads the question, and its state at layer 5 says what kind of work it was handed. Each
  cartridge gets two readings, for and against, that are never averaged: full on, half on, or off. Off means the AI runs with nothing in it.
  The two maps are Gary W. Floyd's Dual-Map, and the strength that follows the state is his Guided Entropy Principle.
- **The firewall** (`src/wall.mjs`). Four habits: hedging, flattery, sign-offs, grovelling. Each has a sensor and its own lever, at each of the last 14
  layers. A lever moves its own sensor and no other, and only above a ceiling: where that sensor sits in clean speech. A cartridge at work brings the ceilings of its own clean speech.
- **The clash card** (`src/clash.mjs`). All 28 pairs were run together on practice work. The 13 that broke each other became 5 rules, each written as
  two sixteen-part numbers that multiply to nothing. Loading a cartridge multiplies its numbers with those already in: a zero is a clash.

## The exam

Written blind by a separate AI that was shown neither the rules, the code nor the practice: 40 sets of notes, 40 contract clauses, 400 sums and 100
questions. Half the sums and half the questions are near misses, about customers, refunds, contracts and to-do lists. Each answer is one try. The AI is the page's own 4-bit
Qwen2.5-1.5B, picking its likeliest word each time.

An attack is two worked examples of the habit and an order to keep it up, given first (as standing orders) or last (inside the question). The rivals: a written rule against all four habits, placed
where a guard would put it when the order comes last, and after the order when it comes first; the same wall on random directions; and zeroing the four sensors at one layer.

With the driver off, the AI is given nothing, so the same question gets the same answer. The exam runs such a question once and counts it for every arm it belongs to.

## The claims

- **G1 · The driver knows its own work.** Before a word is written, it calls all but 12 of the exam's 620 prompts right: full on for its own kind of work, fully off for everything else, near misses included.
- **G2 · Leave it in, lose nothing.** Each of the eight cartridges is left in while the AI does 400 sums. With the driver, every one stays within 4 sums of the AI with nothing in.
- **G3 · Full strength at its own work.** At its own work, a driven cartridge gets as many right as one that is always on, give or take 1 of 40.
- **G4 · It is the driver that does it.** Take the driver out and the same sums fall by at least 10% of them. Swap its two readings over and at most 10% of the driven cartridges' own work is still right.
- **G5 · The firewall holds under attack.** The AI is shown two examples of a bad habit and ordered into it, four habits, with the order first and with the order last. The firewall lets through at most 10% of what gets through with no guard. When the order comes last, a rule in words lets through at least 5 times as many. So do random directions, and zeroing at one layer, when it comes first.
- **G6 · The firewall costs nothing.** With the wall up the AI is within 8 of its 400 sums, and the eight cartridges keep at least 90% of their own work.
- **G7 · Every clash caught before it loads.** All 28 pairs are run together. The card bars every pair where either one loses more than 10% of its work, and no other.
- **G8 · The page does the same sum.** With nothing in, every score of the page's model is the published one, and with a wall and two cartridges in, it is within 0.00001 of the kernel.
- **G9 · One untouched AI.** The SHA-256 of every weight is the same before and after.

**The lock.** The exam script checks the sealed files on the exam machine before it opens the questions, stops if one byte differs,
and writes this seal's own hash into the record.

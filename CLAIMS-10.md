# Round 9: eight lanes

Eight cartridges, eight answers, one small AI, one go. Written down and sealed in `SEAL-10.json` before the exam.

**The cause this round fixes.** Until now the AI held one set of cartridges for one answer, so eight jobs meant writing eight answers one after
another. A second skill in the same answer broke the first in 13 of 28 pairs. Here each answer has a lane of its own, and each lane its own cartridge.

## What is new

- **Lanes in the graph** (`tools/lanes.py`). The four inputs that carry cartridges get one more side: which lane. The weights are the published file, read in place.
- **One read, many writers** (`src/lanes.mjs`, `page/brain.js`). What the questions share is read once and copied across the lanes on the graphics card.
- **A fixed place for every word.** A graphics chip rounds, so the order it adds in can turn a near tie. Practice runs showed a lane's words changing with its
  neighbours, and the raw scores showed why: the reading was cut in a different spot. Now every question sits at place 0, is read in blocks of 32 words, and starts
  its answer at place 256, and at least four rows run once a shelf has that many. On practice notes, changing the neighbours moved none of the 151,936 scores.
- **A lane is never idle.** When an answer is finished its lane goes to the next one waiting, and the others keep writing. When a first try is turned back, the
  next three go together in the empty lanes, then the rest, and the earliest good one is used.

## The exam

Twelve fresh sets, written by a separate AI that was shown neither the code, the checker nor the practice. Each is one customer's notes and one contract
clause, for eight jobs: customer reply, complaint answer, text message, board summary, to-do list, client letter, partner note, plain English. It is sat on the
page itself, in Google Chrome, on a laptop's built-in graphics. The rival is the same page doing the same jobs one after another, and which goes first swaps from set to set.
A job counts as right when the AI's own wording passes that job's checker within its tries: up to 4 for an office job and 8 for a law job, the same for both. One after another, the rival makes its next try only when the last was turned back.

## The claims

- **H1 · Eight at once.** All eight lanes are writing at once in every one of the 12 sets, and the eight jobs are done at least 2 times sooner than one after another.
- **H2 · Nothing lost.** Of 96 jobs, the AI's own wording passes the checker as often as it does one after another, give or take 3.
- **H3 · No lane touches another.** Change the neighbours and a lane writes the same words, letter for letter, 48 times in 48.
- **H4 · Every lane has its own cartridge.** Move every cartridge four lanes along, so an office job gets a law cartridge or another office job's, and the jobs done right fall to half or less of what they were.
- **H5 · The same AI.** With one lane and nothing in it, every score is the published AI's, to the last digit.

**The lock.** The exam script checks the sealed files before it opens the questions, stops if one byte differs, and writes this seal's own hash into the record.

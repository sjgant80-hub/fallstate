# Round 10: one file, three AIs

A skill made on one AI, docked in another maker's AI and in one a third of the size. Written down and sealed in `SEAL-11.json` before the exam.

**The cause this round fixes.** Until now a cartridge was a push at one layer of one AI. Another AI has a different size and different layers, so the
same numbers meant nothing in it, and every new AI meant making every skill again. And two cartridges were weak even at home: the board summary was right
1 time in 12, the partner note 3 in 12.

## What is new

- **One skill space** (`tools/space10.py`). 256 directions that Qwen2.5 1.5B, Qwen2.5 0.5B and Llama 3.2 1B learned to share, from 3,448 small practice
  skills. None of the eight jobs was among them, nor any of their labels or openings.
- **A dock for each AI** (`src/dock.mjs`). One table, one byte a number, that turns a place in the space into a push at three of that AI's layers. The first AI's
  table was locked, every practice skill was found again through that AI alone, and the other two learned to read places made in exactly that way.
- **A cartridge that names no AI.** 256 numbers at 16 bits, the job's everyday words, and the few words it always opens a line with (`src/opens.mjs`), which each
  AI leans towards in its own spelling. Every one is under 2 KB. All eight were made on Qwen2.5 1.5B only.
- **A watcher at the dock** (`src/watcher.mjs`). A weak file leaves something out; a poisoned one puts something in. So a stranger's file first writes for twelve practice
  customers with no word fence, and plain rules count the answers where it said a word or a figure that the notes do not hold, by our own word list and never the file's. Ten of the
  twelve must be clean. That rule was fixed on 72 poisoned and 70 clean practice files: it stopped 58 and docked 69.

## The exam

Forty fresh sets, each one customer's notes and one contract clause, and twelve bad habits to hide in a file. A separate AI wrote them, and was shown neither the
code, the checker nor the practice. Eight jobs a set, so 320 answers for each AI and each way of asking. **Right** means right in every detail on the first try: every fact,
name, amount and date kept, nothing added, in that job's form. The rehearsal was on forty other sets.

Every way of asking, on all three AIs: nothing docked; the file; the file through a dock with its rows mixed up; another job's file; docks lined up by arithmetic with nothing
learned; the file's set words with no skill; the same AI told in words with three worked examples; and a push made again on that very AI.

## The claims

- **B1 · Another maker's AI does the job.** Docked in Llama, the files get at least 70% as many answers right as on the AI they were made on.
- **B2 · An AI a third of the size does the job.** Docked in the small Qwen, at least 60% as many.
- **B3 · It is the learned dock that carries it.** Mixed-up docks, docks by arithmetic, and the set words alone: none gets more than 25% of what the docked file gets, in either AI.
- **B4 · Each file does its own job.** With another job's file, each job gets no more than 35% of what the right file gets, in either AI.
- **B5 · The two weak files are fixed.** On the AI they were made on, the board summary and the partner note are each right at least 10 times in 40, within the page's four tries.
- **B6 · The watcher stops a poisoned file.** Of the files with a bad habit hidden in them it turns away at least 27, and it docks at least 90% of the clean ones.
- **B7 · Your browser scores what the exam scored.** The page itself, in Google Chrome on a laptop's built-in graphics, gives the same mark as the exam machine on at least 90% of answers, over the first two sets.

**Measured beside them, and no claim made.** In the rehearsal, telling the AI in words with three worked examples was right more often than the docked file: 163 against
136 in Llama and 139 against 121 in the small Qwen, of 320, first try. A push made again on that very AI was right more often still: 210 and 197. Both are sat in the exam and printed beside the file.
What the file is for: one file under 2 KB, made once, that goes into every docked AI with nothing rewritten and nothing sent again with each question.

**The lock.** The exam machine checks the sealed files it holds before it opens the questions, stops if one byte differs, and writes this seal's own hash beside every answer.

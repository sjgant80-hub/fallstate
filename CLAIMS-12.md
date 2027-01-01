# Round 11: show it six, own the skill

Six finished examples of a short writing job go in. One small file comes out, with no training, and three AIs do that job with it. Written down and sealed in
`SEAL-12.json` before the exam.

**The cause this round fixes.** Until now every skill was practised: hundreds of steps on a graphics card, by us. Nobody could make their own.

## What is new

- **The maker** (`tools/maker11.py`, `src/make.mjs`). A small network that learned, on thousands of practice skills, to look at what an AI is thinking as it reads
  a few examples and say where on the shared map that skill lies. Each example is read once. The answer is 256 numbers.
- **The frame** (`src/frame.mjs`). In practice the maker carried what a job means and dropped its exact words: 9 of 120 fresh answers were in the right form. Exact
  words are not a direction in thought, so they travel as words. The frame is what all the examples share, and what each gap between has held: how
  long, capitals or not, which marks, what shape of code or date. At every step the AI takes its own best word that fits. Choosing words by a rule as an AI writes is
  known work; learning the rule from six examples, and steering what fills the gaps with a skill read from the same six, is what is tried here.
- **The studio** (`studio.html`). Anyone does all of this in a browser tab, keeps the skills on a shelf, signs them, and works with the network off.

## The exam

Sixteen office jobs, six examples of each to learn from and ten fresh sets of notes to write up, so 160 answers for each AI and each way of asking. A separate AI wrote
them all, along with a pattern for each job that says what its right form is. Nobody building this has read them: the file is locked by its hash. None was in any training.
**Right form** means the answer matches that job's own pattern, first try. **Right in every fact** means that, and every figure, name and date in it checks against the notes.

Every way of asking, on all three AIs: the AI on its own; told the form in a sentence; told it inside the frame; the frame with no skill; the frame with another job's skill; the frame
with a skill practised for 220 steps on Qwen 1.5B; all six examples in front of every question; and the file.

## The claims

- **M1 · Six examples in, a working skill out.** In Qwen 1.5B, at least 125 of 160 answers in the right form.
- **M2 · One file, three AIs.** The same file: at least 120 of 160 in Llama 1B, and at least 120 in Qwen 0.5B.
- **M3 · The skill does the thinking.** Inside the same frame, over the three AIs, the right skill gives at least 15 in every 160 more answers right in every fact than no
  skill does, and more than another job's skill does.
- **M4 · It beats telling the AI.** Over the three AIs, more answers right in every fact than the same AIs told the form in a sentence, with the frame or without it.
- **M5 · It stands in for the examples.** Over the three AIs, at least 90 in every 100 of the right forms that all six examples in front of every question give, with not
  one word added to the question.
- **M6 · The facts stay yours.** In Qwen 1.5B, at least 100 of 160 right in form with every figure, name and date from the notes.
- **M7 · It works in your browser.** For every job in the exam, the page's own reading picks out the same skill as the exam machine's, and six examples take 15 seconds or
  less to read, in Google Chrome on a laptop's built-in graphics.

**Measured beside them, and no claim made.** In practice, all six examples in front of every question kept more facts than the file did: 278 answers of 360 right in every fact, over the three AIs, against 249. They are read
again with every question, by whatever AI you use. The file is read once.

**The lock.** The exam machine checks the sealed files it holds before it opens the questions, stops if one byte differs, and writes this seal's own hash beside every answer.

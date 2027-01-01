# Round 11, second sitting: the same claims, sixteen new jobs

The studio sat its first blind exam on 1 January 2027 and is on the record in `CLAIMS-12.md`, `SEAL-12.json` and `data/results-11.json`: three claims passed, four missed.
This is the second sitting. The claims and every bar are word for word and number for number the same. The jobs are new, and nobody building this has read them.
Written down and sealed in `SEAL-13.json` before the exam.

**The cause this sitting fixes.** The first exam's misses were read one by one once its answers were open. They came from the frame, not the skill: it dropped brackets, let a full gap
run on for ever, could not find a date in capitals in the notes, let in letters of another alphabet, and broke an answer up at small words that stood anywhere.

## What changed

- **The frame, second edition** (`src/frame2.mjs`, and `tools/frame12.py` for the exam machine). Brackets are set words. A small word is one only when it stands beside another, every time. A gap that only ever
  took its words from the notes goes on doing so. A full gap finishes the word it is on and stops. When nothing of the AI's own fits, it takes the word of the notes it likes best.
- **Nothing else.** The maker, the shared map, the docks and the marking are the same bytes that `SEAL-12.json` froze.

## The exam

Sixteen office jobs, six examples of each to learn from and ten fresh sets of notes to write up, so 160 answers for each AI and each way of asking. A separate AI wrote
them all, along with a pattern for each job that says what its right form is. Nobody building this has read them: the file was locked by its hash, `5733fb96012d5a39`, as it was handed over. It was told which jobs earlier papers used, so none comes round again. None was in any training.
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

**Practice, before this was sealed.** On 28 jobs already open, twelve from practice and the sixteen of the first exam, the file put 262, 260 and 253 of 280 answers in the right form in Qwen 1.5B, Llama 1B and Qwen 0.5B.
All six examples in front of every question put 233, 227 and 227. Right in every fact: 559 of 840 with the file, 605 with the examples. The examples are read again with every question; the file is read once.

**The lock.** The exam machine checks the sealed files it holds before it opens the questions, stops if one byte differs, and writes this seal's own hash beside every answer.

# FallState: the claims, registered before the sealed run

This file is committed, with the seal (`SEAL.json`), before the held-out run is made. The verdicts are worked out by
`src/claims.mjs` from the recorded run, and the bars in that file are the bars below. A claim that fails stays on the
page, failed, in red. No bar is moved after the run.

## What is measured

Five skills: straight talk, Spanish, bullet points, paint a picture, French. Each is one vector: the
mean of the model's internal state while it shows the skill, minus the mean while it does not. The vector is added back
at one layer while the model writes, with a plain system prompt that never mentions the skill.

Questions are split three ways with nothing shared: 48 make the vector, 30 choose the layer and the strength, 100 judge
it. The 100 are asked once, after the seal. An answer scores only when all three are true: it shows the skill by the
rule in `src/score.mjs`; it is not repeating itself; and it is about its own question. For the last, the untouched
model reads the answer after its own question and after four others, and must find it likeliest after its own (blind
luck is one in five). Two models: Qwen2.5-0.5B-Instruct and Qwen2.5-1.5B-Instruct, each with vectors of its own.

Three more were tried first and taken off before the seal. "Step by step" scored nothing at any setting. "Ask me back"
scored well and was then read: the model had only learned to put question marks after its sentences. "Pirate" scored
nothing, and the small model could rarely do it even when asked outright. All three are on the page.

## The claims

**S1 · The skill switches on.** On the 0.5B model, each skill's vector lifts its score on the 100 held-out questions by
at least 40 points over the same model without it. All five must do it.

**S2 · It is the skill, not a nudge.** Ten random vectors for each skill, at the same layer and the same length. On the
0.5B model, each skill's vector beats the best of its ten by at least 30 points. All five must do it.

**S3 · It works in a second brain.** S1 again, on the 1.5B model, with vectors captured from that model. All five.

**S4 · No weight is touched.** The SHA-256 of every weight is the same before and after the run, on both models.

**S5 · A skill is a small file.** Every skill, at full precision, is under 10 kilobytes on both models, and squeezed to
one byte a number it keeps at least 90% of its lift on the 0.5B model, for every skill.

## Reported, not claimed

Each skill's effect on 60 sums with known answers; the same skill asked for in the system prompt instead; vectors made
from the same recordings with the signs shuffled; vectors squeezed to one bit a number and to eight numbers.

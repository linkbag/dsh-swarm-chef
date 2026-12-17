[简体中文](improve.zh-CN.md) · [Skill school](README.md) · [Workflows](workflows.md) · [Builder methods](methods.md) · [Swarm Chef](../../README.md)

# Improve the next run

[correct](improve.md#correct) · [retro](improve.md#retro) · [ce-compound](improve.md#ce-compound) · [skill-creator](improve.md#skill-creator) · [no-prose](improve.md#no-prose) · [unslop](improve.md#unslop)

## correct

[Lauren Tan · pstack ↗](https://github.com/cursor/plugins/blob/21fd23b108e61ccfbc99f48a07a3168dbec8e052/pstack/skills/correct/SKILL.md)<br>
Groups mistakes that recur, then seeks a structural fix, type constraint, lint rule or test. Replays the original failure to prove the prevention works.

**Practice example**<br>
Several agents forget to include the account ID in an export lookup. A shared lookup API can make that omission much harder.

**How to run it**

1. Collect repeated failures and identify the smallest common mistake. Preserve one failing example before changing the code.
2. Try to remove the invalid path structurally. If needed, add a type constraint, actionable lint rule or regression test. Reserve prose for residual judgment.
3. Replay the original mistake against the new guard and a valid case against the same boundary. Record what now prevents recurrence.

**Ask for**<br>
A failure-to-guard mapping with evidence that the mistake is rejected and normal use still works.

**Watch for**<br>
One anecdote rarely justifies a new global rule. Verify a pattern and choose the narrowest durable fix.

**DSH** · Support · investigation, build / Manual selection<br>
Continue with [ce-compound](improve.md#ce-compound) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in correct. Try this scenario. Several agents forget to include the account ID in an export lookup. A shared lookup API can make that omission much harder. Show the steps and this expected result. A failure-to-guard mapping with evidence that the mistake is rejected and normal use still works. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## retro

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/retro/SKILL.md)<br>
Inspects where a session lost time or needed correction and proposes improvements to navigation, checks, instructions and tooling.

**Practice example**<br>
A session spends most of its time repeatedly searching for the test entry point. A single navigation hint might save the next session that detour.

**How to run it**

1. Read the session history and separate implementation work from review work. Identify repeated corrections, failed commands and unnecessary searches.
2. Trace each lost effort to missing navigation, ambiguous guidance, weak tests or missing tooling. Check whether a solution already exists.
3. Propose one small improvement with a measurable repeat task. Keep optional documentation changes separate from the original patch.

**Ask for**<br>
A short list of observed costs, proposed fixes and how to test whether the next run improves.

**Watch for**<br>
Do not turn every user preference into permanent project policy. Prioritize recurring friction.

**DSH** · Use after the run in a separate follow-up. / Manual selection<br>
Continue with [correct](improve.md#correct) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in retro. Try this scenario. A session spends most of its time repeatedly searching for the test entry point. A single navigation hint might save the next session that detour. Show the steps and this expected result. A short list of observed costs, proposed fixes and how to test whether the next run improves. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## ce-compound

[Compound Engineering ↗](https://github.com/EveryInc/compound-engineering-plugin/blob/febc3805e2daaaf00bc994b21528555fbeef3c38/skills/ce-compound/SKILL.md)<br>
Turns a verified solution into a durable check or a searchable note on symptoms, root cause, failed approaches, repair and prevention.

**[Adapted from upstream](https://github.com/EveryInc/compound-engineering-plugin/blob/febc3805e2daaaf00bc994b21528555fbeef3c38/docs/guides/ce-compound.md)**<br>
Generating a brief caused one database lookup per row. Preserve the verified fix so the next developer can find it by the symptom “slow brief generation”.

**How to run it**

1. Wait for the solution to be verified. Record the symptom, cause, discarded theories and the evidence that distinguished them.
2. Pick the cheapest durable form. Prefer a test for an invariant, a short note for a non-obvious operational decision or a focused check for a recurring mistake.
3. Include a reproduction and prevention advice. Search using the original symptom to verify discoverability and check for duplicate notes.

**Ask for**<br>
One reusable guard or a searchable solution with evidence and ownership.

**Watch for**<br>
Avoid documenting speculative fixes or copying a whole conversation into the repository.

**DSH** · Use after the run in a separate follow-up. / Manual selection<br>
Continue with [retro](improve.md#retro) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in ce-compound. Try this scenario. Generating a brief caused one database lookup per row. Preserve the verified fix so the next developer can find it by the symptom “slow brief generation”. Show the steps and this expected result. One reusable guard or a searchable solution with evidence and ownership. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## skill-creator

[Anthropic ↗](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/skill-creator/SKILL.md)<br>
Drafts a skill and builds test prompts, baseline comparisons and evaluation criteria. It can also refine when the skill activates.

**[Adapted from upstream](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/skill-creator/SKILL.md#L132-L136)**<br>
A team wants commit summaries formatted consistently. Use one authentication change as an example, then test unrelated changes and a request that should never trigger the skill.

**How to run it**

1. Describe the task, trigger boundary, representative inputs, output expectations and common exceptions. Use anonymized samples.
2. Draft the smallest useful procedure and prepare realistic evaluation prompts. Run matched cases with and without the skill when authorized.
3. Compare outputs on the same criteria, check false activations, inspect failures and revise. Reserve unseen prompts for the final trial.

**Ask for**<br>
A reusable skill, comparison cases and a clear account of which behaviors improved or regressed.

**Watch for**<br>
This entry is Anthropic’s authoring workflow. Codex has its own skill creator and metadata conventions. Check the target host before packaging.

**DSH** · Primary · build / Support · planning, verification / Manual selection<br>
Continue with [verification-before-completion](verify.md#verification-before-completion) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in skill-creator. Try this scenario. A team wants commit summaries formatted consistently. Use one authentication change as an example, then test unrelated changes and a request that should never trigger the skill. Show the steps and this expected result. A reusable skill, comparison cases and a clear account of which behaviors improved or regressed. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## no-prose

[Lauren Tan · pstack ↗](https://github.com/cursor/plugins/blob/21fd23b108e61ccfbc99f48a07a3168dbec8e052/pstack/skills/no-prose/SKILL.md)<br>
Audits agent instructions, moves enforceable rules into checks and compares behavior with and without the remaining text.

**Practice example**<br>
A project says “never import UI internals” in several instruction files. A dependency check can reject the forbidden import directly.

**How to run it**

1. Inventory the instructions and classify each as enforceable, obsolete, duplicated or dependent on judgment. Protect permission and safety boundaries.
2. Move suitable invariants into code, types, lint or tests. Confirm the offending case fails and a permitted case passes.
3. For optional prose, define the metric first. Compare equivalent tasks with and without that passage and have results judged without revealing which version ran.

**Ask for**<br>
A rule-to-check table plus measured reasons to keep or trim optional guidance.

**Watch for**<br>
Never remove safety or permission constraints as an experiment. A short prompt can still be worse if it drops essential context.

**DSH** · Primary · review / Support · investigation / Manual selection<br>
Continue with [correct](improve.md#correct) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in no-prose. Try this scenario. A project says “never import UI internals” in several instruction files. A dependency check can reject the forbidden import directly. Show the steps and this expected result. A rule-to-check table plus measured reasons to keep or trim optional guidance. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## unslop

[Lauren Tan · pstack ↗](https://github.com/cursor/plugins/blob/21fd23b108e61ccfbc99f48a07a3168dbec8e052/pstack/skills/unslop/SKILL.md)<br>
Edits repetitive or formulaic prose while preserving intended meaning and tone.

**Practice example**<br>
Replace “Our enhanced archive delivers a seamless experience” with “Restore returns the task to its original list” after confirming that behavior.

**How to run it**

1. Identify the reader, purpose, verified claims, uncertainty and tone. Flag inflated promises, repeated phrasing and vague descriptions.
2. Rewrite with concrete actions and outcomes. Preserve product names, code, example commands, scope and any caveats.
3. Compare the new wording to the original facts. Read the result aloud and check every claim against the evidence.

**Ask for**<br>
A concise revision that preserves meaning, qualifications and the intended voice.

**Watch for**<br>
Editing a release note cannot upgrade a simulated test into a real one or silently remove a limitation.

**DSH** · Primary · build / Support · build, review<br>
Continue with [pr](review.md#pr) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in unslop. Try this scenario. Replace “Our enhanced archive delivers a seamless experience” with “Restore returns the task to its original list” after confirming that behavior. Show the steps and this expected result. A concise revision that preserves meaning, qualifications and the intended voice. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

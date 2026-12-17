[简体中文](implement.zh-CN.md) · [Skill school](README.md) · [Workflows](workflows.md) · [Builder methods](methods.md) · [Swarm Chef](../../README.md)

# Implement and debug

[tdd](implement.md#tdd) · [implement](implement.md#implement) · [diagnosing-bugs](implement.md#diagnosing-bugs) · [systematic-debugging](implement.md#systematic-debugging)

## tdd

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/tdd/SKILL.md)<br>
Agrees on a public behavior to test, runs one failing example, implements just enough to pass, then refactors before the next example.

**[Adapted from upstream](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/tdd/tests.md)**<br>
The upstream checkout test adds an item to a cart, submits payment through the public checkout function and checks that the order is confirmed.

**How to run it**

1. Choose one externally visible behavior and an interface where a real caller can observe it. Write the smallest test with an independently known result.
2. Run it and verify the intended failure. Add only the code necessary for that case and rerun the same test.
3. With the check green, simplify the code and run related tests. Repeat for the next behavior, such as rejected payment.

**Ask for**<br>
A red-to-green record for each behavior and a suite that survives an internal refactor.

**Watch for**<br>
A test that recomputes the answer using the implementation’s own formula can pass with the same bug.

**DSH** · Primary · build / Support · planning, build<br>
Continue with [verification-before-completion](verify.md#verification-before-completion) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in tdd. Try this scenario. The upstream checkout test adds an item to a cart, submits payment through the public checkout function and checks that the order is confirmed. Show the steps and this expected result. A red-to-green record for each behavior and a suite that survives an internal refactor. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## implement

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/implement/SKILL.md)<br>
Reads a ticket or specification, uses test-first work where appropriate, runs checks, commits and requests code review.

**Practice example**<br>
A ticket asks for CSV export including quoted commas. Implement exactly that behavior, leaving new export formats out of scope.

**How to run it**

1. Resolve the ticket, parent specification and agreed interface. Restate the acceptance examples and check the existing baseline.
2. Use a test-first cycle at that boundary and run the relevant file and type checks as you go.
3. Run the broader suite, inspect the diff and request an appropriate review. Treat any commit or tracker update as a separately authorized action.

**Ask for**<br>
A ticket-to-test mapping, implementation diff and actual test output including skipped environments.

**Watch for**<br>
The upstream method includes commits and a further review. In DSH the parent coordinates that lifecycle and can assign TDD to a builder.

**DSH** · Parent chat only. Keep coordination with the lead.<br>
Continue with [code-review](review.md#code-review) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in implement. Try this scenario. A ticket asks for CSV export including quoted commas. Implement exactly that behavior, leaving new export formats out of scope. Show the steps and this expected result. A ticket-to-test mapping, implementation diff and actual test output including skipped environments. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## diagnosing-bugs

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/diagnosing-bugs/SKILL.md)<br>
Builds a failing loop, minimizes it, tests hypotheses with instrumentation, fixes the cause and adds regression coverage.

**Practice example**<br>
A timeout followed by late success creates two export jobs. Replay a sanitized event trace without waiting for a real timeout.

**How to run it**

1. Capture the smallest input and exact order that produce the failure. Measure how often it occurs before optimizing the reproduction.
2. Rank explanations. Add temporary observations at boundary crossings and change one variable to eliminate a hypothesis.
3. Locate the first wrong state, fix the cause and replay the same trace. Retain a regression test and remove temporary logging.

**Ask for**<br>
A reproducible failing sequence, evidence for the cause and the corrected output from that sequence.

**Watch for**<br>
A retry that happened to pass once is weak evidence. Record sample counts for intermittent failures.

**DSH** · Primary · investigation, planning / Support · build, verification<br>
Continue with [tdd](implement.md#tdd) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in diagnosing-bugs. Try this scenario. A timeout followed by late success creates two export jobs. Replay a sanitized event trace without waiting for a real timeout. Show the steps and this expected result. A reproducible failing sequence, evidence for the cause and the corrected output from that sequence. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## systematic-debugging

[Superpowers ↗](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/systematic-debugging/SKILL.md)<br>
Traces a failure to its source, compares working and failing paths, tests one explanation and verifies the repair.

**[Adapted from upstream](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/systematic-debugging/SKILL.md#L85-L107)**<br>
A signing identity exists in the CI workflow but may disappear before the signing tool runs. Check presence at each boundary without printing credentials.

**How to run it**

1. Reproduce the failure and gather observations at each layer, from the workflow to the build process to the failing operation.
2. Compare a working case and the failing case. Trace the first difference backward to the source and state a falsifiable explanation.
3. Test that explanation with one change. If it fails, return to the observations. Verify the fix on both paths.

**Ask for**<br>
A boundary-by-boundary trace that identifies exactly where valid input became invalid.

**Watch for**<br>
Avoid changing several layers together. Multiple failed repairs are a signal to revisit the design assumption.

**DSH** · Primary · investigation, planning / Support · build, verification<br>
Continue with [tdd](implement.md#tdd) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in systematic-debugging. Try this scenario. A signing identity exists in the CI workflow but may disappear before the signing tool runs. Check presence at each boundary without printing credentials. Show the steps and this expected result. A boundary-by-boundary trace that identifies exactly where valid input became invalid. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

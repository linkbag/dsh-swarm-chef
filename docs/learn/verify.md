[简体中文](verify.zh-CN.md) · [Skill school](README.md) · [Workflows](workflows.md) · [Builder methods](methods.md) · [Swarm Chef](../../README.md)

# Verify the product

[create-verification-skill](verify.md#create-verification-skill) · [maintain-verification-skill](verify.md#maintain-verification-skill) · [verification-before-completion](verify.md#verification-before-completion) · [playwright-cli](verify.md#playwright-cli) · [qa-only](verify.md#qa-only)

## create-verification-skill

[Lauren Tan · pstack ↗](https://github.com/cursor/plugins/blob/21fd23b108e61ccfbc99f48a07a3168dbec8e052/pstack/skills/create-verification-skill/SKILL.md)<br>
Generates a repo-specific procedure and a map of user journeys. It covers launch, fixtures, actions, visible outcomes, side effects, evidence and cleanup. The generated procedure is itself tested.

**Practice example**<br>
Turn “verify restore” into a repeatable procedure that opens a seeded archive, restores a row, reloads and checks the active list.

**How to run it**

1. Inspect how the app really launches. Identify test data, a clean profile, stable controls and a safe cleanup path.
2. Map each important feature to a sequence of user actions, visible outcomes, persistent effects and failure cases. Write a project-local procedure if requested.
3. Run the instructions from a clean start. Correct missing steps, capture evidence and confirm another operator can reproduce the result.

**Ask for**<br>
A tested launch recipe plus a feature map with explicit assertions and cleanup steps.

**Watch for**<br>
Writing the procedure and running it are separate deliverables. A template full of example selectors provides no evidence.

**DSH** · Primary · build / Manual selection<br>
Continue with [playwright-cli](verify.md#playwright-cli) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in create-verification-skill. Try this scenario. Turn “verify restore” into a repeatable procedure that opens a seeded archive, restores a row, reloads and checks the active list. Show the steps and this expected result. A tested launch recipe plus a feature map with explicit assertions and cleanup steps. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## maintain-verification-skill

[Lauren Tan · pstack ↗](https://github.com/cursor/plugins/blob/21fd23b108e61ccfbc99f48a07a3168dbec8e052/pstack/skills/maintain-verification-skill/SKILL.md)<br>
Compares the feature map with current code and a live run, then proposes corrections supported by evidence.

**Practice example**<br>
An updated UI replaced the Archive button with a menu. Determine whether the verification guide is stale or the feature regressed.

**How to run it**

1. Locate the intended verification procedure and its feature index. Compare referenced files, commands and controls with the current source.
2. Exercise every listed feature in the running product. Separate documentation drift from an actual product failure and record blocked cases.
3. Correct the smallest confirmed discrepancy in the guide or harness, then rerun it. Report clean, changed or blocked coverage.

**Ask for**<br>
A map of features inspected in source and exercised live, with corrections and remaining gaps.

**Watch for**<br>
Never weaken an assertion merely to make a broken product pass. An unavailable environment is a coverage gap.

**DSH** · Primary · build / Manual selection<br>
Continue with [create-verification-skill](verify.md#create-verification-skill) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in maintain-verification-skill. Try this scenario. An updated UI replaced the Archive button with a menu. Determine whether the verification guide is stale or the feature regressed. Show the steps and this expected result. A map of features inspected in source and exercised live, with corrections and remaining gaps. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## verification-before-completion

[Superpowers ↗](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/verification-before-completion/SKILL.md)<br>
Requires a fresh command, its completed result and a check that the evidence supports the proposed success claim.

**Practice example**<br>
A worker says the build is green because lint passed. Check the build itself before making that claim.

**How to run it**

1. Write the exact claim you want to make and choose a current command or user action that could disprove it.
2. Run it to completion on the candidate. Inspect the exit status, counts, skipped cases and relevant output.
3. Report only what that run supports. Repeat affected checks after changes and state which claims remain open.

**Ask for**<br>
A claim paired with its command, version, result and explicit limitations.

**Watch for**<br>
Old logs, partial output and a worker’s assurance are reasons to investigate. They cannot substitute for the intended check.

**DSH** · Support · build, verification, visual check, review<br>
Continue with [code-review](review.md#code-review) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in verification-before-completion. Try this scenario. A worker says the build is green because lint passed. Check the build itself before making that claim. Show the steps and this expected result. A claim paired with its command, version, result and explicit limitations. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## playwright-cli

[Microsoft ↗](https://github.com/microsoft/playwright-cli/blob/d959ce0253a77c2d3762a7d723991c27b42911b4/skills/playwright-cli/SKILL.md)<br>
Gives an agent browser controls to inspect state, interact with the page, reproduce paths and capture evidence.

**[Adapted from upstream](https://github.com/microsoft/playwright-cli/blob/d959ce0253a77c2d3762a7d723991c27b42911b4/README.md)**<br>
In Microsoft’s TodoMVC walkthrough, create a grocery task and a plant-watering task, mark both complete and capture the resulting screen.

**How to run it**

1. Use an authorized test page and clean browser profile. Open the page and inspect a snapshot to identify the actual input and controls.
2. Enter the items, check each item using current references and inspect the new state after the page changes.
3. Assert the visible completion state and count. Capture a screenshot or trace if useful, then close the test session.

**Ask for**<br>
A repeatable browser path with observed results, including any console errors or skipped viewports.

**Watch for**<br>
Element references may change after navigation. Refresh the snapshot and keep test data separate from real accounts.

**DSH** · Primary · verification, visual check / Support · investigation, build, verification, visual check, review<br>
Continue with [qa-only](verify.md#qa-only) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in playwright-cli. Try this scenario. In Microsoft’s TodoMVC walkthrough, create a grocery task and a plant-watering task, mark both complete and capture the resulting screen. Show the steps and this expected result. A repeatable browser path with observed results, including any console errors or skipped viewports. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## qa-only

[gstack ↗](https://github.com/garrytan/gstack/blob/d1f628eba4d3cbc6273e24bc1a48464267e89b0d/qa-only/SKILL.md)<br>
Exercises the product and records reproducible issues while leaving product code and tests untouched. The sibling qa workflow can make repairs.

**Practice example**<br>
A tester finds that double-clicking Save creates two rows. The requested outcome is a reproducible report for the owner.

**How to run it**

1. Agree on the build, browser, test identity and permitted actions. Use disposable records and define the expected behavior first.
2. Exercise normal use and relevant boundaries. Reproduce each defect from a fresh state, noting the smallest sequence that triggers it.
3. Record expected and observed outcomes, severity, evidence and uncovered areas. Leave product code and tests unchanged.

**Ask for**<br>
A prioritized issue report with setup, reproduction steps and a screenshot or trace for each confirmed fault.

**Watch for**<br>
Report-only testing can still change server data. Avoid production purchases, messages and irreversible actions.

**DSH** · Primary · verification / Support · visual check, review / Manual selection<br>
Continue with [diagnosing-bugs](implement.md#diagnosing-bugs) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in qa-only. Try this scenario. A tester finds that double-clicking Save creates two rows. The requested outcome is a reproducible report for the owner. Show the steps and this expected result. A prioritized issue report with setup, reproduction steps and a screenshot or trace for each confirmed fault. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

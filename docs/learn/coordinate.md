[简体中文](coordinate.zh-CN.md) · [Skill school](README.md) · [Workflows](workflows.md) · [Builder methods](methods.md) · [Swarm Chef](../../README.md)

# Assign and coordinate

[poteto-mode](coordinate.md#poteto-mode) · [subagent-driven-development](coordinate.md#subagent-driven-development) · [implement-spec](coordinate.md#implement-spec) · [dispatching-parallel-agents](coordinate.md#dispatching-parallel-agents) · [using-git-worktrees](coordinate.md#using-git-worktrees) · [swarm](coordinate.md#swarm) · [arena](coordinate.md#arena) · [handoff](coordinate.md#handoff) · [writing-plans](coordinate.md#writing-plans)

## poteto-mode

[Lauren Tan · pstack ↗](https://github.com/cursor/plugins/blob/21fd23b108e61ccfbc99f48a07a3168dbec8e052/pstack/skills/poteto-mode/SKILL.md)<br>
Selects a playbook for a feature, investigation, bug, performance problem or delivery task and coordinates the supporting skills.

**[Adapted from upstream](https://github.com/cursor/plugins/blob/21fd23b108e61ccfbc99f48a07a3168dbec8e052/pstack/skills/poteto-mode/playbooks/perf-issue.md)**<br>
On a performance request, the pstack playbook starts with a trace, then asks which work could be avoided before trying to make it faster.

**How to run it**

1. Classify the actual request. A regression needs a reproduction, a feature needs a design and a speed claim needs a baseline.
2. Open the matching playbook. Identify shared prerequisites, disjoint work and the final check. Specify what the lead retains.
3. Assign only supported work with permission. Integrate the outputs, verify the original outcome and surface unresolved decisions.

**Ask for**<br>
A route, scoped assignments and one integrated answer backed by the parent’s checks.

**Watch for**<br>
The original assumes Cursor tools and supporting playbooks. In Chef adapt the decisions and check available tools before promising delegation.

**DSH** · Parent chat only. Keep coordination with the lead.<br>
Continue with [swarm](coordinate.md#swarm) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in poteto-mode. Try this scenario. On a performance request, the pstack playbook starts with a trace, then asks which work could be avoided before trying to make it faster. Show the steps and this expected result. A route, scoped assignments and one integrated answer backed by the parent’s checks. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## subagent-driven-development

[Superpowers ↗](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/subagent-driven-development/SKILL.md)<br>
Starts a fresh implementer per task, reviews the task against requirements and code quality, then reviews the full branch. Its implementation steps are serial.

**Practice example**<br>
Three migrations touch the same router. Give each migration a fresh implementer and finish its review before starting the next.

**How to run it**

1. Read the plan once in the parent. Give one worker the current task, relevant context, exact constraints and proof required.
2. Review its diff against both the task and engineering quality. Resolve concrete issues and repeat the affected checks.
3. Carry the verified result forward to the next task. Finish with a whole-branch review that can catch interactions.

**Ask for**<br>
Task-level evidence and an integrated review of the full change.

**Watch for**<br>
Fresh context costs time. Running overlapping writers together defeats the serial isolation this pattern provides.

**DSH** · Parent chat only. Keep coordination with the lead.<br>
Continue with [code-review](review.md#code-review) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in subagent-driven-development. Try this scenario. Three migrations touch the same router. Give each migration a fresh implementer and finish its review before starting the next. Show the steps and this expected result. Task-level evidence and an integrated review of the full change. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## implement-spec

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/implement-spec/SKILL.md)<br>
Schedules unblocked tickets in fresh worktrees and merges them into an integration branch. Finishes with review and cleanup.

**Practice example**<br>
A shared contract unlocks an API and an importer. Both must be integrated before the system test ticket can start.

**How to run it**

1. Read the approved ticket graph and identify the integration base. Mark work that is unblocked and safe to isolate.
2. In an authorized run, give each independent writer a separate checkout from that base. Bring the latest integration changes into each result.
3. Integrate one reviewed change at a time and recalculate which tickets can start. Test the combined branch and review it before any external action.

**Ask for**<br>
A trace from each ticket to its integrated change, with one final review and the remaining blockers.

**Watch for**<br>
The original can merge branches and update a tracker. A planning request only authorizes drawing the graph.

**DSH** · Parent chat only. Keep coordination with the lead.<br>
Continue with [code-review](review.md#code-review) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in implement-spec. Try this scenario. A shared contract unlocks an API and an importer. Both must be integrated before the system test ticket can start. Show the steps and this expected result. A trace from each ticket to its integrated change, with one final review and the remaining blockers. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## dispatching-parallel-agents

[Superpowers ↗](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/dispatching-parallel-agents/SKILL.md)<br>
Assigns independent investigations to separate agents, each with a narrow question and just the context it needs.

**[Adapted from upstream](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/dispatching-parallel-agents/SKILL.md)**<br>
The upstream example separates failures involving agent cancellation, batch completion and approval timing into distinct investigations.

**How to run it**

1. Group failures by plausible cause. Check first for one shared fixture, clock or recent dependency update.
2. Give each independent investigation one failing test group, the same base revision and a request for observed evidence.
3. Reconcile causes and overlapping edits centrally. Run the combined suite and check the groups do not interfere.

**Ask for**<br>
A cause and reproduction per group, with one combined test result.

**Watch for**<br>
If all failures depend on the same stateful setup, investigate it once before splitting the work.

**DSH** · Parent chat only. Keep coordination with the lead.<br>
Continue with [diagnosing-bugs](implement.md#diagnosing-bugs) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in dispatching-parallel-agents. Try this scenario. The upstream example separates failures involving agent cancellation, batch completion and approval timing into distinct investigations. Show the steps and this expected result. A cause and reproduction per group, with one combined test result. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## using-git-worktrees

[Superpowers ↗](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/using-git-worktrees/SKILL.md)<br>
Checks for existing isolation, then creates a separate checkout when needed and verifies the starting state.

**Practice example**<br>
You need an isolated migration test while a colleague’s edits remain in the current checkout.

**How to run it**

1. Inspect branch, worktree list, local changes and the expected base. Check whether the current environment already provides isolation.
2. If a separate checkout is warranted and authorized, use the host’s worktree mechanism. Verify the path, branch, base and project setup.
3. Run the baseline before editing. Record existing failures and keep a pointer to the checkout for later integration.

**Ask for**<br>
A verified isolated location, starting revision and baseline result.

**Watch for**<br>
A second worktree can still share databases, ports and caches. Isolate those separately and never remove another person’s work.

**DSH** · Parent chat only. Keep coordination with the lead.<br>
Continue with [tdd](implement.md#tdd) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in using-git-worktrees. Try this scenario. You need an isolated migration test while a colleague’s edits remain in the current checkout. Show the steps and this expected result. A verified isolated location, starting revision and baseline result. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## swarm

[Lauren Tan · pstack ↗](https://github.com/cursor/plugins/blob/21fd23b108e61ccfbc99f48a07a3168dbec8e052/pstack/skills/swarm/SKILL.md) · [Related source](https://github.com/cursor/plugins/blob/21fd23b108e61ccfbc99f48a07a3168dbec8e052/pstack/skills/poteto-mode/playbooks/feature.md)<br>
Partitions one goal into independent coverage areas or competing attempts. Demands evidence from each worker and consolidates results, including gaps.

**Practice example**<br>
A launch review needs separate coverage of keyboard use, persistence and error recovery. Each worker returns evidence for one area.

**How to run it**

1. Define the finish condition and choose between partitioning coverage and comparing attempts. Set a budget and common revision.
2. Write a brief per worker with allowed actions, unique outputs, stopping point and proof. Keep shared mutations serialized.
3. Account for every worker, including blocked ones. Deduplicate findings, rerun disputed evidence and name gaps in the combined answer.

**Ask for**<br>
A coverage matrix showing which path ran, on which revision, with what result and which areas remain open.

**Watch for**<br>
More agents cannot fix a missing acceptance criterion. Avoid competing writes to one directory or dataset.

**DSH** · Parent chat only. Keep coordination with the lead.<br>
Continue with [code-review](review.md#code-review) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in swarm. Try this scenario. A launch review needs separate coverage of keyboard use, persistence and error recovery. Each worker returns evidence for one area. Show the steps and this expected result. A coverage matrix showing which path ran, on which revision, with what result and which areas remain open. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## arena

[Lauren Tan · pstack ↗](https://github.com/cursor/plugins/blob/21fd23b108e61ccfbc99f48a07a3168dbec8e052/pstack/skills/arena/SKILL.md)<br>
Gives several agents the same brief. A judge uses a separate rubric to compare candidates, chooses a base, incorporates useful ideas and verifies the result.

**Practice example**<br>
Compare two archive layouts using task completion, keyboard travel and narrow-screen readability as the judging criteria.

**How to run it**

1. Give candidates the same brief and inputs. Prepare a short, gradeable rubric separately and decide what failure disqualifies a design.
2. Keep attempts isolated. Have reviewers exercise each under matching conditions and report the strongest feature and a concrete defect.
3. Pick a coherent base using the rubric. Borrow only compatible improvements, then repeat the full scenario on the combined result.

**Ask for**<br>
A decision table, selected base, rationale for selected changes and a fresh final check.

**Watch for**<br>
This is a competition on one problem. Use a coverage split when the work consists of unrelated questions.

**DSH** · Parent chat only. Keep coordination with the lead.<br>
Continue with [verification-before-completion](verify.md#verification-before-completion) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in arena. Try this scenario. Compare two archive layouts using task completion, keyboard travel and narrow-screen readability as the judging criteria. Show the steps and this expected result. A decision table, selected base, rationale for selected changes and a fresh final check. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## handoff

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/productivity/handoff/SKILL.md)<br>
Writes a dated summary for a fresh agent, links existing artifacts, suggests next skills and warns the reader to recheck changing state.

**Practice example**<br>
Another chat must continue a migration after 8 of 12 packages moved. The next owner needs the remaining four and the last green check.

**How to run it**

1. Record the goal, checkout, base revision, user decisions, completed work and exact remaining package names.
2. Link artifacts and record checks with dates and outcomes. Remove credentials, personal details and noisy logs.
3. Give one next action and a reason to pause. Ask the next session to recheck the branch and evidence before resuming.

**Ask for**<br>
A dated handoff a fresh reader can act on without the original transcript.

**Watch for**<br>
Matt’s original writes a temporary note. Project Chef can also store structured local progress. Neither can guarantee files stayed unchanged.

**DSH** · Support · planning, review / Manual selection<br>
Continue with [writing-plans](coordinate.md#writing-plans) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in handoff. Try this scenario. Another chat must continue a migration after 8 of 12 packages moved. The next owner needs the remaining four and the last green check. Show the steps and this expected result. A dated handoff a fresh reader can act on without the original transcript. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## writing-plans

[Superpowers ↗](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/writing-plans/SKILL.md)<br>
Turns a settled specification into small implementation tasks with exact files, interfaces and tests for a fresh implementer.

**Practice example**<br>
A settled restore spec needs an execution plan that a developer unfamiliar with the service can follow.

**How to run it**

1. Read the real source layout. Name the exact files, contracts and tests that each task must touch.
2. Order small tasks around behavior. For each give a check, its initial expected failure, the change and the expected passing result.
3. Trace every acceptance criterion to one task. Review the plan for missing prerequisites, unowned files and vague placeholders.

**Ask for**<br>
An executable sequence with concrete file paths, project-specific commands and expected results.

**Watch for**<br>
Check commands against the repository first. Copying a generic plan can send the builder to nonexistent tests.

**DSH** · Primary · planning / Manual selection<br>
Continue with [tdd](implement.md#tdd) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in writing-plans. Try this scenario. A settled restore spec needs an execution plan that a developer unfamiliar with the service can follow. Show the steps and this expected result. An executable sequence with concrete file paths, project-specific commands and expected results. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

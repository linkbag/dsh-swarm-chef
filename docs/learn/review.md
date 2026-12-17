[简体中文](review.zh-CN.md) · [Skill school](README.md) · [Workflows](workflows.md) · [Builder methods](methods.md) · [Swarm Chef](../../README.md)

# Review and release

[code-review](review.md#code-review) · [interrogate](review.md#interrogate) · [review](review.md#review) · [code-review-and-quality](review.md#code-review-and-quality) · [receiving-code-review](review.md#receiving-code-review) · [pr](review.md#pr)

## code-review

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/code-review/SKILL.md)<br>
Reviews a fixed diff on two independent axes. One checks behavior against the originating spec. Another checks repository standards and maintainability.

**Practice example**<br>
Restore follows every code convention and still loses due dates. A requirements review catches the loss even if the standards review passes.

**How to run it**

1. Fix the comparison point and candidate. Include new files. Identify the originating spec and written project standards independently.
2. Check promises and missing cases against the spec. Separately inspect conventions, duplication and maintainability. Use independent reviewers when authorized.
3. Keep the two reports separate. Cite a rule or requirement and code location per finding. Mark unsupported judgments and missing inputs.

**Ask for**<br>
Two result sets with counts, the most serious issue in each and a reproducible example where available.

**Watch for**<br>
The original coordinates separate reviewers. Missing requirements must stay an explicit gap rather than being inferred from the patch.

**DSH** · Parent chat only. Keep coordination with the lead.<br>
Continue with [receiving-code-review](review.md#receiving-code-review) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in code-review. Try this scenario. Restore follows every code convention and still loses due dates. A requirements review catches the loss even if the standards review passes. Show the steps and this expected result. Two result sets with counts, the most serious issue in each and a reproducible example where available. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## interrogate

[Lauren Tan · pstack ↗](https://github.com/cursor/plugins/blob/21fd23b108e61ccfbc99f48a07a3168dbec8e052/pstack/skills/interrogate/SKILL.md)<br>
Challenges the change in separate workspaces, reruns proposed counterexamples and keeps reproducible violations of the intended behavior.

**Practice example**<br>
The claim “a retry never duplicates a job” can be challenged by delivering the first success after the retry begins.

**How to run it**

1. Pin the candidate and write a falsifiable promise. Choose failure boundaries such as cancellation, retries and stale reads.
2. Prepare independent counterexamples using disposable state. Ask investigators for executable proof and the exact observed violation.
3. Replay findings on the candidate, discard unsupported suspicions, consolidate duplicates and report the remaining coverage limits.

**Ask for**<br>
A minimal failing case per confirmed finding, along with what was tried unsuccessfully.

**Watch for**<br>
The original is report-only. Separate the investigation from repairs so evidence remains reproducible.

**DSH** · Parent chat only. Keep coordination with the lead.<br>
Continue with [diagnosing-bugs](implement.md#diagnosing-bugs) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in interrogate. Try this scenario. The claim “a retry never duplicates a job” can be challenged by delivering the first success after the retry begins. Show the steps and this expected result. A minimal failing case per confirmed finding, along with what was tried unsuccessfully. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## review

[gstack ↗](https://github.com/garrytan/gstack/blob/d1f628eba4d3cbc6273e24bc1a48464267e89b0d/review/SKILL.md)<br>
gstack inspects a diff for failures that could survive the test suite. The workflow has its own tooling and can involve extra reviewers.

**Practice example**<br>
The happy-path payment test passes. Review what happens if a client retries after the server commits and before the response arrives.

**How to run it**

1. Choose the correct base and inspect the full change including migrations, tests and changed callers. Check which gstack tools are available.
2. Trace consequential edge cases through the diff. For each suspected defect identify the trigger, affected user and faulty transition.
3. Verify feasible cases and separate confirmed blockers from questions. Suggest the smallest regression test for each risk.

**Ask for**<br>
A pre-merge report with specific locations, consequences, confidence and missing checks.

**Watch for**<br>
A review does not authorize a merge. Report missing specialist tools instead of implying extra reviewers ran.

**DSH** · Primary · review / Manual selection<br>
Continue with [receiving-code-review](review.md#receiving-code-review) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in review. Try this scenario. The happy-path payment test passes. Review what happens if a client retries after the server commits and before the response arrives. Show the steps and this expected result. A pre-merge report with specific locations, consequences, confidence and missing checks. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## code-review-and-quality

[Addy Osmani ↗](https://github.com/addyosmani/agent-skills/blob/57d90c8b288b6d87787e6451f24af6e095ef4488/skills/code-review-and-quality/SKILL.md)<br>
Reviews correctness, simplicity and other engineering concerns, and separates blocking issues from optional refinements.

**[Adapted from upstream](https://github.com/addyosmani/agent-skills/blob/57d90c8b288b6d87787e6451f24af6e095ef4488/skills/code-review-and-quality/SKILL.md#L51-L63)**<br>
A loose type and a silent fallback let an unexpected value through. Ask which boundary should reject it and what the caller should see.

**How to run it**

1. Read the requirement, the diff and surrounding code. Identify data boundaries and affected users.
2. Examine correctness, simplicity, architecture, security and performance separately. Prioritize defects with a concrete consequence.
3. For each finding give a location, a trigger, a suggested fix and the check that would prove it. Label optional improvements separately.

**Ask for**<br>
A ranked report that makes blocking issues distinguishable from maintainability suggestions.

**Watch for**<br>
A style preference without a documented rule or user impact should carry less weight than a demonstrated failure.

**DSH** · Primary · review / Support · review<br>
Continue with [receiving-code-review](review.md#receiving-code-review) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in code-review-and-quality. Try this scenario. A loose type and a silent fallback let an unexpected value through. Ask which boundary should reject it and what the caller should see. Show the steps and this expected result. A ranked report that makes blocking issues distinguishable from maintainability suggestions. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## receiving-code-review

[Superpowers ↗](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/receiving-code-review/SKILL.md)<br>
Restates feedback, checks the technical claim against the actual code and resolves each valid point with verification.

**[Adapted from upstream](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/receiving-code-review/SKILL.md#L188-L198)**<br>
A reviewer asks for richer reporting on an endpoint. Search for callers first. It might have no users, making the proposed work unnecessary.

**How to run it**

1. Read the entire review and restate each concern in your own words. Resolve ambiguity before editing related code.
2. Check each claim against actual callers, tests, supported platforms and the original requirement. Reproduce a problem where possible.
3. Apply justified fixes in small units and rerun checks. Explain any disagreement with evidence, and draft replies for review.

**Ask for**<br>
A comment-by-comment disposition with the change, verification or reason for declining.

**Watch for**<br>
Blindly accepting a suggestion can break an undocumented consumer. Check external compatibility before removing unused-looking code.

**DSH** · Support · investigation, build<br>
Continue with [verification-before-completion](verify.md#verification-before-completion) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in receiving-code-review. Try this scenario. A reviewer asks for richer reporting on an endpoint. Search for callers first. It might have no users, making the proposed work unnecessary. Show the steps and this expected result. A comment-by-comment disposition with the change, verification or reason for declining. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## pr

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/pr/SKILL.md)<br>
Structures a pull request description around a small visual explanation, before/after evidence and what a rollback would involve.

**[Adapted from upstream](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/pr/SKILL.md#L63-L72)**<br>
A session page now owns event data and passes it to a toolbar. A small component tree can explain that ownership faster than a file list.

**How to run it**

1. Identify the actual base, meaningful behavior change and audience for the pull request.
2. Choose a visual that clarifies the change. Use a component tree for ownership, a sequence for events or a comparison for UI.
3. Attach the actual checks and missing coverage. State likely impact, safe rollback steps and what the reviewer should inspect first.

**Ask for**<br>
A draft pull request with summary, evidence and merge risks understandable without reopening the original chat.

**Watch for**<br>
Keep secrets and private fixture data out of screenshots. Publishing the draft requires permission.

**DSH** · Parent chat only. Keep coordination with the lead.<br>
Continue with [handoff](coordinate.md#handoff) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in pr. Try this scenario. A session page now owns event data and passes it to a toolbar. A small component tree can explain that ownership faster than a file list. Show the steps and this expected result. A draft pull request with summary, evidence and merge risks understandable without reopening the original chat. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

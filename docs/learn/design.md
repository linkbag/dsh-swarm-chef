[简体中文](design.zh-CN.md) · [Skill school](README.md) · [Workflows](workflows.md) · [Builder methods](methods.md) · [Swarm Chef](../../README.md)

# Design the change

[prototype](design.md#prototype) · [impeccable](design.md#impeccable) · [frontend-design](design.md#frontend-design) · [web-design-guidelines](design.md#web-design-guidelines) · [vercel-react-best-practices](design.md#vercel-react-best-practices) · [architect](design.md#architect) · [codebase-design](design.md#codebase-design) · [improve-codebase-architecture](design.md#improve-codebase-architecture)

## prototype

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/prototype/SKILL.md)<br>
Builds disposable code to settle a specific uncertainty, such as a state transition or the usability of alternative layouts.

**Practice example**<br>
Should undo restore focus to the previous row or the restored task? A clickable two-row mock can settle this without a database.

**How to run it**

1. Phrase one uncertainty as a choice. For state logic build a tiny simulator. For interaction build a visual comparison.
2. Use the same small fixture for both alternatives. Exercise the branch that would make you reject one of them.
3. Record the observed difference and the decision. Discard experimental shortcuts before production work.

**Ask for**<br>
A small demonstration and a decision that changes the real design.

**Watch for**<br>
A mock that looks finished still leaves durability, accessibility and error recovery to verify.

**DSH** · Primary · build / Support · planning, build<br>
Continue with [architect](design.md#architect) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in prototype. Try this scenario. Should undo restore focus to the previous row or the restored task? A clickable two-row mock can settle this without a database. Show the steps and this expected result. A small demonstration and a decision that changes the real design. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## impeccable

[Impeccable ↗](https://github.com/pbakaus/impeccable/blob/c4e8ace6101d33025a047676096752e8d470cc74/.dsh/skills/impeccable/SKILL.md)<br>
Captures product context and visual conventions. Use shape to plan the interaction, critique to evaluate usability, audit to find implementation problems and polish to finish.

**[Adapted from upstream](https://github.com/pbakaus/impeccable/blob/c4e8ace6101d33025a047676096752e8d470cc74/README.md)**<br>
The upstream Neo Mirai conference-site example illustrates establishing a visual direction before polishing individual details.

**How to run it**

1. Gather audience, brand constraints, existing components and the task users must complete. Establish design context before editing.
2. Choose the tool for the question. Use critique to find hierarchy problems, audit for implementation issues and polish for finishing details.
3. Make the highest-impact adjustment first. Compare the same interaction at wide and narrow sizes with real content.

**Ask for**<br>
Before and after views with an explanation of which user task became easier.

**Watch for**<br>
A visual critique cannot verify the submission flow. Follow with a real interaction test.

**DSH** · Primary · visual check, build / Support · planning, build, visual check, review<br>
Continue with [web-design-guidelines](design.md#web-design-guidelines) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in impeccable. Try this scenario. The upstream Neo Mirai conference-site example illustrates establishing a visual direction before polishing individual details. Show the steps and this expected result. Before and after views with an explanation of which user task became easier. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## frontend-design

[Anthropic ↗](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/frontend-design/SKILL.md)<br>
Directs a distinctive visual concept through typography, layout, color and motion while building or reworking UI.

**Practice example**<br>
Design a campus map where a visitor can start walking in one tap. Let the route and next turn dominate the first view.

**How to run it**

1. Identify the subject, audience and primary action. Pick a specific visual concept grounded in those details.
2. Choose typography, composition and color hierarchy together. Build the actual navigation state with realistic labels.
3. Try long place names, low contrast conditions and a narrow screen. Retain the direction only if the primary action stays obvious.

**Ask for**<br>
A working screen with a recognizable concept and a clear first action.

**Watch for**<br>
Unusual decoration can obscure the route. In an established product, respect existing components and accessibility constraints.

**DSH** · Primary · build / Support · planning, build, visual check<br>
Continue with [impeccable](design.md#impeccable) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in frontend-design. Try this scenario. Design a campus map where a visitor can start walking in one tap. Let the route and next turn dominate the first view. Show the steps and this expected result. A working screen with a recognizable concept and a clear first action. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## web-design-guidelines

[Vercel ↗](https://github.com/vercel-labs/agent-skills/blob/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/web-design-guidelines/SKILL.md)<br>
Reviews specified UI files against Vercel’s web interface guidance, including interactions and accessibility.

**Practice example**<br>
A review drawer looks fine with a mouse but its approval control has no visible keyboard focus.

**How to run it**

1. Name the UI files and obtain the current Web Interface Guidelines referenced by the skill. Record an access failure if unavailable.
2. Inspect labels, focus, interaction states and layout against applicable rules. Cite the element and rule for each finding.
3. Return file and line locations with a minimal correction. Confirm affected keyboard paths in a browser after changes.

**Ask for**<br>
A short findings list tied to specific controls and a repeatable keyboard check.

**Watch for**<br>
Static inspection cannot prove tab order or visible focus at runtime. Avoid claiming full accessibility conformance.

**DSH** · Primary · visual check / Support · build, verification, visual check, review<br>
Continue with [playwright-cli](verify.md#playwright-cli) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in web-design-guidelines. Try this scenario. A review drawer looks fine with a mouse but its approval control has no visible keyboard focus. Show the steps and this expected result. A short findings list tied to specific controls and a repeatable keyboard check. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## vercel-react-best-practices

[Vercel ↗](https://github.com/vercel-labs/agent-skills/blob/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/react-best-practices/SKILL.md)<br>
Guides data fetching, bundle size, rendering and other performance choices in React and Next.js.

**[Adapted from upstream](https://github.com/vercel-labs/agent-skills/blob/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/react-best-practices/SKILL.md#L41-L44)**<br>
A page fetches two independent datasets one after the other. The upstream parallel-fetching rule suggests starting them together.

**How to run it**

1. Record the network waterfall, bundle size or render trace for a real React or Next.js interaction.
2. Identify the highest-impact applicable rule. Confirm inputs are independent before changing request concurrency.
3. Make one change and repeat the measurement under the same conditions. Check error states, data ordering and rendered content.

**Ask for**<br>
Comparable traces plus a correctness check that shows whether concurrent fetches helped.

**Watch for**<br>
A request that requires the first result must keep that dependency. A rule match alone is no speed measurement.

**DSH** · Support · planning, investigation, build, review<br>
Continue with [verification-before-completion](verify.md#verification-before-completion) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in vercel-react-best-practices. Try this scenario. A page fetches two independent datasets one after the other. The upstream parallel-fetching rule suggests starting them together. Show the steps and this expected result. Comparable traces plus a correctness check that shows whether concurrent fetches helped. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## architect

[Lauren Tan · pstack ↗](https://github.com/cursor/plugins/blob/21fd23b108e61ccfbc99f48a07a3168dbec8e052/pstack/skills/architect/SKILL.md)<br>
Traces affected systems, sketches two interface and ownership designs, then chooses the one with clearer state ownership and simpler callers.

**Practice example**<br>
Should the archive screen own restoration state, or should a single service own it for both the screen and keyboard shortcut?

**How to run it**

1. Trace every write and reader across the interface, persistence and retry paths. Identify the shared invariant.
2. Sketch two sets of types, module boundaries and signatures. Walk each through a duplicate request and a failed save.
3. Choose the design with one clear state owner and fewer obligations for callers. Revisit the sketch when implementation finds a missing case.

**Ask for**<br>
A contract such as restore(id) with defined repeat behavior, one owner and a short comparison of the alternatives.

**Watch for**<br>
A diagram without failure behavior leaves the hardest design decision to the builder.

**DSH** · Primary · planning / Support · investigation<br>
Continue with [codebase-design](design.md#codebase-design) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in architect. Try this scenario. Should the archive screen own restoration state, or should a single service own it for both the screen and keyboard shortcut? Show the steps and this expected result. A contract such as restore(id) with defined repeat behavior, one owner and a short comparison of the alternatives. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## codebase-design

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/codebase-design/SKILL.md)<br>
Defines how to hide significant behavior behind a small interface and test it through that boundary.

**[Adapted from upstream](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/codebase-design/SKILL.md)**<br>
Mentally delete a module. If several callers must rebuild its validation and retry logic, the interface was hiding real complexity.

**How to run it**

1. Choose a boundary where the caller currently knows too much. List the decisions it must repeat.
2. Apply the deletion test. Move repeated policy behind a small behavior-oriented interface with a clear name.
3. Exercise success and failure through that interface. Check that changing internals does not force callers or tests to change.

**Ask for**<br>
A smaller caller example and a public contract test that survives an internal rewrite.

**Watch for**<br>
A wrapper that forwards every argument and hides no decisions can increase the surface area.

**DSH** · Primary · planning / Support · planning, investigation, build, review<br>
Continue with [tdd](implement.md#tdd) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in codebase-design. Try this scenario. Mentally delete a module. If several callers must rebuild its validation and retry logic, the interface was hiding real complexity. Show the steps and this expected result. A smaller caller example and a public contract test that survives an internal rewrite. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## improve-codebase-architecture

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/improve-codebase-architecture/SKILL.md)<br>
Finds modules that expose too many details, produces a visual report of candidates and discusses the one you select.

**Practice example**<br>
Three screens each rebuild pricing rules. A report can compare extracting pricing policy with keeping a shared data loader.

**How to run it**

1. Trace common changes and inspect where rules leak into callers. Collect concrete file and dependency references.
2. Prepare a visual comparison of candidate boundaries. For each show the current pain, proposed interface, payoff and migration risk.
3. Ask the owner which candidate deserves deeper analysis. Explore its trade-offs before editing production code.

**Ask for**<br>
A prioritized architecture report and one chosen area for design work.

**Watch for**<br>
Treat a list of candidates as options. A request for analysis alone does not authorize a rewrite.

**DSH** · Primary · investigation, planning / Support · planning<br>
Continue with [architect](design.md#architect) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in improve-codebase-architecture. Try this scenario. Three screens each rebuild pricing rules. A report can compare extracting pricing policy with keeping a shared data loader. Show the steps and this expected result. A prioritized architecture report and one chosen area for design work. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

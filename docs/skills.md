# Swarm Chef · 45 engineering skills

[Detailed lessons and workflow diagrams](learn/README.md) · [中文技能课堂](learn/README.zh-CN.md)

This field guide lists upstream resources. The DSH registry determines which installed copies are available in each preset. Use coordinator playbooks independently in the parent chat. Read the relevant license before adding a skill.


## Decide the scope

- [grill-with-docs](https://github.com/mattpocock/skills/blob/main/skills/engineering/grill-with-docs/SKILL.md) · Matt Pocock — Turns open decisions into short rounds of questions with recommended answers. Resolves facts from the repo and records terminology and architecture decisions as you agree.
- [grill-me](https://github.com/mattpocock/skills/blob/main/skills/productivity/grill-me/SKILL.md) · Matt Pocock — Challenges an idea by asking the questions whose prerequisites are known, then recomputing the next round from the answers.
- [brainstorming](https://github.com/obra/superpowers/blob/main/skills/brainstorming/SKILL.md) · Superpowers — Explores intent, compares approaches and asks you to select or approve a design before implementation.
- [triage](https://github.com/mattpocock/skills/blob/main/skills/engineering/triage/SKILL.md) · Matt Pocock — Classifies a report, verifies it where possible, flags missing detail and routes it to a human or a prepared agent brief.
- [to-spec](https://github.com/mattpocock/skills/blob/main/skills/engineering/to-spec/SKILL.md) · Matt Pocock — Synthesizes a settled conversation into user stories, decisions, tests and exclusions. It assumes the interview is complete.
- [to-tickets](https://github.com/mattpocock/skills/blob/main/skills/engineering/to-tickets/SKILL.md) · Matt Pocock — Splits a spec into independently demonstrable changes, with explicit dependencies. For broad migrations it can add the new interface, migrate callers and then retire the old one.
- [setup-matt-pocock-skills](https://github.com/mattpocock/skills/blob/main/skills/engineering/setup-matt-pocock-skills/SKILL.md) · Matt Pocock — Configures tracker, labels, glossary and decision-record conventions for the engineering skills.

## Design the change

- [prototype](https://github.com/mattpocock/skills/blob/main/skills/engineering/prototype/SKILL.md) · Matt Pocock — Builds disposable code to settle a specific uncertainty, such as a state transition or the usability of alternative layouts.
- [impeccable](https://github.com/pbakaus/impeccable/blob/main/.dsh/skills/impeccable/SKILL.md) · Impeccable — Captures product context and visual conventions. Use shape to plan the interaction, critique to evaluate usability, audit to find implementation problems and polish to finish.
- [frontend-design](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md) · Anthropic — Directs a distinctive visual concept through typography, layout, color and motion while building or reworking UI.
- [web-design-guidelines](https://github.com/vercel-labs/agent-skills/blob/main/skills/web-design-guidelines/SKILL.md) · Vercel — Reviews specified UI files against Vercel’s web interface guidance, including interactions and accessibility.
- [vercel-react-best-practices](https://github.com/vercel-labs/agent-skills/blob/main/skills/react-best-practices/SKILL.md) · Vercel — Guides data fetching, bundle size, rendering and other performance choices in React and Next.js.
- [architect](https://github.com/cursor/plugins/blob/main/pstack/skills/architect/SKILL.md) · Lauren Tan · pstack — Traces affected systems, sketches two interface and ownership designs, then chooses the one with clearer state ownership and simpler callers.
- [codebase-design](https://github.com/mattpocock/skills/blob/main/skills/engineering/codebase-design/SKILL.md) · Matt Pocock — Defines how to hide significant behavior behind a small interface and test it through that boundary.
- [improve-codebase-architecture](https://github.com/mattpocock/skills/blob/main/skills/engineering/improve-codebase-architecture/SKILL.md) · Matt Pocock — Finds modules that expose too many details, produces a visual report of candidates and discusses the one you select.

## Assign and coordinate

- [poteto-mode](https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/SKILL.md) · Lauren Tan · pstack — Selects a playbook for a feature, investigation, bug, performance problem or delivery task and coordinates the supporting skills.
- [subagent-driven-development](https://github.com/obra/superpowers/blob/main/skills/subagent-driven-development/SKILL.md) · Superpowers — Starts a fresh implementer per task, reviews the task against requirements and code quality, then reviews the full branch. Its implementation steps are serial.
- [implement-spec](https://github.com/mattpocock/skills/blob/main/skills/engineering/implement-spec/SKILL.md) · Matt Pocock — Schedules unblocked tickets in fresh worktrees and merges them into an integration branch. Finishes with review and cleanup.
- [dispatching-parallel-agents](https://github.com/obra/superpowers/blob/main/skills/dispatching-parallel-agents/SKILL.md) · Superpowers — Assigns independent investigations to separate agents, each with a narrow question and just the context it needs.
- [using-git-worktrees](https://github.com/obra/superpowers/blob/main/skills/using-git-worktrees/SKILL.md) · Superpowers — Checks for existing isolation, then creates a separate checkout when needed and verifies the starting state.
- [swarm](https://github.com/cursor/plugins/blob/main/pstack/skills/swarm/SKILL.md) · Lauren Tan · pstack — Partitions one goal into independent coverage areas or competing attempts. Demands evidence from each worker and consolidates results, including gaps.
- [arena](https://github.com/cursor/plugins/blob/main/pstack/skills/arena/SKILL.md) · Lauren Tan · pstack — Gives several agents the same brief. A judge uses a separate rubric to compare candidates, chooses a base, incorporates useful ideas and verifies the result.
- [handoff](https://github.com/mattpocock/skills/blob/main/skills/productivity/handoff/SKILL.md) · Matt Pocock — Writes a dated summary for a fresh agent, links existing artifacts, suggests next skills and warns the reader to recheck changing state.
- [writing-plans](https://github.com/obra/superpowers/blob/main/skills/writing-plans/SKILL.md) · Superpowers — Turns a settled specification into small implementation tasks with exact files, interfaces and tests for a fresh implementer.

## Implement and debug

- [tdd](https://github.com/mattpocock/skills/blob/main/skills/engineering/tdd/SKILL.md) · Matt Pocock — Agrees on a public behavior to test, runs one failing example, implements just enough to pass, then refactors before the next example.
- [implement](https://github.com/mattpocock/skills/blob/main/skills/engineering/implement/SKILL.md) · Matt Pocock — Reads a ticket or specification, uses test-first work where appropriate, runs checks, commits and requests code review.
- [diagnosing-bugs](https://github.com/mattpocock/skills/blob/main/skills/engineering/diagnosing-bugs/SKILL.md) · Matt Pocock — Builds a failing loop, minimizes it, tests hypotheses with instrumentation, fixes the cause and adds regression coverage.
- [systematic-debugging](https://github.com/obra/superpowers/blob/main/skills/systematic-debugging/SKILL.md) · Superpowers — Traces a failure to its source, compares working and failing paths, tests one explanation and verifies the repair.

## Verify the product

- [create-verification-skill](https://github.com/cursor/plugins/blob/main/pstack/skills/create-verification-skill/SKILL.md) · Lauren Tan · pstack — Generates a repo-specific procedure and a map of user journeys. It covers launch, fixtures, actions, visible outcomes, side effects, evidence and cleanup. The generated procedure is itself tested.
- [maintain-verification-skill](https://github.com/cursor/plugins/blob/main/pstack/skills/maintain-verification-skill/SKILL.md) · Lauren Tan · pstack — Compares the feature map with current code and a live run, then proposes corrections supported by evidence.
- [verification-before-completion](https://github.com/obra/superpowers/blob/main/skills/verification-before-completion/SKILL.md) · Superpowers — Requires a fresh command, its completed result and a check that the evidence supports the proposed success claim.
- [playwright-cli](https://github.com/microsoft/playwright-cli/blob/main/skills/playwright-cli/SKILL.md) · Microsoft — Gives an agent browser controls to inspect state, interact with the page, reproduce paths and capture evidence.
- [qa-only](https://github.com/garrytan/gstack/blob/main/qa-only/SKILL.md) · gstack — Exercises the product and records reproducible issues while leaving product code and tests untouched. The sibling qa workflow can make repairs.

## Review and release

- [code-review](https://github.com/mattpocock/skills/blob/main/skills/engineering/code-review/SKILL.md) · Matt Pocock — Reviews a fixed diff on two independent axes. One checks behavior against the originating spec. Another checks repository standards and maintainability.
- [interrogate](https://github.com/cursor/plugins/blob/main/pstack/skills/interrogate/SKILL.md) · Lauren Tan · pstack — Challenges the change in separate workspaces, reruns proposed counterexamples and keeps reproducible violations of the intended behavior.
- [review](https://github.com/garrytan/gstack/blob/main/review/SKILL.md) · gstack — gstack inspects a diff for failures that could survive the test suite. The workflow has its own tooling and can involve extra reviewers.
- [code-review-and-quality](https://github.com/addyosmani/agent-skills/blob/main/skills/code-review-and-quality/SKILL.md) · Addy Osmani — Reviews correctness, simplicity and other engineering concerns, and separates blocking issues from optional refinements.
- [receiving-code-review](https://github.com/obra/superpowers/blob/main/skills/receiving-code-review/SKILL.md) · Superpowers — Restates feedback, checks the technical claim against the actual code and resolves each valid point with verification.
- [pr](https://github.com/mattpocock/skills/blob/main/skills/engineering/pr/SKILL.md) · Matt Pocock — Structures a pull request description around a small visual explanation, before/after evidence and what a rollback would involve.

## Improve the next run

- [correct](https://github.com/cursor/plugins/blob/main/pstack/skills/correct/SKILL.md) · Lauren Tan · pstack — Groups mistakes that recur, then seeks a structural fix, type constraint, lint rule or test. Replays the original failure to prove the prevention works.
- [retro](https://github.com/mattpocock/skills/blob/main/skills/engineering/retro/SKILL.md) · Matt Pocock — Inspects where a session lost time or needed correction and proposes improvements to navigation, checks, instructions and tooling.
- [ce-compound](https://github.com/EveryInc/compound-engineering-plugin/blob/main/skills/ce-compound/SKILL.md) · Compound Engineering — Turns a verified solution into a durable check or a searchable note on symptoms, root cause, failed approaches, repair and prevention.
- [skill-creator](https://github.com/anthropics/skills/blob/main/skills/skill-creator/SKILL.md) · Anthropic — Drafts a skill and builds test prompts, baseline comparisons and evaluation criteria. It can also refine when the skill activates.
- [no-prose](https://github.com/cursor/plugins/blob/main/pstack/skills/no-prose/SKILL.md) · Lauren Tan · pstack — Audits agent instructions, moves enforceable rules into checks and compares behavior with and without the remaining text.
- [unslop](https://github.com/cursor/plugins/blob/main/pstack/skills/unslop/SKILL.md) · Lauren Tan · pstack — Edits repetitive or formulaic prose while preserving intended meaning and tone.

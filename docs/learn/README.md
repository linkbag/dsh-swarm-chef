[简体中文](README.zh-CN.md) · [Skill school](README.md) · [Workflows](workflows.md) · [Builder methods](methods.md) · [Swarm Chef](../../README.md)

# Skill school · 45 engineering skills

Start with a problem. Pick one primary method for the current deliverable and add support only when it covers a specific risk. A skill is a procedure. The same person or agent can take several roles.

## Try one feature in five steps

Imagine restoring an archived task. It must survive a reload, appear once and preserve its original date. Try this path before exploring the catalog.

```mermaid
flowchart LR
  S["Scope · owner decision"]
  P["Plan · interface"]
  B["Build · one slice"]
  V["Verify · real behavior"]
  R["Review · diff and evidence"]
  H["Handoff or decision"]
  S --> P --> B --> V --> R --> H
  V -.->|Failed check| B
```

| Phase | Primary idea | What changes for the team |
|---|---|---|
| Scope | [grill-me](scope.md#grill-me) | Agree on what to do with expired reminders before coding. |
| Plan | [architect](design.md#architect) | Choose one owner for repeated requests across UI and API. |
| Build | [tdd](implement.md#tdd) | Demonstrate a failing restore test, then make it pass. |
| Verify | [playwright-cli](verify.md#playwright-cli) | Exercise the real button, retry and reload. Count visible records. |
| Review | [code-review-and-quality](review.md#code-review-and-quality) | Inspect the combined change and identify any remaining blockers. |

[Compare all five routes and a custom flow](workflows.md) · [Understand 22 Project Chef method combinations](methods.md)

## How to use these lessons

In DSH Web open **Swarm Chef → Overview → Skill library** and choose a step. Check availability under the actual role preset. A worker has one primary slot and up to two supporting slots. Parent-only methods stay in the main conversation. Slot guidance describes fit, and manual selection means Chef does not suggest the skill automatically. Your local registry, permissions and the selected task still apply.

The five teaching stages are a simplified map. DSH can add an investigation, separate behavior and visual checks or use a smaller graph. The Project Chef method names are local recipes for Codex. Use the linked upstream IDs when looking for a skill in DSH.

Each lesson includes a short purpose, a scenario, three steps, evidence to request, a common mistake, a related lesson and a link to the original at the reviewed revision. Examples marked **Adapted from upstream** paraphrase a specific example or illustration from the linked source. **Practice example** means we supplied the scenario. Procedures here are teaching notes. Check the upstream license and host requirements before installing anything.

## Browse by goal

| Topic | Lessons | Try first |
|---|---|---|
| [Decide the scope](scope.md) | 7 | [grill-me](scope.md#grill-me) · [to-spec](scope.md#to-spec) |
| [Design the change](design.md) | 8 | [architect](design.md#architect) · [impeccable](design.md#impeccable) |
| [Assign and coordinate](coordinate.md) | 9 | [poteto-mode](coordinate.md#poteto-mode) · [swarm](coordinate.md#swarm) |
| [Implement and debug](implement.md) | 4 | [tdd](implement.md#tdd) · [diagnosing-bugs](implement.md#diagnosing-bugs) |
| [Verify the product](verify.md) | 5 | [create-verification-skill](verify.md#create-verification-skill) · [playwright-cli](verify.md#playwright-cli) |
| [Review and release](review.md) | 6 | [code-review](review.md#code-review) · [interrogate](review.md#interrogate) |
| [Improve the next run](improve.md) | 6 | [correct](improve.md#correct) · [retro](improve.md#retro) |

## Find a skill

**[Decide the scope](scope.md)**<br>
[grill-with-docs](scope.md#grill-with-docs) · [grill-me](scope.md#grill-me) · [brainstorming](scope.md#brainstorming) · [triage](scope.md#triage) · [to-spec](scope.md#to-spec) · [to-tickets](scope.md#to-tickets) · [setup-matt-pocock-skills](scope.md#setup-matt-pocock-skills)

**[Design the change](design.md)**<br>
[prototype](design.md#prototype) · [impeccable](design.md#impeccable) · [frontend-design](design.md#frontend-design) · [web-design-guidelines](design.md#web-design-guidelines) · [vercel-react-best-practices](design.md#vercel-react-best-practices) · [architect](design.md#architect) · [codebase-design](design.md#codebase-design) · [improve-codebase-architecture](design.md#improve-codebase-architecture)

**[Assign and coordinate](coordinate.md)**<br>
[poteto-mode](coordinate.md#poteto-mode) · [subagent-driven-development](coordinate.md#subagent-driven-development) · [implement-spec](coordinate.md#implement-spec) · [dispatching-parallel-agents](coordinate.md#dispatching-parallel-agents) · [using-git-worktrees](coordinate.md#using-git-worktrees) · [swarm](coordinate.md#swarm) · [arena](coordinate.md#arena) · [handoff](coordinate.md#handoff) · [writing-plans](coordinate.md#writing-plans)

**[Implement and debug](implement.md)**<br>
[tdd](implement.md#tdd) · [implement](implement.md#implement) · [diagnosing-bugs](implement.md#diagnosing-bugs) · [systematic-debugging](implement.md#systematic-debugging)

**[Verify the product](verify.md)**<br>
[create-verification-skill](verify.md#create-verification-skill) · [maintain-verification-skill](verify.md#maintain-verification-skill) · [verification-before-completion](verify.md#verification-before-completion) · [playwright-cli](verify.md#playwright-cli) · [qa-only](verify.md#qa-only)

**[Review and release](review.md)**<br>
[code-review](review.md#code-review) · [interrogate](review.md#interrogate) · [review](review.md#review) · [code-review-and-quality](review.md#code-review-and-quality) · [receiving-code-review](review.md#receiving-code-review) · [pr](review.md#pr)

**[Improve the next run](improve.md)**<br>
[correct](improve.md#correct) · [retro](improve.md#retro) · [ce-compound](improve.md#ce-compound) · [skill-creator](improve.md#skill-creator) · [no-prose](improve.md#no-prose) · [unslop](improve.md#unslop)

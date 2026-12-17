# Swarm Chef 0.3 · Adaptive workflows

The parent proposes the work. You can change the scope, see which tasks can start together and lock individual choices before committing. Chef translates the approved draft into one Swarm dependency graph. DSH owns the actual worker sessions, model routes, presets and permissions.

## Try an example

> Use Swarm Chef to plan a campus navigation game. I want the first landmark to be easy to find and progress to survive reload. Have independent agents check the route and camera. Show me the proposed dependencies and the reason for each skill.

Open **Swarm Chef → Overview** in that conversation. For the deterministic path, enter the goal directly in Overview. For a bespoke graph, explicitly ask the parent to design the branches in chat. Nothing dispatches until you choose **Start run**.

### One possible parent-designed graph

```text
Chat   Agree on the first trip and what counts as success
         │
         ├─ Architect     Define a playable route ──────┐
         └─ Investigator  Trace save requirements ─────┤
                                                        ▼
                                            Builder · Implement
                                                        │
         ┌──────────────────────────────────────────────┤
         ▼                                              ▼
  Functional verification                       Visual inspection
  Earn a stamp. Reload.                         Walk and ride through
  Find the same entry.                          the gate. Check visibility.
         │                                              │
         └──────────► Reviewer ◄────────────────────────┘
                          │
               Human approval or correction
```

The default new-app template starts with a single architect. The extra investigator above illustrates how the parent can extend it. Each edge means that the worker needs an accepted result from a predecessor. Independent tasks become eligible automatically. The scheduler respects runtime and role limits, so a parallel branch may wait for capacity. The shipped Chef limits allow two concurrent agents. A single worker is designated to edit a shared project. Other branches receive instructions to leave project files untouched. Those instructions alone do not isolate files in a mixed run.

## Controls

| Choice | What changes |
|---|---|
| Recommended | Scope check and independent verification. Visual inspection is suggested for interactive work. |
| Grill | [Step 00](run-controls.md) requires the owner to confirm scope and then the follow-up decisions. Each worker receives those answers. Only the owner can disable the interview. |
| Verification | Runs a second worker through the relevant real-world path. Bug, optimization and refactor templates also run an independent investigation beside the planner. |
| Visual | Adds a separate inspection branch. The reviewer should examine actual views throughout the interaction and report unavailable vision explicitly. |
| Bare bones | Restores the short template and removes the parent-designed branches. Small edits skip planning. Investigation still includes no builder. Final owner approval remains. |
| Manual and Lock | Manual edits survive an Auto refresh. Locked choices require unlocking before changing. Reset specific overridden steps to Auto before removing them. Locking the workflow protects the dependency structure. |
| Files to verify | Optional. Enter up to eight relative paths to narrow verification to those files, especially in a folder containing multiple projects. |

Review the full draft after changing a workflow. Choosing a different route can change the required evidence. The parent can replan a draft, while a started run keeps its approved graph. The default controls apply to the draft. They do not silently change project or global preferences.

## What Auto actually chooses

| Request | Typical evidence before editing | Typical evidence afterward |
|---|---|---|
| New app | First user journey, invalid input and success state | Fresh launch, visible behavior and persistence if promised |
| Feature | Existing behavior and nearby consumers | New path and compatibility |
| Bug | Independent reproduction and likely cause | Original reproduction repeated under the same conditions |
| Optimize | Baseline, workload and bottleneck | Comparable trials plus an equivalent result |
| Refactor | Characterization and independent caller audit | Same public behavior after migration |
| Small edit | Bounded request | Narrow diff and relevant check |
| Investigate only | Observations and plausible causes | Independent cross-check, limitations and a report. The run delegates a read-only DSH sandbox. |

Use the Skill library to compare methods by stage, role, source and availability. One primary skill directs a worker. Up to two helpers add complementary checks. Host-curated descriptions cover all 45 reference entries. The active DSH catalog, role and preset determine what can actually be supplied. Missing methods leave the built-in brief available. An explicit lock on an unavailable resource holds the assignment. Some orchestrators and interactive procedures belong in the parent session. An invocation restriction still applies even if the library links to the source.

**Example.** A builder can use tdd to protect a save regression. A verifier can use playwright-cli when available to exercise public controls. A visual reviewer may use web-design-guidelines to check readability. An assigned method is guidance. The resulting evidence is a separate decision.

## Approval, recovery and limits

1. At handoff, Chef computes a SHA-256 fingerprint for an explicit selection or eligible project files. The automatic scan is bounded to 4,096 entries, 12 levels, 4 MiB per source, 32 MiB overall and 1.5 seconds. Default exclusions cover generated directories, hidden paths, sensitive names, symlinks and unrelated repositories. Shared folders may have no safe automatic scope. A fingerprint covers only those inputs and does not snapshot the entire machine.
2. A verification worker begins its summary with a single status line. For example, **CHEF_CHECK FAIL | Expected one stamp after reload, observed zero.** Other outcomes are PASS and UNVERIFIED. Missing or ambiguous reports default to unverified. These are worker reports. Chef does not certify their accuracy or independently replay browser actions.
3. The human reviewer sees each claim and the fingerprint. For a failed or unverified check, request changes or explicitly record a reason to accept an exception. An unbound build requires separate confirmation. A changed fingerprint blocks ordinary approval, including a check waiver. An owner can separately review [eligible project changes](architecture.md#file-changes) and record an exception for the exact new fingerprint. A human decision accepts the work locally. It grants no release authority.
4. Requesting changes reruns the builder and affected descendants. A pure investigation reruns investigators and their dependent checks. Preserved tasks keep their accepted results. The review step and all rerun attempts receive fresh identities. The parent receives the final outcome. Delivery and an actual model reply are separate.
5. Existing plans and runs keep their previous evidence terms. Start a new draft to use the full workflow. For shared or sensitive checkouts use explicit file selection and restricted DSH role presets. Simultaneous independent writers would require isolated workspaces and a tested integration step.

## Implementation map

| Responsibility | Source |
|---|---|
| Entry points and parent tool schema | src/tools/index.ts, src/command.ts |
| Workflow templates, answers, edits and locks | src/chef/planner.ts, src/chef/types.ts |
| Structural validation and optional layer removal | src/chef/graph.ts |
| Method descriptions and ranking | src/chef/methods.ts, client/skill-choices.ts |
| Plan persistence, pins and dispatch | src/chef/desk.ts |
| Scheduling, repair and event replay | src/service.ts, src/domain/chef-graph.ts, src/domain/projection.ts |
| Fingerprinting and claim interpretation | src/chef-candidate.ts, src/chef/checks.ts |
| Owner controls and evidence | client/PlanLayers.tsx, client/ChefOverview.tsx, client/CheckResults.tsx, client/Decisions.tsx |

The parent tool accepts 2 to 12 nodes in dependency order. Each specifies id, kind, title and after. Roots have an empty after list. Optional focus, check and choices let the parent describe an observable result and propose a role, model, effort or skills. Use plan and investigate for discovery, build for the sole designated writer, verify and visual for independent evidence, and a single final review joining all branches. An investigation has no builder. The host validates the graph before dispatch. The tool cannot add arbitrary shell tests or grant permissions.

## Design sources

- [Matt Pocock · Grilling](https://github.com/mattpocock/skills/blob/main/skills/productivity/grilling/SKILL.md) informed the early conversation. Look up facts first, group decisions that can be resolved together and recommend answers. The compact dashboard keeps one editable decision. The parent can work through more in chat.
- [Matt Pocock · grill-with-docs](https://github.com/mattpocock/skills/blob/main/skills/engineering/grill-with-docs/SKILL.md) connects clarification to a shared project vocabulary. Chef carries the selected decision in the approved plan without creating unsolicited repository documents.
- [Lauren Tan · pstack Swarm](https://github.com/cursor/plugins/blob/main/pstack/skills/swarm/SKILL.md) informed independent briefs, parallel coverage, evidence and consolidation. [Interrogate](https://github.com/cursor/plugins/blob/main/pstack/skills/interrogate/SKILL.md) informed the separate, adversarial verification task.
- [DSH Swarm Orchestrator](https://github.com/linkbag/dsh-swarm-orchestrator) provides the dependency model. Chef uses its bundled fork and its own event store. An independently installed Swarm remains separate.

These are design influences. Chef does not invoke an external orchestration plugin or install third-party skills automatically as part of an upgrade.

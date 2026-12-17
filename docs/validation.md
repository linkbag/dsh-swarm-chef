# Release validation · Swarm Chef 0.4.4

**16 December 2026 · macOS · DeepSeek Harness 0.3.0-rc.2 · Node 24.24.0 · pnpm 10.32.1**

See the [two-part audit and regression cases](audit-0.4.4.md). Run `pnpm typecheck`, `pnpm build`, `pnpm verify:build` and `pnpm test` after installing the locked dependencies. The suite covers 1,279 tests across 59 files.

In a disposable Web profile with a scripted provider we exercised the parent tools, a staged local skill, parallel workers, review and parent delivery. In a browser we switched tabs with an unsaved Grill Me answer, paused and resumed at final review, then changed a deliverable twice. The stale decision was refused. Rechecking and explicitly recording a reason for the new file version completed the fixture.

## Previous validation · Swarm Chef 0.4.3

**16 December 2026 · macOS · DeepSeek Harness 0.3.0-rc.2 · Node 24.24.0 · pnpm 10.32.1**

| Coverage | Result |
|---|---|
| Release checks | TypeScript, host and client builds, build receipt and six registered tools passed. 1,251 tests across 59 files passed. |
| Human decisions | Verified the original fingerprint stays unchanged. A decision records the reason and both digests. Missing reasons, stale reviews, a changed selection, changed counts, lost files and a second edit were rejected. |
| DSH Web | Used a disposable profile and simulated provider. Opened the final decision, changed a fixture file, rechecked it and tried to accept a stale version. Rechecking cleared the confirmation and reason. A fresh decision completed the fixture run. |
| Languages | Inspected both dashboard languages, the two-round interview, the skill selector with a local tdd installation and file checks. See the [English](../README.md) and [Chinese](../README.zh-CN.md) walkthroughs. |

The rehearsal verifies the mechanics of a decision. It cannot establish the quality of a model's work or prove that changes are harmless. Timestamp hints are incomplete. Inspect the actual project diff.

## Swarm Chef 0.4.2

**16 December 2026 · macOS · DeepSeek Harness 0.3.0-rc.2 · Node 24.24.0 · pnpm 10.32.1**

| Coverage | Result |
|---|---|
| Release checks | TypeScript, both builds, the build receipt and six tool registrations passed. 1,250 tests passed across 59 files. |
| Model selection | Six steps including parallel discovery and checks retained an explicit Roster model and effort despite contrary suggestions. Owner choices, new roles, unset fields, missing routes, refresh, reset, chat switches and both UI languages were exercised. |
| Saved drafts | A simulated legacy draft with a valid roster fingerprint and a conflicting Auto model was blocked before dispatch. Refresh preserved scope answers. The reviewed revision launched workers with the correct provider, model and effort. |
| DSH provider | In a disposable profile the parent requested an alternate model with high effort for three checks. All three worker streams reached the scripted provider with the model saved in Roster and max effort. The builder kept its lock and the unpinned planner inherited the new chat model. |

All provider calls in these rehearsals used a test adapter. The test covers the selections reaching the provider boundary. [Worker model guide](worker-models.md)

## Prior release · Swarm Chef 0.4.1

**16 December 2026 · macOS · DeepSeek Harness 0.3.0-rc.2 · Node 24.24.0 · pnpm 10.32.1**

| Coverage | Result |
|---|---|
| Release checks | TypeScript, host and browser builds, build receipt and six tool registrations passed. 1,244 tests passed across 58 files. |
| Language coverage | Matched dictionary keys and data placeholders. Checked seven workflows, primary and supporting fit descriptions, all 45 skills, Chinese and English queries and missing storage or host APIs. |
| Browser | In disposable DSH Web with Chrome, switched languages during a draft and both Grill Me rounds. A mixed-language edit survived the switch, the launch gate held and confirmed answers survived reload. The switch caused zero plan writes. |
| Layout | Both languages kept header controls within the panel at viewport widths of 320, 390, 720 and 1,000 pixels. Also inspected the desktop overview, skill search and draft at 1,310 pixels. |
| DSH | The isolated profile exercised a scripted parent and five Harness worker sessions including parallel checks, staged skills, recovery, human review and notification delivery. |

Model replies in the rehearsal were simulated. The language controls affect the plugin interface. Worker prose, source material and external diagnostics retain their original language. See the [bilingual guide](languages.md).

## Prior release · Swarm Chef 0.4.0

**16 December 2026 · macOS · DeepSeek Harness 0.3.0-rc.2 · Node 24.24.0 · pnpm 10.32.1**

| Coverage | Result |
|---|---|
| Local checks | Type check, host and browser builds, content hashes and six named tool registrations. 1,236 regression tests in 57 files. |
| Owner controls | The isolated DSH host rejected guest confirmation and rejected launch before and between the two rounds. It retained a locked primary skill and the supporting skill through a revision. |
| Time and recovery | Controlled clocks exercised parallel workers, a structured progress extension, a late return after cancellation, retries, manual notes and 24 hours of review inactivity. |
| Evidence | Simulated checks covered explicit failures, contradictory reports, unavailable visual input, selection of an evidence folder and changed file contents. |
| Browser | An isolated DSH Web rehearsal in Chrome exercised a draft, scope edits, both confirmations, a mode change, a locked 115-minute build estimate, launch and the pending review. Inspected 1310 and 390 pixel widths. |
| Host integration | The isolated DSH provider ran five real Harness worker sessions with scripted responses. Verified parallel checks, interrupted streams, parent notices, recovery and read-only investigation. |

The time tests used controlled clocks. Worker replies in the rehearsals were simulated. These tests validate the controls and orchestration. They do not measure model quality or provider availability.

## Prior release · Swarm Chef 0.3.0

**16 December 2026 · macOS · DeepSeek Harness 0.3.0-rc.2 · Node 24.24.0 · pnpm 10.32.1**

| Coverage | Result |
|---|---|
| Host and client | Compilation, type checking, package build receipt and five registered tools passed |
| Regression suite | 1,217 tests passed across 56 files |
| Parallel execution | Two independent verification workers were held open together in an isolated engine fixture. The reviewer waited for both. Replay, branch repair and stale attempt tests passed. |
| DSH rehearsal | A scripted model used real parent tools and five DSH workers, a custom graph, helper injection, locked choices, approval and notification recovery. The original Swarm registered alongside Chef. A second investigation-only run verified the sandbox and no writer. |
| Recovery | Two simulated stream interruptions recovered in the same worker without duplicating the previous tool result |
| Evidence | Host rejected missing check evidence without an owner exception and rejected a changed build even with the exception selected |
| Browser exercise | Simulated transport with the actual planner. 17 interactions, 12 rendered states, widths between 320 and 1120 pixels. Covered controls, scope edits, protected choices, graph labels and inspection-only mode. |

The rehearsals do not measure model quality, prove that a real game is fixed or certify every worker's visual capabilities. See [adaptive workflows](adaptive-workflows.md) for the scope of fingerprinting and verification.

---

## Historical checks · Swarm Chef 0.2.6

**16 December 2026 · Local macOS pilot**

DSH 0.3.0-rc.2, Node 24.24.0 and pnpm 10.32.1. The provider was simulated during validation. The tests used disposable profiles and an isolated copy of an interrupted run. No paid model calls, market submissions or deployments were needed. The 0.2.5 pilot adds conversation scoping, live proposals and the skill picker. The approval and chat recovery checks were introduced in 0.2.4. Older draft, skill guide and upstream audit results below are retained from the 0.2.0 pilot.

| Check | Result | Scope |
|---|---|---|
| Type checking, compilation and build verification | Passed | Host, client, source and output hashes, package exports and five model tools |
| Vitest | 1,177 passed across 51 files | Includes the upstream engine regression suite plus Chef-specific tests |
| Public interaction checks | Passed | Template tests cover new apps and feature work. Builder and reviewer instructions require regular controls, a reload when persistence is promised, and separate reporting for internal test helpers. Worker compliance still needs human review. |
| Chat isolation and proposals | Passed | Started with a completed sibling run under the same folder, displayed a new draft without a reload, opted into the folder and switched back to a clean chat. Checked two proposal notifications in an isolated DSH host. |
| Skill library and assignments | Passed | Replayed the bundled UI using a local fixture at desktop and phone widths. Searched 45 entries by source, changed a primary, kept a locked choice, added two helpers and verified the frozen assignment in Overview, Board, Flow and the report. |
| Interrupted stream | Passed | Two interrupted responses after a completed tool. The same DSH worker kept the result, discarded partial responses, executed the tool once and reached review. |
| Recovery after restart | Passed | A copy of 124 saved events reproduced an interrupted build. Both pinned skills verified. Simulated workers resumed the build and review under the original model. The planner ran once. |
| Dashboard recovery | Passed | Covered polling after disconnect, a missing event stream, blocked refreshes, stale replies, timeouts, reconnection and unmount cleanup. |
| Packaged browser module | Passed | Loaded the shipped Web module through the DSH factory interface. Verified all five data rows plus the heading row and the end of a list. |
| Report and decision controls | Passed | Replayed a long report locally at desktop, 960 and 375 pixel widths. Checked keyboard resize, full width, fixed approval while scrolling, editing and canceling feedback, chat opt-in and completion. |
| Parent notification and recovery | Passed | Archived the dispatch chat inside a disposable DSH home, approved with an alternate parent and delivered an existing result to a third chat. Confirmed duplicate suppression, unchanged ownership and exactly three workers. Unit tests also cover stale, blocked, missing, worker and different-workspace destinations. |
| Recovery panel | Passed | A rendering test verifies one retry action, its location above the brief, and the approved route and possible charge before the action. |
| Parent proposal | Passed | Real DSH loop called chef_options and chef_plan. A revised proposal could not change a locked primary skill. |
| Model change | Passed | Switched the chat from A to B. Plan and review used B. The locked builder used A. |
| Worker delivery | Passed | Three distinct DSH sessions, the local tdd skill, one supporting instruction only on its assigned stage, and dependent handoff summaries |
| Owner access | Passed | Refused the guest, stale draft and stale review. Duplicate Start returned the same run. |
| Original Swarm beside Chef | Passed | Both services registered in one disposable profile. Chef ran to approval with the original 0.6.36 package present. |
| File evidence and repair | Passed | Missing files held review. A changed file invalidated approval. A correction ran build and review again, then accepted the new attempt. |
| Browser rehearsal | Passed | Created a bug-fix draft, retained two locks through Refresh Auto, submitted a correction and reviewed again. Repeated with a new project. Overview reported three accepted steps. Board and Flow showed the approval. |
| Skill guide and UI | Passed | Searches returned 10 pstack and 17 Matt Pocock references. An isolated layout fixture exercised widths from 300 to 1,100 pixels. The actual DSH browser rehearsal used the desktop viewport. |

## Update audit

- All 45 upstream folders in 10 repositories passed Git tree verification. All 41 standalone downloads passed name, length and Git blob verification across 348 files. No downloaded code ran. Four references require other components.
- Historical fingerprints matched two earlier Matt Pocock folders. Both updated to the pinned revision and restored to their exact prior files in a temporary home.
- Fast-forwarded timers covered weekly checks, a missed check, 30-day intervals, turning the schedule off, restarts and disposal. A simulated partial failure triggered a single six-hour retry before resuming the usual interval.
- An isolated browser and manager exercised install, opt-in, automatic update, restore, local edits, a conflicting draft, recovery after a stale revision, custom scheduling and turning checks off. The upstream changes for that test were synthetic.
- DSH's actual dashboard handler refused a guest, extra request fields, stale settings and the wrong commit. It persisted schedule and opt-in changes and blocked changes during review.

## What testing changed

- Retired model-facing raw dispatch and external completion. Slash goals stage drafts. The authenticated owner starts and accepts.
- Kept a previously locked model visible when the chat switches to another advertised model.
- Added feedback to the builder before a fresh review and bound approval to the new attempt.
- Restored scrolling past DSH’s floating chat composer, removed the empty status overlay, and distinguished a closed accepted attempt from an invalidated one.
- Removed the misleading “valid” file result when no file contract was requested.
- Set an explicit disposable Documents directory for the Web rehearsal. On macOS a temporary home alone did not change DSH’s default workspace resolution. The initial draft was never dispatched. All interactive worker runs used the disposable directory.

## What remains unverified

This checks orchestration, UI, registration, state and safety controls. Scripted workers do not establish the quality, latency, cost or reliability of generated code. The templates and guide were tested without installing MattSkillsDeck or dsh-pstack. Their individual roles and private catalogs may differ from this environment. Provider availability, support for each effort level, live token billing and simultaneous execution by unrelated orchestrators are outside these checks.

For the first live pilot, choose a small change on a disposable branch. Record the failing case, inspect the changed files and test command output, request one correction, then re-run the same check independently. Compare the result with your usual single-agent process before trusting broader work.

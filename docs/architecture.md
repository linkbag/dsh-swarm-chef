# How Swarm Chef works

```text
DSH conversation                          DSH Web
   chef_options → chef_plan                  Overview → Draft plan
   /chef <goal> ────────────┐               │
                            ▼               ▼
                     Recipe + revision + owner choices
                                     │
                       00 · Owner confirms scope
                          and follow-up decisions
                                     │
                        owner reviews and starts
                                     ▼
                           Swarm task event log
                                     │
       Plan + Investigate → Build → Verify + Visual → Review
                                ▲           │
                                └─ feedback ┤
                                            ▼
                                  owner or authorized policy
```

## Ownership

The parent inspects the project and proposes a route, an ordered dependency graph and compatible choices. It cannot supply arbitrary task graphs, shell verification commands, additional permissions or an endorsement through Chef's tools. The template path inspects filenames and a bounded package manifest. It does not run project code to select the workflow.

The host stores a single draft per DSH conversation using atomic file replacement. Owner requests go through the authenticated Web server under `/chef/plan`. Mutations require a matching ID and revision. Revising the same goal preserves manual choices and locks. Conflicts are reported rather than silently dropping a stage's locked fields. Refresh reloads the current host revision. An owner must reapply an unsaved choice after a conflict.

**Start run** re-resolves the owner session, workspace, sandbox, roles and skills. Each task carries its approved role, model, effort, skills, preset and plan revision into Swarm's existing event log. A second start of the same revision resolves to the original run. A successful approval records a copy under `plans/approved-<planId>.json`. No second scheduler or event stream is introduced.

## Worker model selection

[Worker models](worker-models.md) explains the interface. The host supplies the parent with a role name list and a separate `roleDefaults` map. Each entry contains only the route and effort. A parent proposal remains advisory.

The planner resolves the role first and applies the same precedence to both graph nodes and template steps. Per-step owner choices take priority. Auto uses explicit Roster fields before considering compatible parent suggestions. Each resolved automatic value records its source. The dashboard displays the source saved at approval, including the original reason on legacy snapshots.

At launch `routingIssues` checks unapproved Auto fields against the live Roster even if the roster digest itself is unchanged. This catches drafts created under the old precedence rule. The owner must review the refreshed revision. Approved runs and retries continue using the original exact selection. The request ledger records provider routes independently from the dashboard labels.

## Owner decisions and time accounting

[Run controls](run-controls.md) describes what operators see. The parent can propose a draft and bounded time estimates. Owner requests confirm the interview and choose the mode. The service validates the current revision before it dispatches workers. Each Chef assignment carries the frozen execution settings and the confirmed decisions. Existing runs keep their original assignments.

| Change | Main files |
|---|---|
| Decide when the interview needs new answers | src/chef/controls.ts, src/chef/desk.ts |
| Change stage limits, progress rules or automatic review | src/chef/execution.ts, src/service.ts |
| Recover attempts, scoped evidence and prior verdicts | src/domain/projection.ts, src/chef-candidate.ts |
| Explain or display the controls | client/RunControls.tsx, client/ChefOverview.tsx, client/locale.ts |
| Validate the interaction | tests/chef-enforcement.test.ts, tests/chef-graph-execution.test.ts, scripts/check-chef-host.mjs |

## Steps and checks

Seven workflows support bounded parent-planned graphs. The [workflow guide](adaptive-workflows.md) covers dependencies, the early scope decision and optional checks. A small edit skips planning. An investigation-only run requests a read-only DSH sandbox for its whole worker team. The default bundle limits the host to two concurrent agents across runs, discourages competing workspace runs through a blocking workspace policy, allows one failure retry and caps delegation depth at one. These are runtime limits. DSH sandbox settings decide actual access. A reviewer's instructions alone cannot impose a read-only filesystem. Use restricted role presets when required.

Each worker receives its approved task and bounded prerequisite summaries. A single primary method can have up to two helpers. The DSH registry has to expose a local, directory-backed entry to both the model and the user. The catalog excludes remote sources. Known coordinating playbooks are excluded from worker choices. The first release does not import a plugin's private or manual-only instructions. A worker can use an intrinsic brief with no skill.

The skill pin covers source identity, location, registered instruction text and a bounded digest of the companion tree. Pins are checked again before launch, including retries. An edited or missing locked skill holds the assignment. Restore the approved resource or start a freshly approved revision. On a running task, pinning does not make companion files immutable. Model checks cover the route and streams the host exposes. Explicit assignments have no unapproved fallback chain.

At handoff, Chef fingerprints either the explicit files or an automatically bounded set of eligible project sources. A stale fingerprint blocks ordinary and automated approval. For the owner-only review path see [file changes](#file-changes). A missing fingerprint requires owner confirmation. Failed or absent worker checks require a recorded exception. The final human decision is tied to the exact attempt, review episode and evidence. Corrections invalidate all work downstream of the builder or investigators while preserving unaffected earlier tasks.

### File changes

When a human opens a final review, the dashboard calls the owner-only `inspect-review` action. This read compares the build against the bounded source scan. It writes no events. Up to eight eligible relative names with modification times after the build are returned as hints. Names and file contents stay out of the recorded fingerprint. Timestamps cannot prove which files changed.

When the automatic scan succeeds and the file count is unchanged, the owner can review the diff independently, record a reason and accept that exact version. An unchanged count does not establish that the names or behavior stayed the same. For anything uncertain, request a fresh build and verification. The exception is unavailable for changed explicit selections, a different file count or an unreadable project.

The service rechecks the attempt, review episode, evidence, original digest and a new scan on submission. If the files changed again the owner must recheck, even if someone restored the original build. A successful exception stores both full hashes and the reason in the human review event. It preserves the original build record, separate check requirements and all restrictions on automatic acceptance. Code lives in `src/chef-candidate.ts`, `src/service.ts`, `src/routes.ts` and `client/Decisions.tsx`.

## Reading reports and routing chat updates

The dashboard builds one list of pending decisions from visible runs and human reviews. A banner opens the relevant decision without submitting it. The report header and decision controls sit outside the report's scroll area. The preferred width is a browser-local setting. In narrow views the report fills the workspace. Report text uses a restricted set of React elements for headings, lists, code and tables. Links, HTML and images remain inert. Chef retains up to 32,768 characters of final output for new steps and flags clipped text, including legacy summaries capped at 2,000 characters.

The dispatch session remains the owner. An operator can opt into updates from a different live parent in the same workspace. The host validates the destination and checks for archived sessions. Changing the destination during approval is part of the same attempt-bound verdict. The separate **Get updates here** action records a destination for an active run. Completed results can be sent manually using the completion timestamp. Neither operation starts a worker or transfers model tool access.

For a result notice, Chef records the message ID and waits for the corresponding DSH transcript event. A queued message may still be blocked. A matching transcript entry confirms delivery, independently of whether a model answers. A blocked or unavailable delivery can be retried from Overview. The latest queued or delivered result suppresses repeated clicks to the same destination. Older runs without receipts are never re-sent automatically. Model charges can apply to parent turns.

## Chat scope and skill discovery

A chat opens in **This chat**. Chef includes the dispatch session, a linked notification session or a confirmed receipt in that conversation. Folder matching is an explicit broader view. This is a presentation filter. DSH authorization still controls every action. A parent proposal publishes only a session identifier through the existing board event stream. A matching, visible Overview fetches the current draft from the authenticated route, deferring refresh during an edit. Returning to Overview also fetches the latest revision.

The searchable library supplies summaries, source links and step suggestions. The effective DSH catalog determines local availability. Parent-only workflows and ambiguous names stay out of worker choices. The picker submits ordinary revision-checked Manual edits and honors individual locks. After launch, task rows and the report use the frozen primary and helpers from the task snapshot. They do not infer assignment from today's catalog or from worker prose.

## Where to make changes

| Change | Files |
|---|---|
| Adjust workflow defaults, skill order, roles and evidence prompts | `src/chef/planner.ts`, `tests/chef-planner.test.ts` |
| Change choice semantics or host validation | `src/chef/types.ts`, `src/chef/desk.ts`, `src/routes.ts` |
| Modify the parent and slash command experience | `src/tools/index.ts`, `src/command.ts`, `client/ChefPlanCard.tsx` |
| Change admission, retry and review | `src/service.ts`, `src/domain/chef-task.ts`, `src/domain/projection.ts` |
| Adjust skill loading or companion checks | `src/dispatch/skills.ts`, `src/dispatch/skill-digest.ts`, `src/dispatch/spawn.ts` |
| Change approvals and report layout | `client/Decisions.tsx`, `client/ReportPanel.tsx`, `client/ReportText.tsx`, `tests/chef-report.test.tsx` |
| Change notification routing and receipts | `src/routes.ts`, `src/service.ts`, `src/index.ts`, `src/domain/projection.ts`, `scripts/check-chef-host.mjs` |
| Change chat scope and live proposal refresh | `client/board-selection.ts`, `client/board-store.ts`, `src/routes.ts`, `scripts/check-chef-host.mjs` |
| Change step matching and assignment displays | `client/skill-choices.ts`, `client/AssignedSkills.tsx`, `tests/chef-skills-ui.test.tsx` |
| Edit the dashboard and skill guide | `client/ChefOverview.tsx`, `client/SwarmTab.tsx`, `client/SkillGuide.tsx`, `client/skill-library.ts`, `client/swarm.css` |
| Manage [weekly checks and recovery](updates.md) | `src/updates/`, `client/SkillUpdates.tsx` |
| Tune installation defaults | `cordis.patch.yml`, `src/config.ts` |

## Development checks

Use Node 24.22.3 or newer and pnpm. The included compiled release can rehearse without a dependency install. After modifying source, build before running the full suite because it checks that the shipped browser and host files match the source.

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm build
pnpm verify:build
pnpm test
./"Try Swarm Chef.command" --check
```

For the full real-host rehearsal supply the local DSH CLI and a Matt Pocock tdd directory containing its companion Markdown files and agent metadata. This uses a scripted provider and temporary local copies. Use `--alongside /path/to/installed/dsh-swarm-orchestrator` only for a trusted existing installation.

```sh
node scripts/preview-local.mjs --dsh "$DSH_CLI" --tdd "$HOME/.dsh/skills/tdd" --check --exercise
```

## Boundaries

Locks apply to the current plan. Use Roster for future defaults. Project-wide lock inheritance, editing a live approved graph, arbitrary multi-writer graphs, full repository evidence snapshots, cost ceilings, phone control and direct tracker write-back are outside this version. Any future phone client should consume the owner-approved workflow and event log, keep its own authentication and avoid introducing a second scheduler.

## Recovery boundaries in 0.2.6

1. DSH calls `agent/request-error` before executing tools from an unfinished response. Chef may return `retry` only for an owned, active worker with the approved provider. `src/chef/request-recovery.ts` permits typed transport resets and timeouts, allows two retries per loop step and four per worker, checks the provider's normal retry policy, respects retry delay hints and stops for cancellation or a deadline. The next request goes through normal stream admission and accounting. A provider may still bill the abandoned generation.
2. After the request allowance, the task retry policy takes over. The next worker receives handoffs, available progress notes and instructions to inspect the project. It must check results before repeating any side effect. The old worker’s memory is unavailable. A checkpoint is a worker report and requires verification.
3. Each launch rechecks authorization and pinned resources. Changes to defaults that the task overrides cannot silently change its model or block recovery. Changes to the effective role, tool rules, workspace, permissions or approved skill content still stop the launch.
4. The dashboard renders interruptions separately from a verdict. It offers recovery on the failed prerequisite. Blocked dependents follow after success. A single event connection can fall back to polling every five seconds. A refresh expires after 15 seconds and a failed or unopened stream is replaced after 30 seconds. The server checks observed task and attempt identities before accepting a retry.

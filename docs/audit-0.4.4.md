# Swarm Chef 0.4.4 audit

We reviewed the first published commit [e3ff705](https://github.com/linkbag/dsh-swarm-chef/tree/e3ff705) from the empty tree, including the dashboard, parent tools, worker dispatch, persisted events, update manager and packaging. Two independent reviews used [Matt Pocock’s review method](https://github.com/mattpocock/skills), one against documented standards and one against user workflows. We used the diagnosing-bugs and TDD methods to reproduce failures at public boundaries, change the implementation and retest. File references below describe the original behavior. Some findings overlap across the two reviews.

## Standards

| Documented requirement | Finding in 0.4.3 | Change in 0.4.4 |
|---|---|---|
| [Run controls](run-controls.md) · “conflicting evidence requires human review” | High. A PASS above the report cutoff hid a second FAIL. A builder could also flag a blocker while the two checkers passed. | The gate checks the builder and all required reports. It holds clipped or contradictory evidence for review. New automatic decisions carry a proof version so replay keeps prior outcomes. |
| Run controls · scope and check changes | High. `src/chef/controls.ts` compared the project but skipped the selected files. | Changing verification files invalidates consent. Saving the same list keeps the answers. |
| [Architecture](architecture.md) · coordinator and worker separation | High. The worker selector admitted `grilling` through an unknown-method fallback. The roster exposed ambiguous names. | Reuse the parent-method rule across the planner, picker and assignment path. Filter ambiguous skills. |
| Architecture · workspace exclusion | High. Resuming an older run bypassed dispatch admission. | Dispatch, resume and recovery check the same workspace and chat constraints, including workers still stopping. |
| Architecture · defer refresh during edits | Medium. A new proposal could reset a draft or remount the scope form. | Keep local edits while switching tabs, defer remote refresh and provide explicit discard and reload. |
| [Skill updates](updates.md) · invalid saved state | Medium. Invalid commit types, duplicate paths, nested entry points, oversize files, damaged retry state and missing baselines passed the initial read. | Revalidate persisted manifests and automation state before use. |
| Architecture · clipped report visibility | Medium. Recovered output lost the truncation marker. | Use the same bounded report function for live and recovered text. Treat legacy summaries at the 32,768 character boundary conservatively. |

**Four engineering judgments.** We hardened recovered report reads against links and blocking file types, guarded terminal runs against stale aborts, and shared manifest hashing and validation. The fourth observation concerned repeated assembly of review identity fields. We retained that explicit comparison across the transport and domain boundaries. The stale-decision tests remain mandatory for future changes.

## Spec

| User workflow | Failure and resolution |
|---|---|
| 1. Trust automatic decisions | A clipped failure or negative builder report could be lost. A held review preserves the human decision. A structured worker claim is still a claim. |
| 2. Resume safely | A second builder could compete with the first. Admission now checks existing work before recording a resume. The owner can pause a run without losing a pending human decision. |
| 3. Correct missing work | A missing deliverable could strand a read-only reviewer. **Request changes** now routes this case to the writer and dependent checks. No exception can approve the missing file. |
| 4. Find outstanding decisions | A limit of 50 runs could hide pending work. The board keeps active runs in addition to recent terminal history. Explicit status lookups reach older runs. |
| 5. Reach the right parent | A queued delivery could remain stuck after restart. A later target could also erase an earlier receipt. Keep receipts per chat and offer an explicitly warned retry for unknown delivery. |
| 6. Customize a small or investigative flow | Adding a planning stage could select an undefined template. The fallback now has a read-only brief and Chinese translation. |
| 7. Control the scope | Changing deliverables could retain stale Grill Me confirmation. Changing those inputs now reopens the decision. |
| 8. Assign usable skills | A worker could be offered a coordinator method or the wrong preset’s catalog. Planning and pinning now use the effective role preset, including an explicitly empty set. |

## Reproduction and limits

With the locked dependencies installed, run the targeted tests below, then the [full release checks](validation.md). The four incomplete-proof cases originally failed. The English and Chinese builder blocker cases also failed before the fix.

```sh
pnpm exec vitest run tests/chef-graph-execution.test.ts -t 'holds incomplete proof|keeps a builder'
pnpm exec vitest run tests/chef-enforcement.test.ts tests/chef-adaptive.test.ts
pnpm exec vitest run tests/service.test.ts tests/chef-manager.test.ts tests/chef-languages.test.tsx
```

The DSH host tests use a scripted provider in a separate profile. They exercise integration and recovery without billing a model. They cannot establish model quality, prove a worker ran every reported check, or classify every possible sentence. A human should inspect real deliverables. A delivery with no receipt can already have reached the parent, so check the destination before retrying.

**Review totals** · Standards found seven documented gaps and four judgment calls, led by conflicting proof reaching automatic acceptance. Spec found eight workflow gaps, led by acceptance with hidden failures.

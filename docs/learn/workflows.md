[简体中文](workflows.zh-CN.md) · [Skill school](README.md) · [Workflows](workflows.md) · [Builder methods](methods.md) · [Swarm Chef](../../README.md)

# Five ways to organize a project

These are worked examples. Pick the route by outcome. A plus sign joins a primary method to a supporting method. Select the method name to see its steps and the related upstream skills. In DSH use eligible installed skills or keep the built-in instructions.

## Default sequence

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

## Customized example · restore an archived item

```mermaid
flowchart TD
  S["Confirm compatibility"]
  A["Map existing readers"]
  B["Build one restore path"]
  C["Check old data"]
  D["Try keyboard and reload"]
  E["Review rollback risks"]
  H["Owner decision"]
  S --> A --> B
  B --> C --> E
  B --> D --> E
  E --> H
  E -.->|Repair and rerun| B
```

A shared writer completes one implementation. Two independent checks can then use separate fixtures on the same candidate. The parent joins both results. If one fails, repair the earliest affected step and rerun the checks on the new files. A timeout does not grant approval.

**Try in the parent chat**

> Add restore to the archive. Keep the old storage format. Confirm expired reminder behavior with me first. Ask the builder for a failing retry test, then verify old data and keyboard recovery separately. Show both results and any rollback risk. Stop before release.

## New app · A local task list that survives a restart

| Stage and role | Default method | Goal or evidence | Custom change |
|---|---|---|---|
| Scope · Lead | [grill-me](methods.md#method-1) | A definition of what survives closing the app, including whether the list stays on one device. | [prototype](methods.md#method-3) · Two input layouts tried using only the keyboard. Record which one makes adding a second item easier. |
| Plan · Architect | [vertical-slice+prototype](methods.md#method-4) | An add-and-reopen sketch that names where the task is stored and what should happen on a failed save. | — |
| Build · Builder | [tdd+clean-launch](methods.md#method-10) | A launch command and one task that survives a clean restart, with an automated check for storage. | — |
| Verify · Tester | [user-journey+restart](methods.md#method-15) | A first-launch recording showing a saved entry, a restart, the same entry and an invalid blank title. | — |
| Review · Reviewer | [spec+standards](methods.md#method-20) | Two short lists covering first-release promises and engineering issues. Flag any setup step the instructions missed. | [spec+accessibility](methods.md#method-22) · A complete create-and-reopen journey without a mouse, including visible focus after an invalid submission. |

**A keyboard-first release**<br>
Visitors rely on the keyboard. Compare two input placements before building, then review focus and error announcements before handing it over.

## Feature · Restore an archived task exactly once

| Stage and role | Default method | Goal or evidence | Custom change |
|---|---|---|---|
| Scope · Lead | [grill-me](methods.md#method-1) | A decision about restoring due dates and whether an expired reminder may be sent again. | — |
| Plan · Architect | [trace-callers+compatibility](methods.md#method-5) | A trace from the archive button to the stored record. Identify which component prevents duplicate restores. | [map-callers+characterize](methods.md#method-8) · A sample archive from the old version, each consumer that reads it and their observed behavior before any change. |
| Build · Builder | [tdd+vertical-slice](methods.md#method-11) | One failing repeat-click test, its passing result and the smallest change that connects the button to storage. | — |
| Verify · Tester | [integration+regression](methods.md#method-16) | After two clicks and a reload, exactly one active item retains its date and other archived rows remain unchanged. | — |
| Review · Reviewer | [spec+standards](methods.md#method-20) | Review the due-date requirement separately from the implementation’s reuse of existing archive components. | [compatibility+rollback](methods.md#method-21) · Evidence that an older reader can open the newly restored record, or a clear warning that rollback needs a migration. |

**A release for existing customers**<br>
Old archives already exist. Characterize current readers, then check whether a rollback can still read an item restored by the new version.

## Bug fix · Stop export retries from crossing accounts

| Stage and role | Default method | Goal or evidence | Custom change |
|---|---|---|---|
| Scope · Lead | [grill-me](methods.md#method-1) | An agreed identity rule. A request ID is unique within an account and can be reused by another account. | [requirements-review](methods.md#method-2) · A written account boundary and one real caller whose behavior must stay unchanged. |
| Plan · Architect | [diagnosing-bugs+reproduce](methods.md#method-6) | Two requests that differ only in account. Record the first lookup that returns someone else’s job ID. | — |
| Build · Builder | [tdd+minimal-fix](methods.md#method-12) | A regression test showing distinct IDs across accounts, and the same ID on retry within one account. | — |
| Verify · Tester | [replay+counterexample](methods.md#method-17) | A delayed success followed by another retry still leaves exactly two jobs for the two customers. | — |
| Review · Reviewer | [spec+standards](methods.md#method-20) | A checked isolation rule and an inventory of other lookups using the same request ID. | [compatibility+rollback](methods.md#method-21) · A compatibility test on saved jobs from before the fix, including retries after a restart. |

**Keep previously saved jobs usable**<br>
The retry contract is written down. Check the existing specification first and review old job formats before rolling out the fix.

## Optimize · Make search faster on 10,000 rows

| Stage and role | Default method | Goal or evidence | Custom change |
|---|---|---|---|
| Scope · Lead | [grill-me](methods.md#method-1) | A target such as 20% lower p95 on the agreed dataset, with result order unchanged. Measure the gain before reporting success. | [requirements-review](methods.md#method-2) · The project’s latency budget, order guarantee and refresh requirements confirmed before measuring. |
| Plan · Architect | [baseline+profile](methods.md#method-7) | A reproducible 10,000-row workload and a trace that identifies the dominant cost. | — |
| Build · Builder | [one-variable](methods.md#method-13) | A benchmark comparing just one change, such as reusing a computed index across keystrokes. | — |
| Verify · Tester | [benchmark+output-parity](methods.md#method-18) | Comparable before-and-after distributions with sample counts, units and identical ordered results. | — |
| Review · Reviewer | [spec+standards](methods.md#method-20) | A conclusion on the agreed target, the uncertainty and whether memory or index freshness got worse. | [compatibility+rollback](methods.md#method-21) · Results from an old client against the new index plus a tested switch back if the format changes. |

**A shared search index**<br>
Several clients share the index. Retain the benchmark, then review compatibility and a switch back to the old index before making a recommendation.

## Refactor · Extract pricing without changing totals

| Stage and role | Default method | Goal or evidence | Custom change |
|---|---|---|---|
| Scope · Lead | [grill-me](methods.md#method-1) | An agreed rounding rule, a discount edge case and the exact error returned for invalid input. | — |
| Plan · Architect | [map-callers+characterize](methods.md#method-8) | A map of callers and a table of current totals for shared fixtures, including a halfway rounding case. | — |
| Build · Builder | [incremental-migration](methods.md#method-14) | A package-by-package checklist recording when each caller moved and whether contract tests still passed. | [tdd](methods.md#method-9) · One failing contract check around the new interface, then matching pricing behavior through the only internal caller. |
| Verify · Tester | [parity+rollback](methods.md#method-19) | Old and new totals and errors on the same fixtures, plus one successful switch back in a disposable checkout. | — |
| Review · Reviewer | [spec+standards](methods.md#method-20) | Evidence that public prices stayed identical and the extracted module now owns the calculation in one place. | [compatibility+rollback](methods.md#method-21) · A trace of the remaining caller, its old inputs and a verified way to undo the extraction. |

**A single internal consumer**<br>
If the caller inventory finds one internal consumer, move it behind a contract test in a single step. Keep parity checks and explicitly review the reversal path.

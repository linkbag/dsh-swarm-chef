[简体中文](methods.zh-CN.md) · [Skill school](README.md) · [Workflows](workflows.md) · [Builder methods](methods.md) · [Swarm Chef](../../README.md)

# Project Chef · 22 method combinations

These short recipes explain how the Codex builder stages work. Each includes a procedure, an expected result and links to deeper lessons. The first term sets the approach. A second term after `+` adds one constraint or check. For DSH, use the individual skill links to inspect actual fit.

**Scope** · [grill-me](methods.md#method-1) · [requirements-review](methods.md#method-2) · [prototype](methods.md#method-3)

**Plan** · [vertical-slice+prototype](methods.md#method-4) · [trace-callers+compatibility](methods.md#method-5) · [diagnosing-bugs+reproduce](methods.md#method-6) · [baseline+profile](methods.md#method-7) · [map-callers+characterize](methods.md#method-8)

**Build** · [tdd](methods.md#method-9) · [tdd+clean-launch](methods.md#method-10) · [tdd+vertical-slice](methods.md#method-11) · [tdd+minimal-fix](methods.md#method-12) · [one-variable](methods.md#method-13) · [incremental-migration](methods.md#method-14)

**Verify** · [user-journey+restart](methods.md#method-15) · [integration+regression](methods.md#method-16) · [replay+counterexample](methods.md#method-17) · [benchmark+output-parity](methods.md#method-18) · [parity+rollback](methods.md#method-19)

**Review** · [spec+standards](methods.md#method-20) · [compatibility+rollback](methods.md#method-21) · [spec+accessibility](methods.md#method-22)

<a name="method-1"></a>

## grill-me

**Scope** · Resolve key questions first.

Name the decision that changes the design. Offer an answer and wait. If Restore keeps old dates, ask next whether past reminders should fire.

**Ask for**<br>
A confirmed rule for dates and a separate rule for missed reminders.

Related skills · [grill-me](scope.md#grill-me) · [grill-with-docs](scope.md#grill-with-docs) · [brainstorming](scope.md#brainstorming)

<a name="method-2"></a>

## requirements-review

**Scope** · Check constraints against requirements.

Inspect the issue, existing contract and examples. Label each promise as confirmed, disputed or missing. Resolve contradictions with the owner.

**Ask for**<br>
An acceptance checklist including repeated clicks and reloads.

Related skills · [to-spec](scope.md#to-spec) · [triage](scope.md#triage) · [grill-with-docs](scope.md#grill-with-docs)

<a name="method-3"></a>

## prototype

**Scope** · Try the critical interaction first.

Select one costly uncertainty. Build the cheapest disposable comparison and test both versions on a single realistic action.

**Ask for**<br>
A decision on whether inline undo or a confirmation dialog works better, with one observed reason.

Related skills · [prototype](design.md#prototype) · [impeccable](design.md#impeccable) · [frontend-design](design.md#frontend-design)

<a name="method-4"></a>

## vertical-slice+prototype

**Plan** · Plan one usable path from input to result.

Plan the shortest useful path through all layers. Prototype only its least certain part, then specify which real components must replace the mock.

**Ask for**<br>
An outline for create, save and reload plus one interaction decision.

Related skills · [to-tickets](scope.md#to-tickets) · [prototype](design.md#prototype) · [architect](design.md#architect)

<a name="method-5"></a>

## trace-callers+compatibility

**Plan** · Trace calls and protect existing contracts.

Follow a single request from UI to storage. Catalogue other callers and formats before changing the interface. Keep an old fixture to prove compatibility.

**Ask for**<br>
A caller map, the new contract and an unchanged fixture that still loads.

Related skills · [architect](design.md#architect) · [codebase-design](design.md#codebase-design) · [writing-plans](coordinate.md#writing-plans)

<a name="method-6"></a>

## diagnosing-bugs+reproduce

**Plan** · Reproduce the failure and isolate its cause.

Reduce the failure to a replayable input. Vary one condition and find the first incorrect state before proposing a patch.

**Ask for**<br>
Two traces differing only by account ID that reveal a mistaken retry match.

Related skills · [diagnosing-bugs](implement.md#diagnosing-bugs) · [systematic-debugging](implement.md#systematic-debugging) · [triage](scope.md#triage)

<a name="method-7"></a>

## baseline+profile

**Plan** · Measure the baseline and locate the bottleneck.

Pin the workload, device and measurement unit. Run several warm samples and profile the slow operation. Check which work can disappear entirely.

**Ask for**<br>
A timing distribution and trace pointing to one unnecessary query.

Related skills · [poteto-mode](coordinate.md#poteto-mode) · [diagnosing-bugs](implement.md#diagnosing-bugs) · [vercel-react-best-practices](design.md#vercel-react-best-practices)

<a name="method-8"></a>

## map-callers+characterize

**Plan** · Map callers and capture current outputs.

Map direct and external consumers. Capture outputs, errors and side effects before moving logic. Include a boundary like half-cent rounding.

**Ask for**<br>
A caller inventory and current results suitable for a before-and-after comparison.

Related skills · [improve-codebase-architecture](design.md#improve-codebase-architecture) · [codebase-design](design.md#codebase-design) · [architect](design.md#architect)

<a name="method-9"></a>

## tdd

**Build** · Start with a failing behavior test.

Pick one public behavior, see a specific test fail, implement the smallest change and simplify with the test green.

**Ask for**<br>
A test that rejects an invalid cart before payment and passes after the guard is added.

Related skills · [tdd](implement.md#tdd) · [verification-before-completion](verify.md#verification-before-completion)

<a name="method-10"></a>

## tdd+clean-launch

**Build** · Test first, then try a fresh launch.

Make the first public operation pass under test. Then launch from an empty profile using only the documented setup and repeat that operation.

**Ask for**<br>
A launch command and a saved item that reappears on the next launch.

Related skills · [tdd](implement.md#tdd) · [create-verification-skill](verify.md#create-verification-skill) · [playwright-cli](verify.md#playwright-cli)

<a name="method-11"></a>

## tdd+vertical-slice

**Build** · Test public behavior with each increment.

Start with an end-to-end acceptance example. Develop the next smallest behavior through real layers. Check each increment before adding another.

**Ask for**<br>
A working restore action that persists after reload and a test for repeated use.

Related skills · [tdd](implement.md#tdd) · [to-tickets](scope.md#to-tickets) · [implement](implement.md#implement)

<a name="method-12"></a>

## tdd+minimal-fix

**Build** · Capture the bug in a test and fix its cause.

Run the exact regression test first. Change the faulty condition only. Rerun the failure and a neighboring valid case before cleanup.

**Ask for**<br>
Same-account retries reuse a job and distinct accounts get separate jobs.

Related skills · [tdd](implement.md#tdd) · [diagnosing-bugs](implement.md#diagnosing-bugs) · [systematic-debugging](implement.md#systematic-debugging)

<a name="method-13"></a>

## one-variable

**Build** · Change one measured cause at a time.

Keep inputs constant. Remove one source of wasted work or change one implementation choice. Measure the difference before combining optimizations.

**Ask for**<br>
A timing change attributable to one adjustment, with the original path available for comparison.

Related skills · [poteto-mode](coordinate.md#poteto-mode) · [vercel-react-best-practices](design.md#vercel-react-best-practices) · [diagnosing-bugs](implement.md#diagnosing-bugs)

<a name="method-14"></a>

## incremental-migration

**Build** · Move callers one at a time.

Put a compatibility seam beside the old path. Move one caller group, run checks, then move the next. Retire the seam only after the last consumer moves.

**Ask for**<br>
A migration checklist showing compatibility at each step and the final caller search.

Related skills · [to-tickets](scope.md#to-tickets) · [codebase-design](design.md#codebase-design) · [implement-spec](coordinate.md#implement-spec)

<a name="method-15"></a>

## user-journey+restart

**Verify** · Exercise the real path and reopen the app.

Use a clean profile. Create an item through the actual UI. Restart the app, find the item again and try an invalid action.

**Ask for**<br>
Before and after state plus the observed validation behavior.

Related skills · [playwright-cli](verify.md#playwright-cli) · [create-verification-skill](verify.md#create-verification-skill) · [qa-only](verify.md#qa-only)

<a name="method-16"></a>

## integration+regression

**Verify** · Test new and existing behavior together.

Run the new path across boundaries. Replay an existing path that shares the same state and check for duplicate writes or broken compatibility.

**Ask for**<br>
The restored item appears once and unrelated archived items still behave correctly.

Related skills · [playwright-cli](verify.md#playwright-cli) · [verification-before-completion](verify.md#verification-before-completion) · [qa-only](verify.md#qa-only)

<a name="method-17"></a>

## replay+counterexample

**Verify** · Replay the failure and try an edge case.

Replay the original failure on the fixed version. Change the order, input or permission to challenge an assumption the first test missed.

**Ask for**<br>
A time-ordered retry trace and a late-success case that still yields one job.

Related skills · [diagnosing-bugs](implement.md#diagnosing-bugs) · [interrogate](review.md#interrogate) · [verification-before-completion](verify.md#verification-before-completion)

<a name="method-18"></a>

## benchmark+output-parity

**Verify** · Compare speed and confirm identical output.

Alternate baseline and candidate under equal load. Record units, sample count and spread. Compare ordered results and errors using the same inputs.

**Ask for**<br>
A before-and-after distribution and matching results. Report uncertainty when the gain is within noise.

Related skills · [poteto-mode](coordinate.md#poteto-mode) · [vercel-react-best-practices](design.md#vercel-react-best-practices) · [verification-before-completion](verify.md#verification-before-completion)

<a name="method-19"></a>

## parity+rollback

**Verify** · Check behavior and the recovery path.

Use the same fixtures for both implementations. Compare outputs and side effects. In a disposable environment test switching back to the old path.

**Ask for**<br>
Matching behavior and a tested reversal sequence with any data constraints noted.

Related skills · [codebase-design](design.md#codebase-design) · [verification-before-completion](verify.md#verification-before-completion) · [review](review.md#review)

<a name="method-20"></a>

## spec+standards

**Review** · Review requirements and conventions separately.

Review the full candidate against the agreed examples. Separately assess repository conventions and maintainability. Keep both sets of findings visible.

**Ask for**<br>
Distinct reports for missing behavior and engineering concerns, each with supporting evidence.

Related skills · [code-review](review.md#code-review) · [code-review-and-quality](review.md#code-review-and-quality) · [receiving-code-review](review.md#receiving-code-review)

<a name="method-21"></a>

## compatibility+rollback

**Review** · Review affected callers and reversal steps.

Identify existing callers and persisted data that could break. Check old inputs and define what can be reverted safely after new writes.

**Ask for**<br>
A list of affected consumers and a rollback decision with irreversible changes highlighted.

Related skills · [review](review.md#review) · [pr](review.md#pr) · [improve-codebase-architecture](design.md#improve-codebase-architecture)

<a name="method-22"></a>

## spec+accessibility

**Review** · Review requirements, keyboard use and access.

Match the acceptance criteria, then exercise keyboard navigation, visible focus, error announcements and narrow layouts. State untested assistive technology explicitly.

**Ask for**<br>
A requirement-by-requirement result and evidence of completing the same task without a mouse.

Related skills · [web-design-guidelines](design.md#web-design-guidelines) · [impeccable](design.md#impeccable) · [playwright-cli](verify.md#playwright-cli)

# Step 00 and run settings

## Start a plan you can leave unattended

For a new app, try a request such as “Use Swarm Chef to build a campus wayfinding demo in the garden folder. Preserve the existing campus site. Check navigation and the view at walking speed.”

1. Open **Overview**. The parent can recommend a dependency graph, roles, primary and supporting skills, three stage limits and an evidence folder.
2. Under **00 · Grill Me**, confirm or edit the recommended scope. For example, choose which entrance and first destination the demo must support.
3. Check the next decisions, such as preserving the original project and what counts as a successful route. Edit the answers as needed, then choose **Confirm decisions**.
4. Review the workflow and choose the run settings. If the builder is using a project folder inside a large shared workspace, select it under **Time limits and recovery**. Save the settings first.
5. Start the approved revision. After launch, expand **00 · Grill Me** to reread your decisions.

The interview is built into Chef. It uses the rounds and recommended answers described in [Matt Pocock’s grilling skill](https://github.com/mattpocock/skills/blob/main/skills/productivity/grilling/SKILL.md). DSH reserves the separate grill-me shortcut for a user invocation. The two rounds here work with or without that shortcut installed. A parent can ask more in chat and propose up to four follow-ups. When none are provided, Chef asks about boundaries and proof. A chat reply alone leaves the dashboard decisions open.

Only the owner dashboard can confirm answers, switch off Grill Me or choose **Bare bones**. Suggestions, elapsed time and a direct start request cannot substitute for confirmation. Revised scope, check definitions, graph, project folder or questions invalidate the old answers. Unrelated time changes preserve them. **Start over** clears the round confirmations. Old approved runs show their earlier scope record as unconfirmed if there was no separate decision.

## Choose the level of autonomy

| Mode | Recovery | Final acceptance |
|---|---|---|
| Supervised | You decide whether to retry a stopped worker or request changes. | Always yours |
| Balanced · default | Chef can extend a progressing attempt, retry an interruption and repair a demonstrated failure within the plan. | Always yours |
| Autonomous | Same bounded recovery as Balanced | **Authorize and start** allows acceptance only when the evidence meets the policy below. Otherwise Chef asks you. |

No mode approves a task because you were away. A review can wait indefinitely. Request retries within a single worker remain subject to the host’s transport settings. Additional attempts and parent responses can incur model charges. No setting authorizes publication, deployment, broader permissions or merging.

## Set the limits

| Setting | Default | Meaning |
|---|---|---|
| Planning and research | 30 min | Each planning or investigation attempt |
| Build | 90 min | Each implementation attempt |
| Checks and review | 45 min | Each functional check, visual check or final reviewer |
| Extension | 30 min | At most once per attempt in Balanced or Autonomous |
| Recovery attempts | 2 | Per interrupted step and up to two repair rounds. The host retry limit can further constrain replacement workers. |
| Active work | 360 min | Shared across the run, including retries and extensions |

Lock a stage estimate to keep it across parent revisions. The owner controls autonomy, the total clock, recovery count and extension. Set extensions or recoveries to zero to disable them individually. The clock counts overlapping workers once. A 20-minute visual review and a 15-minute functional review starting together cost 20 minutes. Idle time between workers and time awaiting an owner decision are excluded. This is elapsed time accounting. Each worker can still consume tokens. Host permission, quota and liveness limits remain active.

Workers are asked to report progress at milestones and about every ten minutes. Chef also logs a checkpoint on the watchdog cycle, including a short source fingerprint for eligible builds and the last worker update. These are recovery notes. Your files remain in the workspace. Recent structured progress with a result, evidence and next action can earn an extension. Silence, a repeated identical update, a blocker or a timer snapshot cannot earn one.

The parent may receive a warning near the deadline and use **chef_recovery** to save a note for that specific worker attempt. It cannot approve work, start a worker or acquire new privileges through that tool.

## When work pauses

- **Step limit reached** means the worker exhausted its time. Review the saved files, add any retry instructions in the task report and retry the original stopped step. Downstream steps wait for that work.
- **Active work limit reached** means the run has used its overall budget. Check what is saved and authorize a fresh plan to continue.
- **Waiting for your review** means the evidence is ready. Inspect the findings and request changes or approve. Read warnings about missing checks before accepting any exception.
- **Unverified visual check** can mean the selected model lacks image input. Check the images yourself or choose a model that can inspect them in a new plan. Passing pixel or browser checks alone cannot establish the appearance of a 3D scene.

## Pause and recover

**Pause** stops scheduling and asks running workers to cancel. Interrupted steps can be requeued after cleanup. A pending decision still needs an answer after you resume. A newer active run or a worker still finishing in the same protected workspace can prevent a restart. Finish that work before resuming.

If a required file is missing at final review, use **Request changes** and name the missing deliverable. The builder and dependent checks must run again. An exception cannot accept a missing required file.

Check the target conversation before retrying an unconfirmed delivery. A host restart can leave the delivery status unknown. Sending it again may start another model turn.

## What counts as evidence

A failed check can cause a repair of the builder and its dependent verification and review steps. Completed upstream work remains in place. The parent cannot waive a check.

Autonomous acceptance requires a completed build with a source fingerprint, model-produced results, passing independent verification, passing final review, passing required visual checks, valid artifacts and no file warnings. Chef rechecks file fingerprints before acceptance. An inconclusive check, an unbound build, changed files or conflicting evidence requires human review. A workflow without a builder or independent verification still needs a person. Structured pass reports are worker claims. The engine can check their structure and detect common contradictions, but it cannot prove that a model accurately described every action.

The optional folder is relative to the approved workspace. It scopes the source fingerprint and does not change sandbox permissions. **Files to verify** takes precedence. The automatic fingerprint covers a bounded set of source files. Include important generated deliverables explicitly when needed.

## Upgrade behavior

New plans use these controls. Existing dispatched tasks retain their original permissions, timeouts and review rules. Refresh an older unstarted draft before starting it. If the DSH browser still shows the previous interface after a plugin update, reload the page and reopen Swarm Chef.

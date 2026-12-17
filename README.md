# Swarm Chef for DeepSeek Harness

**English** · [简体中文](README.zh-CN.md) · [Download v0.4.4](https://github.com/linkbag/dsh-swarm-chef/releases/tag/v0.4.4) · [Learn the 45 skills](docs/learn/README.md) · [Workflow examples](docs/learn/workflows.md) · [Architecture](docs/architecture.md)

Give your DSH parent agent a goal. Review its plan, choose the skills each worker will use, and decide whether the result is ready. **Swarm Chef** adds a dashboard to DSH Web for a solo developer or a small team running agents on one machine.

Chef pairs **[Matt Pocock’s skills](https://github.com/mattpocock/skills)** for scoping, debugging and test-driven development with **[Lauren Tan’s pstack](https://github.com/cursor/plugins/tree/main/pstack)** approach to dividing work and checking the result. Start with the built-in briefs. Attach eligible local DSH skills when you need a specific method.

**New to the skill library?** [Follow an example from scope to review](docs/learn/README.md). Compare [five default and customized workflows](docs/learn/workflows.md), then open any lesson for an example, steps, expected evidence and a common mistake.

![Swarm Chef in DSH Web showing role assignments, tdd on the builder, three accepted steps and the review banner](docs/images/run-en.png)

*The screenshots use a disposable DSH profile and a simulated provider. The demo deliberately leaves checks unverified so you can see what needs attention.*

**[What changed in 0.4.4](docs/audit-0.4.4.md)** · Incomplete reports and conflicting results need attention. Missing required files go back to the builder through **Request changes**. You can pause a run, switch tabs without losing an unsaved answer and check which skills a role can actually load.

## Install in DSH Web

Use an existing [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) installation with the `dsh` command and Node.js **24.22.3 or later**. Tested on macOS with DSH **0.3.0-rc.2**, Node **24.24.0** and pnpm **10.32.1**. Other host versions may expose different plugin APIs.

### Install the prebuilt plugin

1. Finish any active worker requests, then stop your Web host. Download the [plugin archive](https://github.com/linkbag/dsh-swarm-chef/releases/download/v0.4.4/dsh-swarm-chef-0.4.4.tgz) and [checksums](https://github.com/linkbag/dsh-swarm-chef/releases/download/v0.4.4/Swarm-Chef-0.4.4-SHA256.txt) into the same directory. Leave the archive compressed.
2. From that directory, verify the file and add it to the **web** profile. These commands work on macOS.

```sh
grep '  dsh-swarm-chef-0.4.4.tgz$' Swarm-Chef-0.4.4-SHA256.txt | shasum -a 256 -c - &&
  dsh plugin --profile web add ./dsh-swarm-chef-0.4.4.tgz
```

3. Restart DSH Web with your usual command, refresh the page, open a chat and look for **Swarm Chef** beside Chat. Use the globe menu for **Auto**, **English** or **简体中文**. Ask for a report language in the goal itself.
4. Check the workspace, model and permission mode. Live workers use the providers configured in DSH and can incur charges. Start in a disposable project or branch.

For an upgrade, add the new versioned archive and restart the host. To remove Chef, run `dsh plugin --profile web remove dsh-swarm-chef` and restart. Removal keeps run history on disk. Swarm Chef has its own plugin ID, tools and storage and can coexist with [Swarm Orchestrator](https://github.com/linkbag/dsh-swarm-orchestrator). Use one coordinator for a given job.

### Rehearse on a Mac without a live model

Download the [Mac rehearsal kit](https://github.com/linkbag/dsh-swarm-chef/releases/download/v0.4.4/Swarm-Chef-0.4.4-Mac.zip). Extract it and keep the archive beside the `dsh-swarm-chef` folder. Open **Try Swarm Chef.command** inside that folder, or run `zsh "./Try Swarm Chef.command"` there. It uses your installed DSH CLI, a temporary profile and a simulated provider. If discovery fails, set `DSH_CLI` to the absolute path of your installed `@deepseek-ai/dsh/lib/bin.js`.

Keep **Rehearsal · simulated** selected. Send “Hello”, open **Swarm Chef**, choose an example goal and follow the walkthrough below. The simulated workers return sample handoffs without writing a product or running its tests. When finished, press **Control-C** in Terminal to remove the temporary session. Keep the printed local login link private.

## Your first run

### 1. Describe a result you can check

Ask in Chat for a custom plan. For example, try this with an existing app.

> Use Swarm Chef to add offline persistence to my task tracker. Keep keyboard shortcuts working. Have one worker test saving across a reload and another check the mobile layout. Explain each skill choice. Let me review the plan before starting.

The parent can propose dependencies and parallel checks. For a template, enter a goal in **Overview → Draft plan** or type `/chef Fix duplicate exports after a timeout` in chat. Use `/chef status` or `/chef status <runId>` to inspect progress. Each chat holds one open draft. Confirm the workflow matches your goal before launch.

| Workflow | Key handoff | Evidence to ask for |
|---|---|---|
| New software | Define a first user journey → build → try a clean launch | One successful action and one invalid input |
| Existing feature | Map current behavior → extend it → check compatibility | The new path and a nearby existing path |
| Bug fix | Reproduce → fix → replay | The same case failing before and passing after |
| Performance | Measure → change one cause → repeat | Paired measurements with identical output |
| Refactor | Capture behavior → migrate → check callers | Compatibility and a rollback path |
| Investigate only | Inspect → cross-check → report | Sources and open questions in a read-only sandbox |
| Small edit | Edit → independent check | A focused diff and one relevant check |

### 2. Confirm the scope

In **00 · Grill Me**, edit the suggested answer and select **Confirm scope**. Review the follow-up questions and choose **Confirm decisions**. The two rounds are built into Chef and work without an external skill installation. Replies in chat cannot complete these dashboard decisions. A material plan change can reopen them. To skip the interview, turn it off explicitly or choose **Bare bones**.

![The first Grill Me round asks which behavior should change and what must keep working](docs/images/interview-en.png)

### 3. Pick a method for each worker

Open **Overview → Skill library**, select a step, then search by skill, author or purpose in English or Chinese. The primary skill sets the approach. Up to **two supporting skills** add narrower checks. For example, on the builder step, choose `tdd` as primary and ask it to write a failing reload test before changing storage.

![Step 02 with Matt Pocock’s tdd selected as the primary skill and two optional supporting slots](docs/images/tdd-en.png)

**What the library contains.** The [field guide](docs/skills.md) covers **17 Matt Pocock entries**, **10 pstack entries** and **18 other methods**. It includes original summaries and upstream links. Instruction files stay with their authors. The number eligible on your machine depends on your DSH preset.

| When | Methods worth exploring | How to apply them |
|---|---|---|
| Clarify | Matt’s `grill-me`, `grill-with-docs` | Resolve one decision at a time. Record terminology and constraints for the builder. |
| Design and divide | pstack’s `architect`, `poteto-mode`, `swarm`, `arena` | Compare ownership and interface choices. Keep delegation and competing proposals in the parent chat. |
| Reproduce and implement | Matt’s `diagnosing-bugs` and `tdd` | Minimize the failure, pin it to public behavior, implement the smallest fix and refactor. |
| Verify | pstack’s `create-verification-skill` and `maintain-verification-skill` | Define repeatable launch steps, fixtures and visible outcomes. Keep the checks current as the app changes. |
| Review and improve | Matt’s `code-review` and `retro`, pstack’s `correct` | Compare the result to the agreed scope, trace recurring errors and add a test or constraint to prevent repeats. |

**Selectable** entries are available to the worker. **Parent only** methods coordinate agents or integration and stay at the top level. **Reference** entries link to material you can read. To activate a reference, inspect the upstream license and companion files, install a trusted skill directory in DSH, enable it in the active preset and reload Overview. For example, a user-scoped `tdd` installation contains `~/.dsh/skills/tdd/SKILL.md` and its companion files. Retry **Refresh Auto** after installation. Chef rechecks the selected source before dispatch.

<details>
<summary>Explore Lauren Tan’s pstack in the library</summary>

![Search results for pstack, showing the distinction between reference material and parent-only skills](docs/images/pstack.png)

See also [MattSkillsDeck for DSH](https://github.com/FeatherHunter/dsh-mattpocock-skills-deck) and [dsh-pstack](https://github.com/l246804/dsh-pstack). The plugin works independently of both ports.

</details>

### 4. Choose models, limits and review policy

**Roster** saves role defaults. **Auto** honors a saved role model and effort before considering the parent’s suggestion. **Manual** keeps your override across refreshes. **Lock** protects an individual choice until you unlock it. Unlock returns it to Manual. Switch it to Auto to resume recommendations. Check each step’s provider, model, effort and skill assignments before launch. [Model routing](docs/worker-models.md)

| Mode | Recovery and final decision |
|---|---|
| Supervised | You decide how to recover an interrupted step and whether to accept the result. |
| Balanced, the default | Chef can retry within limits, extend active work and request repairs. You decide the final review. |
| Autonomous | **Authorize and start** permits acceptance only when the policy and evidence checks pass. Uncertain results go to you. |

Review the selected project folder and time limits. Choose **Start run** to freeze that revision. Confirm any separate host endorsement in **Board**. Waiting for a human decision has no timeout. See [run controls](docs/run-controls.md) and [parallel workflows](docs/adaptive-workflows.md).

### 5. Check the result

**Overview** shows progress and assigned skills. **Flow** shows what can run together. **Board** lets you pause or retry. Use **Review & decide** on the approval banner. Drag the report divider, use its arrow keys, or select **Expand**. The decision stays above the scrolling report.

Inspect the diff and repeat the important user journey. For the task tracker, create a task using the ordinary controls, reload the page, then edit that same task. Worker reports are claims. **Request changes** with the precise failure to rerun the builder and dependent checks. **Approve** accepts the step. Merging, deploying and publishing require separate decisions.

#### If the files changed after the build

Chef compares a bounded snapshot of eligible source files at review and again on submission. Use **Files to verify** to bind up to eight specific relative paths when those files matter most. Use the project folder setting if the workspace contains several projects.

![The approval panel reports a changed fingerprint, a recent file and a separate exception for unverified checks](docs/images/change-en.png)

- Choose **Recheck files**. Compare the digest prefixes, file count and byte change. Recent names come from timestamps and can miss edits. Inspect the actual diff.
- If you cannot explain a change, **Request changes**. This is also the recovery path for a changed file count, a changed explicitly selected file or an unreadable project. You can also restore the reviewed files and recheck.
- For an automatically scanned project with the same file count, you can inspect the changes, repeat the relevant checks, tick the exception, enter a reason and choose **Accept current files**. Chef records the reason and both digests. A second edit invalidates that decision. The original build and its checks stay in the record.
- An unbound build requires its own explicit confirmation. Failed or unverified checks require a separate reason. An exception never turns a failed check into a pass.

## Troubleshooting and maintenance

| What you see | What to do |
|---|---|
| Wrong or missing run | **This chat** is the default. Switch to **This workspace** to find an earlier run or **All** to look across folders. |
| A builder stopped | Open **Inspect & retry**, inspect partial files and select **Retry interrupted step** on the builder. Dependent checks wait. A retry can cost another model call. |
| The parent missed the result | In the same workspace, choose **Get updates here** or **Send result to this chat** after completion. Delivery records a message. A model reply may take another paid turn. |
| Skills are out of date | **Skill updates** checks upstream weekly while DSH Web runs. Automatic replacement is opt-in per eligible skill. Inspect changes and backups first. [Updates and rollback](docs/updates.md) |
| A board stays out of sync | Wait for the next snapshot, then reload. Use a current tab to make decisions. |

DSH manages credentials, permissions, files and worker sessions. Run events, plans and the roster live under `$DSH_HOME/storages/chef`. Local reports can appear in `.dsh-chef/`. Keep these private. Skill update checks contact public upstream services. See [data flow and limits](docs/architecture.md) and [language settings](docs/languages.md).

## Build from source

```sh
git clone https://github.com/linkbag/dsh-swarm-chef.git
cd dsh-swarm-chef
pnpm install --frozen-lockfile
pnpm typecheck
pnpm build
pnpm verify:build
pnpm test
npm pack --ignore-scripts
```

Install the resulting `.tgz` using the command above. The compiled host and dashboard are built together. To run the isolated DSH exercise with an installed CLI and a complete local `tdd` skill, see [development checks](docs/architecture.md#development-checks) and [validation results](docs/validation.md).

## Credits and license

Independent MIT fork of [linkbag/dsh-swarm-orchestrator](https://github.com/linkbag/dsh-swarm-orchestrator). Thanks to Matt Pocock, Lauren Tan (poteto), the pstack contributors and the other authors in the guide. Each upstream skill retains its own license. [License](LICENSE) · [Attribution and Marked license](NOTICE.md)

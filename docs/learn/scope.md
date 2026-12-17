[简体中文](scope.zh-CN.md) · [Skill school](README.md) · [Workflows](workflows.md) · [Builder methods](methods.md) · [Swarm Chef](../../README.md)

# Decide the scope

[grill-with-docs](scope.md#grill-with-docs) · [grill-me](scope.md#grill-me) · [brainstorming](scope.md#brainstorming) · [triage](scope.md#triage) · [to-spec](scope.md#to-spec) · [to-tickets](scope.md#to-tickets) · [setup-matt-pocock-skills](scope.md#setup-matt-pocock-skills)

## grill-with-docs

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/grill-with-docs/SKILL.md)<br>
Turns open decisions into short rounds of questions with recommended answers. Resolves facts from the repo and records terminology and architecture decisions as you agree.

**[Adapted from upstream](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/domain-modeling/SKILL.md)**<br>
“Account” might mean the customer paying the bill or the person signing in. Make the distinction before designing account deletion.

**How to run it**

1. Bring one ambiguous term, its possible meanings and two places the code uses it. Check the existing glossary first.
2. Ask the owner which meaning applies. Check the answer against a concrete lifecycle event such as deletion.
3. Use the domain-modeling helper to record the agreed term and examples. Write an architecture decision record only for a lasting trade-off.

**Ask for**<br>
A glossary entry with one counterexample and a decision explaining what happens to shared billing records.

**Watch for**<br>
The upstream wrapper needs both grilling and domain-modeling. Get consent before writing project records.

**DSH** · Parent chat only. Keep coordination with the lead.<br>
Continue with [to-spec](scope.md#to-spec) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in grill-with-docs. Try this scenario. “Account” might mean the customer paying the bill or the person signing in. Make the distinction before designing account deletion. Show the steps and this expected result. A glossary entry with one counterexample and a decision explaining what happens to shared billing records. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## grill-me

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/productivity/grill-me/SKILL.md) · [Related source](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/productivity/grilling/SKILL.md)<br>
Challenges an idea by asking the questions whose prerequisites are known, then recomputing the next round from the answers.

**Practice example**<br>
A task owner asks for Restore. Ask whether restored items must keep their original due dates. Ask about expired reminders only after that answer.

**How to run it**

1. Read the brief and code. List the decisions that would change implementation and remove questions the repository already answers.
2. Ask the decisions whose prerequisites are settled. Give a recommendation with its trade-off and wait for the owner.
3. Recompute the remaining questions from the answers. Read back an acceptance example and one exclusion before building.

**Ask for**<br>
A short decision list that resolves reminder behavior, including the expired-date case.

**Watch for**<br>
The original grilling helper can group independent questions. Project Chef usually asks one at a time. A recommendation never counts as consent.

**DSH** · Parent chat only. Keep coordination with the lead.<br>
Continue with [to-spec](scope.md#to-spec) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in grill-me. Try this scenario. A task owner asks for Restore. Ask whether restored items must keep their original due dates. Ask about expired reminders only after that answer. Show the steps and this expected result. A short decision list that resolves reminder behavior, including the expired-date case. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## brainstorming

[Superpowers ↗](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/brainstorming/SKILL.md)<br>
Explores intent, compares approaches and asks you to select or approve a design before implementation.

**[Adapted from upstream](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/brainstorming/SKILL.md#L17-L28)**<br>
An exact request for a cornflower-blue icon can proceed immediately. A request to make a toolbar easier to discover needs design exploration.

**How to run it**

1. Read the current screen and identify the decision the brief leaves open. Match the discussion to the size of the change.
2. Ask what outcome matters and compare a small number of genuinely different approaches using the same constraints.
3. Play back the chosen design, one user journey and a failure state. Confirm material choices before implementation.

**Ask for**<br>
A design brief with a chosen direction and a reason to reject the closest alternative.

**Watch for**<br>
An interview about a fully specified edit wastes time. A vague visual preference alone cannot decide a consequential interaction.

**DSH** · Parent chat only. Keep coordination with the lead.<br>
Continue with [prototype](design.md#prototype) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in brainstorming. Try this scenario. An exact request for a cornflower-blue icon can proceed immediately. A request to make a toolbar easier to discover needs design exploration. Show the steps and this expected result. A design brief with a chosen direction and a reason to reject the closest alternative. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## triage

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/triage/SKILL.md)<br>
Classifies a report, verifies it where possible, flags missing detail and routes it to a human or a prepared agent brief.

**Practice example**<br>
“Export fails” lacks a file type and reproduction. A report with a small CSV, browser version and expected row count may be ready for an agent.

**How to run it**

1. Read the issue, linked changes and tracker states configured for this project. Check whether the issue already has an owner or duplicate.
2. Attempt the smallest safe reproduction. Record inputs, expected output, actual output and any missing information.
3. Propose the next state. Give an agent a bounded brief when the work is specified, or send the unresolved product decision to a person.

**Ask for**<br>
One justified status, one next owner and either a reproduction or a precise request for information.

**Watch for**<br>
Changing tracker labels and posting a reply affect other people. Keep suggestions as drafts until authorized.

**DSH** · Parent chat only. Keep coordination with the lead.<br>
Continue with [diagnosing-bugs](implement.md#diagnosing-bugs) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in triage. Try this scenario. “Export fails” lacks a file type and reproduction. A report with a small CSV, browser version and expected row count may be ready for an agent. Show the steps and this expected result. One justified status, one next owner and either a reproduction or a precise request for information. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## to-spec

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/to-spec/SKILL.md)<br>
Synthesizes a settled conversation into user stories, decisions, tests and exclusions. It assumes the interview is complete.

**[Adapted from upstream](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/to-spec/SKILL.md#L37-L39)**<br>
A mobile banking customer wants to see balances to judge spending. Turn this into a story with observable success and failure cases.

**How to run it**

1. Collect settled decisions and the reason the user cares. Mark anything still undecided and return it to the interview.
2. Write user stories and testable boundaries. Distinguish interface commitments from implementation choices that may change.
3. Add tests, exclusions and external dependencies. Check that each story maps to a visible outcome and review the draft before filing.

**Ask for**<br>
A specification another developer can test without reconstructing the original conversation.

**Watch for**<br>
An unresolved rule about which accounts appear is a product question. Do not hide a guess inside an acceptance test.

**DSH** · Parent chat only. Keep coordination with the lead.<br>
Continue with [to-tickets](scope.md#to-tickets) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in to-spec. Try this scenario. A mobile banking customer wants to see balances to judge spending. Turn this into a story with observable success and failure cases. Show the steps and this expected result. A specification another developer can test without reconstructing the original conversation. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## to-tickets

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/to-tickets/SKILL.md)<br>
Splits a spec into independently demonstrable changes, with explicit dependencies. For broad migrations it can add the new interface, migrate callers and then retire the old one.

**[Adapted from upstream](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/to-tickets/SKILL.md)**<br>
Renaming a column across many packages calls for adding the new form, migrating callers in batches, then retiring the old form.

**How to run it**

1. Start with the approved spec. For ordinary features slice by a user-visible result each ticket can demonstrate.
2. For a wide migration, draw the dependency edges first. Keep old and new interfaces working together while each batch migrates.
3. Give each ticket a check and explicit blockers. Walk through the graph with the owner and publish only the authorized tickets.

**Ask for**<br>
A ticket graph where the removal ticket waits for every migration batch and a compatibility check.

**Watch for**<br>
Splitting a normal feature into separate database, API and screen tickets can leave every ticket impossible to demonstrate alone.

**DSH** · Parent chat only. Keep coordination with the lead.<br>
Continue with [writing-plans](coordinate.md#writing-plans) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in to-tickets. Try this scenario. Renaming a column across many packages calls for adding the new form, migrating callers in batches, then retiring the old form. Show the steps and this expected result. A ticket graph where the removal ticket waits for every migration batch and a compatibility check. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

## setup-matt-pocock-skills

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/setup-matt-pocock-skills/SKILL.md)<br>
Configures tracker, labels, glossary and decision-record conventions for the engineering skills.

**Practice example**<br>
A team uses “Awaiting details” and “Agent ready”. Map those existing labels onto the upstream information-needed and ready-for-agent roles.

**How to run it**

1. Identify the actual tracker, issue templates, existing labels, glossary and location of decision records.
2. Propose a mapping for triage, missing information, agent work, human decisions and declined work. Confirm the team’s vocabulary.
3. With permission, save the conventions where the project expects them. Test the mapping on an existing issue without changing its status.

**Ask for**<br>
A project-specific routing note that tells triage and ticket writing where to read and write.

**Watch for**<br>
Avoid creating parallel label systems or installing every skill as part of routine setup.

**DSH** · Parent chat only. Keep coordination with the lead.<br>
Continue with [triage](scope.md#triage) · [Back to index](README.md)

<details>
<summary>Practice prompt</summary>

> Use a hypothetical example to teach me the method in setup-matt-pocock-skills. Try this scenario. A team uses “Awaiting details” and “Agent ready”. Map those existing labels onto the upstream information-needed and ready-for-agent roles. Show the steps and this expected result. A project-specific routing note that tells triage and ticket writing where to read and write. Keep the exercise in chat. Do not modify files or contact anyone.

</details>

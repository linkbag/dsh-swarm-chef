# Skill updates in Swarm Chef

## First check

In **Swarm Chef → Overview → Skill updates**, review the two dates and the frequency. The same panel is in Swarm Chef settings. Open any row to see the repository, exact commit, changed filenames and available actions. The source link opens the pinned SKILL.md on GitHub. Review companion files there as well. An added or removed filename is a summary of a change. Chef does not show a line-by-line diff.

The initial catalog contains 45 verified public Git manifests from 10 repositories. It includes no downloaded skill bodies. The first automatic refresh is due seven days after that catalog was collected. A missed check runs after DSH Web starts, with a 30-second startup delay. Closing the browser leaves the host timer running. Stopping DSH Web or putting the Mac to sleep pauses it. No login item, LaunchAgent or additional daemon is installed.

Choose **Weekly**, a custom interval from 1 through 30 days, or **Off**. Save to apply the setting. **Check now** also applies eligible per-skill automatic updates, including when scheduled checks are off. To allow checks without changing files, leave automatic updates disabled for each skill. For a process-wide background pause, launch DSH with `DSH_CHEF_NO_BACKGROUND=1`. The rehearsal launcher does this by default.

## Decide which copies to trust

| Situation | What to do |
|---|---|
| Current | The entire local folder matches the last verified upstream manifest. Enable automatic updates only for sources whose future instructions you trust. |
| Update available | Review the file list and pinned revision. Confirm **Update** to replace the clean copy and keep its previous version. |
| Local copies differ | Keep your edits. An unrecognized folder also receives this protection. Compare your copy manually with the linked revision. |
| Missing | Review the license, dependencies and source before installing. An initial install requires confirmation and has no previous version to restore. |
| Reference only | The two Matt Pocock wrappers and gstack's review and qa-only require other components. Follow the original distribution. |
| Blocked or unavailable | Check whether another provider supplies the skill, the local path is unsafe, or a run or draft has reserved it. Retry after resolving the cause. Network failures keep the last known manifest. |

The updater only manages direct folders at `$DSH_HOME/skills/<id>`. These can be shared by other profiles. Avoid updating during unrelated agent work. Chef blocks publication during its own active runs and visible active runs in the original Swarm service on this host. Drafts reserve their primary and supporting skills, even without a lock. It cannot track other DSH processes or other agent products. Reopen the skill picker or refresh DSH after a change if discovery is delayed. A later worker still verifies the approved content digest.

An installed skill may be user-invoked only, require a CLI or be too large for a worker. DSH's effective preset, invocation rules and Chef's 32 KiB instruction limit still apply. Downloads retain upstream invocation flags. Resources are written as private data files without executable bits. The updater does not install dependencies, execute scripts or grant tool permissions. The guide's summaries, workflow recipes, plugin version and source list change with Chef releases.

## Restore

Open the row and confirm **Restore** while the local folder still matches Chef's last replacement. One previous folder is retained at `$DSH_HOME/.swarm-chef-updates/<id>/backup`. Restoring consumes that backup and disables automatic updates for the skill. Later edits block replacement and restore. Keep your own history for older revisions.

## Implementation and privacy

- [sources.ts](../src/updates/sources.ts) fixes the repositories and paths. [release.ts](../src/updates/release.ts) contains the initial manifests and two verified historical fingerprints. No URL, shell command or arbitrary path can be selected in the update request.
- [upstream.ts](../src/updates/upstream.ts) requests the public GitHub commit and tree per repository over HTTPS. A check normally takes 20 unauthenticated GitHub API requests. The service does not transmit prompts, local skill text, model credentials or workspace paths. GitHub can observe the network address and requested sources. Repeated manual checks may trigger rate limits.
- Git trees must be complete and paths unambiguous. Pinned downloads use raw.githubusercontent.com and verify Git object hashes, sizes and the skill name. Hash checks establish which bytes came from the repository. They do not assess the instructions or guarantee the publisher's safety.
- [manager.ts](../src/updates/manager.ts) stores schedule, opt-ins, errors and fingerprints in the Chef storage directory's `updates.json`. Invalid state pauses changes. A partial failure schedules one additional check after six hours, then returns to the configured interval. An individual deferred automatic update can be retried with **Check now**.
- [local.ts](../src/updates/local.ts) checks file identities, size limits and paths, stages writes on the same volume, verifies backup receipts and restores the previous folder if publication fails. Links and special files are rejected. An abrupt process or disk failure may require manual recovery. Preserve the backup directory in that case.
- Owner-only GET and POST requests to `/chef/updates` use the host connection's admission check. Mutations bind to a revision. Apply requests also bind to the expected local status and commit. No update tool is exposed to agents. The browser panel lives in [SkillUpdates.tsx](../client/SkillUpdates.tsx).

See [the catalog](skills.md) and [validation notes](validation.md).

import { createHash } from 'node:crypto'
import { skillDigest } from './skill-digest.js'
import { isAbsolute } from 'node:path'
import { isRoleAttachmentText, isSkillName, ROLE_ATTACHMENT_MAX_BYTES, type RoleSkill, type SkillChoice } from '../domain/role-attachment.js'

// Optional Harness services. Only Harness supplies scope keys. Omitting cwd and
// host keeps workspace and remote skills out of the cross-workspace roster.
interface SkillSummary {
  name: string
  provider: string
  source: string
  invocation: { modelInvocable: boolean; userInvocable: boolean }
  resourceBase?: { kind: string; path?: string; host?: string }
}

export interface HostSkills {
  list(options: { signal?: AbortSignal; scope?: object }): Promise<SkillSummary[]>
  get(name: string, options: { signal: AbortSignal; scope?: object }): Promise<(SkillSummary & { content: string }) | undefined>
}

export interface HostSkillPresets {
  acquireScope?(id?: string): Promise<{ key: object } & AsyncDisposable>
}

interface SkillView {
  presets?: HostSkillPresets
  agentPreset?: string
  parent?: object
}

// The web profile mounts filesystem discovery inside presets. Follow Harness's
// session catalog: borrow the standing preset for cold reads, use the live
// agent as the scope key when a child inherits its parent's exact revision.
async function withSkillScope<T>(view: SkillView, signal: AbortSignal | undefined, read: (scope?: object) => Promise<T>): Promise<T> {
  signal?.throwIfAborted()
  if (!view.presets?.acquireScope) return read() // Older, global-only registries.
  if (view.parent && view.agentPreset === undefined) return read(view.parent)
  const lease = await view.presets.acquireScope(view.agentPreset)
  try {
    signal?.throwIfAborted()
    if (!lease.key) throw new Error('Harness skill scope unavailable')
    return await read(lease.key)
  } finally {
    await lease[Symbol.asyncDispose]()
  }
}

function localSkill(skill: SkillSummary) {
  const base = skill.resourceBase
  if (!isSkillName(skill.name) || skill.invocation?.modelInvocable !== true || skill.invocation.userInvocable !== true
    || !['user-dsh', 'user-agents', 'custom', 'bundled'].includes(skill.source)
    || base?.kind !== 'directory' || base.host !== undefined || typeof base.path !== 'string'
    || !isAbsolute(base.path) || /[\x00-\x1f\x7f]/.test(base.path)) return undefined
  // Bind the location, not the body: edits at this root take effect on the
  // next spawn. No client-provided path is stored, returned or opened.
  const origin = createHash('sha256').update(JSON.stringify([skill.name, skill.provider, skill.source, base.path])).digest('hex')
  return { root: base.path, choice: { name: skill.name, source: skill.source, origin } }
}

export async function registeredSkillNames(registry: HostSkills | undefined, signal: AbortSignal, presets?: HostSkillPresets) {
  if (!registry?.list) throw new Error('Harness skill registry unavailable')
  return withSkillScope({ presets }, signal, async scope => new Set((await registry.list({ scope, signal })).map(item => item.name)))
}

export async function listRoleSkills(registry: HostSkills | undefined, signal?: AbortSignal, view: SkillView = {}): Promise<SkillChoice[]> {
  if (!registry?.list || !registry.get) throw new Error('Harness skill registry unavailable')
  const catalog = await withSkillScope(view, signal, scope => registry.list({ signal, scope }))
  return catalog.map(skill => localSkill(skill)?.choice).filter((item): item is SkillChoice => item !== undefined)
}

export class RoleSkillError extends Error {}

async function resolveRoleSkill(registry: HostSkills | undefined, ref: RoleSkill, signal: AbortSignal, view: SkillView) {
  const unavailable = new RoleSkillError(`Harness skill "${ref.name}" is unavailable or changed location. Refresh the Swarm Chef draft or check the skill in Roster.`)
  if (!registry?.list || !registry.get) throw unavailable
  let skill
  try {
    skill = await withSkillScope(view, signal, async scope => {
      const summary = (await registry.list({ signal, scope })).find(item => item.name === ref.name)
      if (!summary || localSkill(summary)?.choice.origin !== ref.origin) throw unavailable
      signal.throwIfAborted()
      return registry.get(ref.name, { signal, scope })
    })
  } catch {
    signal.throwIfAborted()
    throw unavailable
  }
  signal.throwIfAborted()
  if (skill === undefined || skill.name !== ref.name) throw unavailable
  const loaded = localSkill(skill)
  if (loaded?.choice.origin !== ref.origin) throw unavailable
  if (!isRoleAttachmentText(skill.content)) {
    throw new RoleSkillError(`Harness skill "${ref.name}" needs non-empty UTF-8 instructions of at most ${ROLE_ATTACHMENT_MAX_BYTES / 1024} KiB.`)
  }
  return { root: loaded.root, content: skill.content }
}

async function checkedDigest(ref: RoleSkill, resolved: { root: string; content: string }, signal: AbortSignal): Promise<string> {
  let digest
  try {
    digest = await skillDigest(resolved.root, resolved.content, signal)
  } catch {
    signal.throwIfAborted()
    throw new RoleSkillError(`Cannot verify resources for "${ref.name}". Check for links, unreadable files or bundles over 8 MiB or 256 entries.`)
  }
  if (ref.digest !== undefined && ref.digest !== digest) throw new RoleSkillError(`Approved skill "${ref.name}" or a companion has changed. Review a new plan before continuing.`)
  return digest
}

/** Freeze the actual content from the same preset and registry used by a worker. */
export async function pinRoleSkill(registry: HostSkills | undefined, ref: RoleSkill, signal: AbortSignal, view: SkillView = {}): Promise<RoleSkill> {
  const resolved = await resolveRoleSkill(registry, ref, signal, view)
  return { name: ref.name, origin: ref.origin, digest: await checkedDigest(ref, resolved, signal) }
}

/** Validate frozen content before embedding the exact checked text. Companion
 * files remain on disk and must be read through the child's own permissions. */
export async function loadRoleSkill(registry: HostSkills | undefined, ref: RoleSkill, signal: AbortSignal, view: SkillView = {}): Promise<string> {
  const skill = await resolveRoleSkill(registry, ref, signal, view)
  if (ref.digest !== undefined) await checkedDigest(ref, skill, signal)
  const root = skill.root.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  return [
    `<skill_content name="${ref.name}">`,
    '<skill_resources>',
    `Base directory for this skill: ${root}`,
    'Resolve relative paths in this skill against its base directory. Read referenced files as needed with your permitted tools.',
    '</skill_resources>',
    '<skill_instructions>',
    skill.content,
    '</skill_instructions>',
    '</skill_content>',
  ].join('\n')
}

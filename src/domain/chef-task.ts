import { assertControl } from '../chef/controls.js'
import { createHash } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import { validateDutyTable } from './duty-table.js'
import { assertAllowedKeys, isPlainRecord } from './limits.js'
import { isSkillName } from './role-attachment.js'
import type { RoleConfig, TaskSpec } from './types.js'

type Selection = NonNullable<TaskSpec['chef']>
const digest = /^[a-f0-9]{64}$/

/** Reuse the existing strict role parser. Only task-local selections can pin
 * resource bytes. A role in the global roster remains a reference to a source. */
export function assertChefSelection(value: unknown, roleId: unknown): asserts value is Selection {
  if (!isPlainRecord(value)) throw new Error('Chef task requires an approved selection')
  assertAllowedKeys(value, ['planId', 'revision', 'role', 'helpers', 'rosterDigest', 'kind', 'files', 'check', 'control'], 'Chef selection')
  if(value.control!==undefined)assertControl(value.control)
  if (typeof value.planId !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/.test(value.planId)
    || !Number.isSafeInteger(value.revision) || (value.revision as number) < 1) throw new Error('Invalid Chef plan identity')
  if (value.kind !== undefined && (typeof value.kind !== 'string' || !/^[a-z][a-z0-9_-]{0,63}$/.test(value.kind))) throw new Error('Invalid Chef step kind')
  if (value.check !== undefined && (typeof value.check !== 'string' || value.check.length > 4096 || value.check.includes('\0'))) throw new Error('Invalid Chef check')
  if (value.files !== undefined && (!Array.isArray(value.files) || value.files.length > 8 || value.files.some(file =>
    typeof file !== 'string' || file.length > 512 || /[\x00-\x1f\\:]/.test(file)
    || file.split('/').some(part => !part.trim() || ['.', '..', '.git'].includes(part))))) throw new Error('Invalid Chef evidence paths')
  if (value.rosterDigest !== undefined && (typeof value.rosterDigest !== 'string' || !digest.test(value.rosterDigest))) throw new Error('Invalid roster fingerprint')
  if (typeof roleId !== 'string' || !isPlainRecord(value.role) || value.role.id !== roleId) throw new Error('Chef role differs from assignment')
  const role = value.role
  const refs = new Set<string>()
  function validateRef(ref: unknown): void {
    if (!isPlainRecord(ref)) throw new Error('Invalid Chef skill')
    assertAllowedKeys(ref, ['name', 'origin', 'digest'], 'Chef skill')
    if (!isSkillName(ref.name) || refs.has(ref.name) || typeof ref.origin !== 'string' || !digest.test(ref.origin)
      || typeof ref.digest !== 'string' || !digest.test(ref.digest)) throw new Error('Chef skills must be unique and content-pinned')
    refs.add(ref.name)
  }
  const approved = { ...role }
  if (role.skill !== undefined) {
    validateRef(role.skill)
    delete approved.skill
  }
  if (!Array.isArray(value.helpers) || value.helpers.length > 2) throw new Error('A Chef task supports at most two helpers')
  for (const ref of value.helpers) validateRef(ref)
  const parsed = validateDutyTable({ version: 1, updatedAt: 0, roles: { [roleId]: approved } }).roles[roleId]
  if (!parsed.provider?.trim() || !parsed.model?.trim() || parsed.fallbacks.length || parsed.effortFallbacks?.length) {
    throw new Error('Chef requires one exact provider/model without fallback')
  }
}

// When checking a running or resumed plan, compare the *effective* role.
// Defaults for the route, effort and skill are never read by a pinned worker.
// New role fields are protected by default, even on pre-upgrade runs.
function fixedFields(role: RoleConfig) {
  const { provider, model, reasoningEffort, fallbacks, effortFallbacks, skill, ...fixed } = role
  return fixed
}
export function stampRoster(selection: Selection, roster: RoleConfig | undefined, executing = false): Selection {
  if (!roster) throw new Error('Approved role is missing from the roster')
  const rosterDigest = createHash('sha256').update(JSON.stringify(roster)).digest('hex')
  if (selection.rosterDigest !== undefined && selection.rosterDigest !== rosterDigest) {
    if (!executing || !isDeepStrictEqual(fixedFields(roster), fixedFields(selection.role)))
      throw new Error('Approved roster role changed. Review the plan again.')
  }
  const frozen = selection.role
  if (roster.id !== frozen.id || frozen.agentPreset !== roster.agentPreset || !isDeepStrictEqual(frozen.toolFilter, roster.toolFilter)) {
    throw new Error('Chef cannot override the role preset or tool restrictions')
  }
  // Only the selected skill, model and effort may differ from the roster.
  for (const key of ['label', 'description', 'persona', 'maxTokens', 'maxConcurrent', 'spawnTimeoutSeconds', 'attachment'] as const) {
    if (!isDeepStrictEqual(roster[key], frozen[key])) throw new Error('Chef cannot override role ' + key)
  }
  return executing ? selection : { ...selection, rosterDigest }
}

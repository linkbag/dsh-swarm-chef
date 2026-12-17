import { randomUUID } from 'node:crypto'
import { lstatSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { PlanConflict } from '../chef/desk.js'
import { isPlainRecord, assertAllowedKeys } from '../domain/limits.js'
import { manifest, applySkill, inspectSkill, rollbackSkill } from './local.js'
import { release, releaseTime, history } from './release.js'
import { sources } from './sources.js'
import { checkUpstream, downloadSkill, digest as fingerprint } from './upstream.js'
import type { FileRef, LocalInfo, Remote, Source, UpdateItem, UpdateRequest, UpdateState } from './types.js'

const day = 86_400_000
const hex = /^[a-f0-9]{40}$/
const stamp = (n: unknown) => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0
const interval = (n: unknown) => stamp(n) && Number(n) <= 30
const stale = () => new PlanConflict('Skill settings or files changed. Reload before confirming.')
const sourceUrl = (s: Source, commit: string) => 'https://github.com/' + s.repo + '/blob/' + commit + '/' + s.path
type Protection = string | Set<string>
type RecordEntry = {
  remote: Remote; checkedAt: number; auto: boolean
  baseline?: string; error?: string; notice?: string
}
type Store = { schema: 1; revision: number; intervalDays: number; lastCheck: number; retry?: boolean; entries: Record<string, RecordEntry> }
interface Options {
  home?: string
  check?: typeof checkUpstream
  download?: typeof downloadSkill
  registered?: (signal: AbortSignal) => Promise<Set<string>>
}
function defaults(): Store {
  return { schema: 1, revision: 0, intervalDays: 7, lastCheck: releaseTime,
    entries: Object.fromEntries(release.map(remote => [remote.id, { remote, auto: false, checkedAt: releaseTime }])) }
}
function validate(store: Store) {
  if (store.schema !== 1 || !stamp(store.revision) || !interval(store.intervalDays) || !stamp(store.lastCheck) ||
      (store.retry !== undefined && typeof store.retry !== 'boolean') ||
      !isPlainRecord(store.entries) || Object.keys(store.entries).length !== sources.length) throw stale()
  for (const s of sources) {
    const e = store.entries[s.id]
    const r = e.remote
    if (typeof e.auto !== 'boolean' || !stamp(e.checkedAt) || r.id !== s.id ||
      typeof r.commit !== 'string' || !hex.test(r.commit) || r.url !== sourceUrl(s, r.commit) ||
      (e.auto && !e.baseline) ||
      (e.baseline !== undefined && (typeof e.baseline !== 'string' || !/^[a-f0-9]{64}$/.test(e.baseline))) ||
      [r.referenceReason, e.error, e.notice].some(v => v !== undefined && typeof v !== 'string')) throw stale()
    try { manifest(r.files) } catch { throw stale() }
  }
}
function parse(body: unknown): UpdateRequest {
  if (!isPlainRecord(body) || !stamp(body.revision)) throw stale()
  const { action, enabled, commit, expected, intervalDays } = body
  const keys = ['action', 'revision']
  switch (action) {
    case 'check': break
    case 'schedule':
      if (!interval(intervalDays)) throw new Error('Choose 1–30 days or 0 to turn checks off.')
      keys.push('intervalDays')
      break
    case 'auto':
    case 'apply':
    case 'rollback':
      if (!sources.some(s => s.id === body.id)) throw new Error('Unknown skill.')
      keys.push('id')
      if (action === 'auto') {
        if (typeof enabled !== 'boolean') throw new Error('Choose whether to enable automatic updates.')
        keys.push('enabled')
      }
      if (action === 'apply') {
        if (expected !== 'missing' && expected !== 'update') throw stale()
        keys.push('expected')
      }
      if (action === 'apply' || enabled === true) {
        if (typeof commit !== 'string' || !hex.test(commit)) throw stale()
        keys.push('commit')
      }
      break
    default: throw new Error('Unknown update action.')
  }
  assertAllowedKeys(body, keys, 'skill update')
  return body as unknown as UpdateRequest
}
function diff(before: FileRef[], after: FileRef[]) {
  const old = new Map(before.map(f => [f.path, f.sha]))
  const paths: string[] = []
  for (const f of after) {
    if (!old.has(f.path)) paths.push('+ ' + f.path)
    else if (old.get(f.path) !== f.sha) paths.push('~ ' + f.path)
    old.delete(f.path)
  }
  for (const path of old.keys()) paths.push('- ' + path)
  return paths
}
function known(id: string, files: FileRef[], e: RecordEntry): boolean {
  const digest = fingerprint(files)
  return digest === e.baseline || digest === history[id]?.digest ||
    digest === fingerprint(e.remote.files) || digest === fingerprint(release.find(r => r.id === id)!.files)
}
function protection(id: string, protectedSkills: Protection) {
  return typeof protectedSkills === 'string' ? protectedSkills :
    protectedSkills.has(id) ? 'A draft uses this skill. Finish or discard that draft first.' : undefined
}
function describe(s: Source, entry: RecordEntry, local: LocalInfo, protectedSkills: Protection, registered: Set<string> | undefined): UpdateItem {
  const { remote, checkedAt, auto } = entry
  const { files, problem } = local
  let message = entry.notice
  let status: UpdateItem['status']
  const reference = remote.referenceReason || (s.referenceOnly && 'Use the full upstream distribution.')
  const changed = files && !problem ? diff(files, remote.files) : []
  const busy = protection(s.id, protectedSkills)
  if (reference) { status = 'reference'; message = reference }
  else if (problem) { status = 'blocked'; message = problem }
  else if (entry.error) { status = 'unknown'; message = entry.error }
  else if (!files && (!registered || registered.has(s.id))) {
    status = 'blocked'
    message = registered ? 'Already provided elsewhere in DSH. Manage it at its original source.' : 'Could not check for an existing DSH skill.'
  } else if (!files) status = 'missing'
  else if (!changed.length) status = 'current'
  else if (known(s.id, files, entry)) status = 'update'
  else status = 'changed'
  const reversible = Boolean(local.backup && !reference && !problem && files && known(s.id, files, entry))
  if (busy && (status === 'update' || status === 'missing' || reversible)) message = busy
  return { id: s.id, repo: s.repo, url: remote.url, checkedAt, commit: remote.commit, status, auto, message,
    changed: status === 'missing' ? diff([], remote.files) : changed, canAuto: status === 'current', canApply: !busy && (status === 'update' || status === 'missing'),
    canRollback: !busy && reversible }
}

export class SkillUpdates {
  private readonly home: string
  private readonly path: string
  private store = defaults()
  private readonly lifetime = new AbortController()
  private timer?: NodeJS.Timeout
  private scheduled = false
  private busy = false
  private invalid = false
  private retryAfter = 0

  constructor(private root: string, private protect: () => Protection, private options: Options = {}) {
    this.home = resolve(options.home || (process.env.DSH_HOME?.trim() ? process.env.DSH_HOME : join(homedir(), '.dsh')))
    this.path = join(root, 'updates.json')
    try {
      const info = lstatSync(this.path, { throwIfNoEntry: false })
      if (!info) return
      if (!info.isFile() || info.size > 8 * 1024 * 1024 || info.nlink !== 1) throw stale()
      const saved = JSON.parse(readFileSync(this.path, 'utf8'))
      validate(saved)
      this.store = saved
    } catch { this.invalid = true }
  }

  private save(next: Store) {
    next.revision = this.store.revision + 1
    validate(next)
    const temp = this.path + '.' + randomUUID()
    try {
      mkdirSync(this.root, { recursive: true, mode: 0o700 })
      writeFileSync(temp, JSON.stringify(next), { flag: 'wx', mode: 0o600, flush: true })
      renameSync(temp, this.path)
      this.store = next
    } catch {
      this.invalid = true
      rmSync(temp, { force: true })
      throw new Error('Could not save skill settings. Background changes are paused until DSH restarts.')
    }
  }
  private due() {
    if (this.invalid || !this.store.intervalDays || process.env.DSH_CHEF_NO_BACKGROUND === '1') return
    const failed = this.store.retry === true
    return Math.max(this.retryAfter, this.store.lastCheck + (failed ? day / 4 : this.store.intervalDays * day))
  }
  start() {
    this.scheduled = true
    this.arm()
    return () => {
      this.scheduled = false
      this.lifetime.abort()
      clearTimeout(this.timer)
    }
  }
  private arm() {
    clearTimeout(this.timer)
    const due = this.due()
    if (!this.scheduled || !due || this.busy) return
    this.timer = setTimeout(async () => {
      if (this.lifetime.signal.aborted || this.busy) return
      if ((this.due() ?? Infinity) > Date.now()) return this.arm()
      try { await this.mutate({ action: 'check', revision: this.store.revision }) }
      catch { this.retryAfter = Date.now() + day / 4; this.arm() }
    }, Math.min(day, Math.max(30_000, due - Date.now())))
    this.timer.unref?.()
  }
  private async registry(signal: AbortSignal) {
    if (!this.options.registered) return new Set<string>()
    try { return await this.options.registered(signal) } catch { return undefined }
  }
  async read(): Promise<UpdateState> {
    if (this.invalid) return { revision: this.store.revision, intervalDays: 0, checking: false, items: [],
      notices: ['Update storage could not be verified. Checks and changes are paused. Inspect updates.json before restarting DSH.'] }
    const registered = await this.registry(this.lifetime.signal)
    const protectedSkills = this.protect()
    const { revision, intervalDays, lastCheck, entries } = this.store
    const items = await Promise.all(sources.map(async s =>
      describe(s, entries[s.id], await inspectSkill(this.home, s.id), protectedSkills, registered)))
    const notices: string[] = []
    if (process.env.DSH_CHEF_NO_BACKGROUND === '1') notices.push('Background checks are disabled for this DSH process.')
    if (lastCheck === releaseTime) notices.push('Showing the verified catalog bundled with this release. Check now to refresh it.')
    if (Object.values(entries).some(e => e.error)) notices.push('Some sources could not be checked. Their last verified versions were retained.')
    return { revision, intervalDays, lastCheck: lastCheck === releaseTime ? undefined : lastCheck, nextCheck: this.due(), checking: this.busy, items, notices }
  }
  async mutate(input: unknown, authorize: () => void = () => {}, peer?: AbortSignal) {
    authorize()
    const req = parse(input)
    if (this.invalid || this.busy || this.store.revision !== req.revision) throw stale()
    const signal = AbortSignal.any([this.lifetime.signal, AbortSignal.timeout(120_000), ...(peer ? [peer] : [])])
    const guard = () => { authorize(); signal.throwIfAborted() }
    guard()
    this.busy = true
    clearTimeout(this.timer)
    try {
      const next = structuredClone(this.store)
      if (req.action === 'check') await this.refresh(next, signal, guard)
      else if (req.action === 'schedule') {
        next.intervalDays = req.intervalDays!
        guard()
        this.save(next)
      } else {
        const s = sources.find(s => s.id === req.id)!
        const entry = next.entries[s.id]
        if (req.action === 'auto' && !req.enabled) entry.auto = false
        else {
          if (req.action !== 'rollback' && req.commit !== entry.remote.commit) throw stale()
          await this.change(s, entry, req, signal, guard)
        }
        this.save(next)
      }
    } finally { this.busy = false; this.arm() }
    return this.read()
  }
  private async change(s: Source, e: RecordEntry, req: UpdateRequest, signal: AbortSignal, guard: () => void, automatic = false) {
    const local = await inspectSkill(this.home, s.id)
    const registered = local.files ? new Set<string>() : await this.registry(signal)
    const view = describe(s, e, local, this.protect(), registered)
    guard()
    if (req.action === 'auto') {
      if (!view.canAuto) throw stale()
      e.baseline = fingerprint(local.files!)
      e.auto = true
      return
    }
    const publish = () => {
      guard()
      if (protection(s.id, this.protect())) throw stale()
    }
    if (req.action === 'rollback') {
      if (!view.canRollback) throw stale()
      await rollbackSkill(this.home, s.id, local.files!, publish)
      e.auto = false
      const restored = await inspectSkill(this.home, s.id)
      e.baseline = restored.files ? fingerprint(restored.files) : undefined
      e.notice = 'Restored the previous copy. Automatic updates are off.'
    } else {
      if (!view.canApply || view.status !== req.expected) throw stale()
      if (e.auto && (!local.files || e.baseline !== fingerprint(local.files))) {
        if (automatic) throw stale()
        e.auto = false
      }
      const bytes = await (this.options.download ?? downloadSkill)(e.remote, signal)
      if (!local.files) {
        const current = await this.registry(signal)
        if (!current || current.has(s.id)) throw stale()
      }
      await applySkill(this.home, s.id, local.files, e.remote.files, bytes, publish)
      e.baseline = fingerprint(e.remote.files)
      e.notice = local.files ? 'Updated to ' + e.remote.commit.slice(0, 9) + '. Previous copy saved.' : 'Installed in the DSH user skills folder.'
    }
  }
  private async refresh(next: Store, signal: AbortSignal, guard: () => void) {
    const results = await (this.options.check ?? checkUpstream)(signal)
    next.lastCheck = Date.now()
    const automatic: Source[] = []
    for (const s of sources) {
      const entry = next.entries[s.id]
      const result = results.find(r => r.id === s.id)
      if (!result || 'error' in result) {
        entry.error = result?.error || 'No verified result from this repository.'
        continue
      }
      const { files } = await inspectSkill(this.home, s.id)
      if (files && !entry.auto && known(s.id, files, entry)) entry.baseline = fingerprint(files)
      entry.remote = result
      entry.checkedAt = next.lastCheck
      delete entry.error
      if (entry.auto && files && entry.baseline === fingerprint(files) && diff(files, result.files).length) automatic.push(s)
    }
    guard()
    this.retryAfter = 0
    // One short retry per interval. A removed source should not turn a
    // weekly schedule into an indefinite series of six-hour requests.
    next.retry = !this.store.retry && Object.values(next.entries).some(e => e.error)
    this.save(next)
    // Commit each skill separately. A bad repository cannot block the rest.
    for (const s of automatic) {
      const updated = structuredClone(this.store)
      const entry = updated.entries[s.id]
      try {
        await this.change(s, entry, { action: 'apply', revision: updated.revision, expected: 'update' }, signal, guard, true)
      } catch {
        guard()
        entry.notice = 'Automatic update deferred. Check your active drafts and local files, then check again.'
      }
      this.save(updated)
    }
  }
}

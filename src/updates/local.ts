import { createHash } from 'node:crypto'
import {
  closeSync, constants, fstatSync, lstatSync, mkdirSync, mkdtempSync, opendirSync, openSync,
  readSync, realpathSync, renameSync, rmSync, writeFileSync, type Stats,
} from 'node:fs'
import { dirname, isAbsolute, join, resolve } from 'node:path'
import { isSkillName } from '../domain/role-attachment.js'
import { StoreOwnership } from '../domain/store-ownership.js'
import { sources, validPath } from './sources.js'
import type { FileRef, LocalInfo } from './types.js'

const MAX_ENTRIES = 256
const MAX_BYTES = 8 * 1024 * 1024
const MAX_INSTRUCTIONS = 256 * 1024
const hash = (bytes: Buffer) => createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex')
const digest = (files: FileRef[] | null) => createHash('sha256').update(JSON.stringify(files)).digest('hex')
const stat = (path: string) => lstatSync(path, { throwIfNoEntry: false })
const same = (a: Stats, b: Stats) => a.dev === b.dev && a.ino === b.ino

/** Normalize the two sides independently. The caller never gets to provide
 * absolute paths, alternative roots, aliases or duplicate entries. */
export function manifest(input: FileRef[]): FileRef[] {
  if (!Array.isArray(input) || !input.length || input.length > MAX_ENTRIES) throw new Error('Invalid bundle size')
  const names = new Map<string, string>()
  let remaining = MAX_BYTES
  const files = input.map(({ path, sha, size }) => {
    if (typeof path !== 'string' || !validPath(path) || path.toLowerCase().endsWith('/skill.md') || typeof sha !== 'string' || !/^[a-f0-9]{40}$/.test(sha)
      || !Number.isSafeInteger(size) || size < 0 || size > remaining) throw new Error('Invalid or oversized skill file')
    remaining -= size
    const parts = path.split('/')
    for (let i = 1; i <= parts.length; i++) {
      const key = parts.slice(0, i).join('/')
      const label = key + (i === parts.length ? '' : '/')
      const old = names.get(key.toLowerCase())
      if (old && (old !== label || i === parts.length)) throw new Error('Conflicting paths in skill bundle')
      names.set(key.toLowerCase(), label)
    }
    return { path, sha, size }
  })
  const main = files.find(f => f.path === 'SKILL.md')
  if (!main?.size || main.size > MAX_INSTRUCTIONS || names.size > MAX_ENTRIES) throw new Error('Missing or unsupported SKILL.md or too many resources')
  return files.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)
}

function directory(path: string, expected?: Stats): Stats {
  const entry = stat(path)
  if (!entry?.isDirectory() || realpathSync.native(path) !== path || expected && !same(expected, entry)) {
    throw new Error('Unsafe or changed directory. Symlinks and aliases are unsupported.')
  }
  return entry
}

function childDirectory(path: string, create: boolean): void {
  if (!stat(path)) {
    if (!create) return
    mkdirSync(path, { mode: 0o700 })
  }
  directory(path)
}

function locations(home: string, id: string, write: boolean) {
  const source = sources.find(s => s.id === id)
  if (!isSkillName(id) || !source || write && source.referenceOnly) throw new Error('Unknown or non-installable skill')
  if (!isAbsolute(home) || !stat(resolve(home))?.isDirectory()) throw new Error('Choose a local, non-linked Harness home')
  // macOS temporary homes frequently have the system /var -> /private/var alias.
  const base = realpathSync.native(resolve(home))
  const skills = join(base, 'skills')
  const work = join(base, '.swarm-chef-updates')
  const root = join(work, id)
  for (const path of [skills, work, root]) childDirectory(path, write)
  const live = join(skills, id)
  if (stat(live)) directory(live)
  return { base, skills, work, root, live, backup: join(root, 'backup') }
}

/** Read only bounded regular files. Check identity at open and after reading,
 * including hard links added during inspection. */
function read(path: string, limit: number): Buffer {
  const before = stat(path)
  if (!before?.isFile() || before.nlink !== 1 || before.size > limit || realpathSync.native(path) !== path) {
    throw new Error('Skill contains links, special files, aliases or oversized entries')
  }
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  try {
    const check = (after: Stats) => {
      if (!after.isFile() || !same(before, after) || after.nlink !== 1 || after.size !== before.size
        || after.ctimeMs !== before.ctimeMs || after.mtimeMs !== before.mtimeMs) throw new Error('Skill changed during inspection')
    }
    check(fstatSync(fd))
    const contents = Buffer.alloc(before.size)
    let pos = 0
    while (pos < contents.length) {
      const n = readSync(fd, contents, pos, contents.length - pos, pos)
      if (!n) throw new Error('Short skill resource read')
      pos += n
    }
    check(fstatSync(fd))
    check(lstatSync(path))
    return contents
  } finally { closeSync(fd) }
}

function ignoreFinderMetadata(dir: string, name: string): boolean {
  if (name !== '.DS_Store') return false
  const info = lstatSync(join(dir, name))
  if (!info.isFile() || info.nlink !== 1) throw new Error('Unsafe Finder metadata')
  return true
}

function scan(root: string): FileRef[] | null {
  if (!stat(root)) return null
  let remaining = MAX_BYTES
  let count = 0
  const files: FileRef[] = []
  function visit(dir: string, prefix: string): void {
    const before = directory(dir)
    const current = files.length
    const handle = opendirSync(dir)
    try {
      for (let item = handle.readSync(); item; item = handle.readSync()) {
        if (ignoreFinderMetadata(dir, item.name)) continue
        if (++count > MAX_ENTRIES) throw new Error('Too many skill resources')
        const path = prefix + item.name
        const absolute = join(dir, item.name)
        if (!validPath(path)) throw new Error('Unexpected local skill path')
        if (item.isDirectory()) {
          visit(absolute, path + '/')
        } else {
          const bytes = read(absolute, remaining)
          remaining -= bytes.length
          files.push({ path, sha: hash(bytes), size: bytes.length })
        }
      }
    } finally { handle.closeSync() }
    if (files.length === current) throw new Error('Empty skill directory or unexpected empty folder')
    if (directory(dir, before).ctimeMs !== before.ctimeMs) throw new Error('Skill directory changed during inspection')
  }
  visit(root, '')
  return manifest(files)
}

function checkTree(path: string, files: FileRef[] | null): void {
  if (digest(scan(path)) !== digest(files)) throw new Error('Local files changed. Check again before applying.')
}

function previous(backup: string, id: string) {
  if (!stat(backup)) return undefined
  directory(backup)
  const handle = opendirSync(backup)
  try {
    for (let item = handle.readSync(); item; item = handle.readSync()) {
      if (ignoreFinderMetadata(backup, item.name)) continue
      if (!['bundle', 'receipt.json'].includes(item.name)) throw new Error('Unexpected backup contents')
    }
  } finally { handle.closeSync() }
  let record
  try { record = JSON.parse(read(join(backup, 'receipt.json'), 1024).toString('utf8')) }
  catch { throw new Error('Invalid or unreadable backup receipt') }
  const files = scan(join(backup, 'bundle'))
  if (record?.version !== 1 || record.id !== id || !files || digest(files) !== record.before
    || typeof record.after !== 'string' || !/^[0-9a-f]{64}$/.test(record.after)) throw new Error('Backup changed or invalid')
  return { files, after: record.after as string }
}

export async function inspectSkill(home: string, id: string): Promise<LocalInfo> {
  try {
    const { live, backup, root } = locations(home, id, false)
    if (stat(join(root, 'write.owner'))) throw new Error('A skill update is running or was interrupted. Check its private update folder before retrying.')
    const files = scan(live)
    return { files, backup: files !== null && previous(backup, id)?.after === digest(files) }
  } catch (error) {
    return { files: null, backup: false, problem: error instanceof Error && !('code' in error) ? error.message : 'Unable to inspect local skill safely' }
  }
}

function stage(path: string, files: FileRef[], contents: Map<string, Buffer>) {
  if (contents.size !== files.length) throw new Error('Download does not match the expected manifest')
  mkdirSync(path, { mode: 0o700 })
  for (const f of files) {
    const bytes = contents.get(f.path)
    if (!Buffer.isBuffer(bytes) || bytes.length !== f.size || hash(bytes) !== f.sha) throw new Error('Download failed Git blob verification')
    const target = join(path, f.path)
    mkdirSync(dirname(target), { recursive: true, mode: 0o700 })
    writeFileSync(target, bytes, { flag: 'wx', mode: 0o600, flush: true })
  }
  checkTree(path, files)
}

/** The caller has already checked the policy and fetched immutable blobs.
 * Keep this critical section synchronous and entirely on one volume. POSIX
 * renames publish complete directories, with a brief gap during replacement.
 * An interrupted process leaves its owner marker and originals for recovery. */
function swap(home: string, id: string, expected: FileRef[] | null, replacement: { files: FileRef[]; contents: Map<string, Buffer> } | undefined, guard?: () => void): void {
  const { base, skills, work, root, live, backup } = locations(home, id, true)
  const parents = [base, skills, work, root].map(path => ({ path, info: directory(path) }))
  if (directory(root).dev !== directory(skills).dev) throw new Error('Updates require skills and backups on one volume')
  const lock = StoreOwnership.acquire(join(root, 'write'))
  let preserve = false
  let temp: string | undefined
  const undo: Array<() => void> = []
  const assertParents = () => {
    for (const { path, info } of parents) directory(path, info)
    lock.assertHeld()
  }
  // Never overwrite a concurrently-created destination on restoration.
  const move = (from: string, to: string) => {
    assertParents()
    const original = directory(from)
    directory(dirname(to))
    if (stat(to)) throw new Error('Unexpected destination during skill update')
    renameSync(from, to)
    undo.push(() => {
      assertParents()
      directory(to, original)
      directory(dirname(from))
      if (stat(from)) throw new Error('Cannot restore over a new directory')
      renameSync(to, from)
    })
  }
  try {
    assertParents()
    checkTree(live, expected)
    const prior = previous(backup, id)
    if (!replacement && (!expected || !prior || prior.after !== digest(expected))) throw new Error('No matching rollback is available after local edits')
    temp = mkdtempSync(join(root, 'stage-'))
    parents.push({ path: temp, info: directory(temp) })
    const incoming = replacement ? join(temp, 'incoming') : join(backup, 'bundle')
    const next = replacement?.files ?? prior!.files
    const outgoing = join(temp, 'outgoing')
    if (replacement) stage(incoming, next, replacement.contents)
    if (expected) {
      mkdirSync(outgoing, { mode: 0o700 })
      if (replacement) writeFileSync(join(outgoing, 'receipt.json'), JSON.stringify({
        version: 1, id, before: digest(expected), after: digest(next),
      }), { flag: 'wx', mode: 0o600, flush: true })
      checkTree(live, expected)
      move(live, join(outgoing, 'bundle'))
    }
    guard?.()
    assertParents()
    if (expected) checkTree(join(outgoing, 'bundle'), expected)
    if (prior) {
      const checked = previous(backup, id)
      if (!checked || checked.after !== prior.after || digest(checked.files) !== digest(prior.files)) throw new Error('Backup changed during update')
    }
    checkTree(incoming, next)
    move(incoming, live)
    checkTree(live, next)
    if (prior) move(backup, join(temp, 'consumed'))
    if (replacement && expected) {
      move(outgoing, backup)
      if (previous(backup, id)?.after !== digest(next)) throw new Error('Backup verification failed')
    }
    checkTree(live, next)
  } catch (error) {
    const failures: unknown[] = []
    for (const restore of undo.reverse()) {
      try { restore() } catch (e) { failures.push(e) }
    }
    if (failures.length) {
      preserve = true
      throw new AggregateError([error, ...failures], 'The directory changed during restoration. Original files retained in the private update area for manual recovery.')
    }
    throw error
  } finally {
    // Never discard a potentially stranded original. In this case retain the
    // exclusive marker too, so unattended updates cannot restart mid-recovery.
    if (!preserve) {
      assertParents()
      try { if (temp) rmSync(temp, { recursive: true }) }
      finally { lock.close() }
    }
  }
}

export async function applySkill(home: string, id: string, expected: FileRef[] | null, next: FileRef[], contents: Map<string, Buffer>, guard?: () => void): Promise<void> {
  swap(home, id, expected === null ? null : manifest(expected), { files: manifest(next), contents }, guard)
}

export async function rollbackSkill(home: string, id: string, expected: FileRef[], guard?: () => void): Promise<void> {
  swap(home, id, manifest(expected), undefined, guard)
}

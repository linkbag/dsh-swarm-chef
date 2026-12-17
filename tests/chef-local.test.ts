import { createHash } from 'node:crypto'
import { linkSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { applySkill, inspectSkill, rollbackSkill } from '../src/updates/local.js'
import type { FileRef } from '../src/updates/types.js'

function bundle(version: string, extras: Record<string, string> = {}) {
  const contents = new Map<string, Buffer>()
  const files: FileRef[] = []
  for (const [path, body] of Object.entries({ 'SKILL.md': '---\nname: tdd\n---\n' + version, ...extras })) {
    const bytes = Buffer.from(body)
    contents.set(path, bytes)
    files.push({ path, size: bytes.length, sha: createHash('sha1').update('blob ' + bytes.length + '\x00').update(bytes).digest('hex') })
  }
  return { files, contents }
}

const one = bundle('one', { 'references/tests.md': 'Green ✔', 'test.txt': 'test content\n' })
const two = bundle('two', { 'helper.md': 'How to check', 'notes.md': '' })
const three = bundle('three')
let home: string, live: string, privateRoot: string

beforeEach(() => {
  home = mkdtempSync(join(tmpdir(), 'chef-local-'))
  live = join(home, 'skills', 'tdd')
  privateRoot = join(home, '.swarm-chef-updates', 'tdd')
})
afterEach(() => rmSync(home, { recursive: true, force: true }))

const apply = (expected: FileRef[] | null, next: typeof one, guard?: () => void) =>
  applySkill(home, 'tdd', expected, next.files, next.contents, guard)
const inspect = () => inspectSkill(home, 'tdd')

describe('isolated local skill updates', () => {
  it('inspects without creating files, installs exact bytes and never offers rollback to missing', async () => {
    expect(await inspect()).toEqual({ files: null, backup: false })
    expect(readdirSync(home)).toEqual([])
    await apply(null, one)
    // A known Git blob hash for "test content\n".
    expect(one.files[2].sha).toBe('d670460b4b4aece5915caf5c68d12f560a9fe3e4')
    expect(await inspect()).toEqual({ files: one.files, backup: false })
    expect(readFileSync(join(live, 'references', 'tests.md'), 'utf8')).toBe('Green ✔')
    expect(readdirSync(join(home, 'skills'))).toEqual(['tdd'])
    await expect(rollbackSkill(home, 'tdd', one.files)).rejects.toThrow(/rollback/i)
    await expect(apply(null, two)).rejects.toThrow(/changed/)
    expect((await inspect()).files).toEqual(one.files)
  })

  it('preserves only the last backup and offers one verified rollback', async () => {
    await apply(null, one)
    writeFileSync(join(live, '.DS_Store'), 'Finder metadata')
    expect((await inspect()).files).toEqual(one.files)
    await apply([...one.files].reverse(), two)
    expect(await inspect()).toEqual({ files: two.files, backup: true })
    expect(readdirSync(live).sort()).toEqual(['SKILL.md', 'helper.md', 'notes.md'])
    await apply(two.files, three)
    expect(readdirSync(privateRoot)).toEqual(['backup'])
    expect(await inspect()).toEqual({ files: three.files, backup: true })
    await rollbackSkill(home, 'tdd', three.files)
    expect(await inspect()).toEqual({ files: two.files, backup: false })
    expect(readdirSync(privateRoot)).toEqual([])
    await expect(rollbackSkill(home, 'tdd', two.files)).rejects.toThrow(/rollback/i)
  })

  it('restores the original and previous backup when a final policy check refuses a swap', async () => {
    await apply(null, one)
    await apply(one.files, two)
    const stop = () => { throw new Error('A locked draft now refers to this skill') }
    await expect(apply(two.files, three, stop)).rejects.toThrow(/locked draft/)
    expect(await inspect()).toEqual({ files: two.files, backup: true })
    await expect(rollbackSkill(home, 'tdd', two.files, stop)).rejects.toThrow(/locked draft/)
    expect(await inspect()).toEqual({ files: two.files, backup: true })
    await rollbackSkill(home, 'tdd', two.files)
    expect(await inspect()).toEqual({ files: one.files, backup: false })
  })

  it('rejects local edits, additional files and missing files even if rollback is requested with their new manifest', async () => {
    await apply(null, one)
    await apply(one.files, two)
    writeFileSync(join(live, 'SKILL.md'), 'My custom instructions')
    writeFileSync(join(live, 'local.md'), 'New local work')
    rmSync(join(live, 'notes.md'))
    const changed = await inspect()
    expect(changed.backup).toBe(false)
    expect(changed.files?.some(f => f.path === 'local.md')).toBe(true)
    await expect(apply(two.files, three)).rejects.toThrow(/changed/)
    await expect(rollbackSkill(home, 'tdd', two.files)).rejects.toThrow(/changed/)
    await expect(rollbackSkill(home, 'tdd', changed.files!)).rejects.toThrow(/rollback/i)
    expect(readFileSync(join(live, 'SKILL.md'), 'utf8')).toBe('My custom instructions')
    expect(readFileSync(join(live, 'local.md'), 'utf8')).toBe('New local work')
  })

  it('refuses a modified backup without disturbing current files', async () => {
    await apply(null, one)
    await apply(one.files, two)
    writeFileSync(join(privateRoot, 'backup', 'bundle', 'SKILL.md'), 'Replacement')
    expect(await inspect()).toMatchObject({ backup: false, problem: expect.any(String) })
    await expect(rollbackSkill(home, 'tdd', two.files)).rejects.toThrow(/backup/i)
    expect(readFileSync(join(live, 'SKILL.md'))).toEqual(two.contents.get('SKILL.md'))
  })

  it('rejects unknown, reference-only, and escaping IDs before creating anything', async () => {
    for (const id of ['never-trusted', 'grill-me', '../tdd', 'TDD', 'a/b', 'tdd/../tdd', '/tmp']) {
      await expect(applySkill(home, id, null, one.files, one.contents)).rejects.toThrow()
    }
    expect(readdirSync(home)).toEqual([])
  })

  it('requires the exact allowed paths, lengths and Git blob hashes before touching live files', async () => {
    await apply(null, one)
    for (const bad of [
      bundle('new', { '../escape': 'bytes' }),
      bundle('new', { 'a/b.txt': '1', 'A/b.txt': '2' }),
      bundle('new', { 'a': '1', 'a/b': '2' }),
      bundle('new', { '.secret': '2' }),
      { files: two.files, contents: new Map([...two.contents, ['extra.txt', Buffer.from('extra')]]) },
      { files: two.files, contents: new Map([...two.contents, ['SKILL.md', Buffer.from('---\nname: tdd\n---\nabc')]]) },
      { files: two.files, contents: new Map<string, Buffer>() },
      { files: [two.files[0], two.files[0]], contents: two.contents },
      { files: two.files.map(f => ({ ...f, size: f.size + 1 })), contents: two.contents },
    ]) await expect(apply(one.files, bad)).rejects.toThrow()
    expect(await inspect()).toEqual({ files: one.files, backup: false })
    expect(readdirSync(privateRoot)).toEqual([])
  })

  it.each(['skills directory', 'skill directory', 'private root', 'nested directory', 'file', 'hardlink', 'empty directory', 'DS_Store'])('refuses an unsafe %s', async kind => {
    const other = join(home, 'other')
    mkdirSync(other)
    const outside = join(other, 'data.md')
    writeFileSync(outside, 'Unrelated work')
    if (kind === 'skills directory') symlinkSync(other, join(home, 'skills'))
    else {
      await apply(null, one)
      if (kind === 'skill directory') {
        rmSync(live, { recursive: true })
        symlinkSync(other, live)
      }
      if (kind === 'private root') {
        rmSync(privateRoot, { recursive: true })
        symlinkSync(other, privateRoot)
      }
      if (kind === 'nested directory') symlinkSync(other, join(live, 'helpers'))
      if (kind === 'file') symlinkSync(outside, join(live, 'linked.md'))
      if (kind === 'hardlink') linkSync(outside, join(live, 'linked.md'))
      if (kind === 'empty directory') mkdirSync(join(live, 'my-notes'))
      if (kind === 'DS_Store') symlinkSync(outside, join(live, '.DS_Store'))
    }
    expect((await inspect()).problem).toBeTruthy()
    await expect(apply(one.files, two)).rejects.toThrow()
    expect(readFileSync(outside, 'utf8')).toBe('Unrelated work')
    expect(readdirSync(other)).toEqual(['data.md'])
  })

  it('holds after a crash marker and preserves the original when a new owner fills the destination', async () => {
    await apply(null, one)
    await expect(apply(one.files, two, () => {
      mkdirSync(live)
      writeFileSync(join(live, 'SKILL.md'), 'New owner')
    })).rejects.toThrow(/manual recovery/)
    expect((await inspect()).problem).toMatch(/interrupted/)
    expect(readFileSync(join(live, 'SKILL.md'), 'utf8')).toBe('New owner')
    const saved = readdirSync(privateRoot).find(name => name.startsWith('stage-'))!
    expect(readFileSync(join(privateRoot, saved, 'outgoing', 'bundle', 'SKILL.md'))).toEqual(one.contents.get('SKILL.md'))
    await expect(apply(null, three)).rejects.toThrow(/owner|owned/)
  })

  it('rejects a changed backup even if it changed during the final policy guard', async () => {
    await apply(null, one)
    await apply(one.files, two)
    const backup = join(privateRoot, 'backup', 'bundle', 'SKILL.md')
    await expect(apply(two.files, three, () => writeFileSync(backup, 'Edited backup'))).rejects.toThrow(/backup/i)
    expect(readFileSync(backup, 'utf8')).toBe('Edited backup')
    expect(readFileSync(join(live, 'SKILL.md'))).toEqual(two.contents.get('SKILL.md'))
  })

  it('does not clobber an intervening install or a concurrent writer', async () => {
    let concurrent!: Promise<void>
    await expect(apply(null, one, () => {
      concurrent = apply(null, two)
      mkdirSync(live)
      writeFileSync(join(live, 'SKILL.md'), 'External installation')
    })).rejects.toThrow(/destination/)
    await expect(concurrent).rejects.toThrow(/owned/)
    expect(readFileSync(join(live, 'SKILL.md'), 'utf8')).toBe('External installation')
  })
})

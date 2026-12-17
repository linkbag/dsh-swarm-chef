import { linkSync, mkdirSync, mkdtempSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { captureCandidate } from '../src/chef-candidate.js'
import type { Run } from '../src/domain/types.js'

let base: string, root: string
beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), 'chef-candidate-'))
  root = join(base, 'application')
  mkdirSync(root)
})
afterEach(() => rmSync(base, { recursive: true, force: true }))

function scan(selected?: string[], workspaceRoot = root) {
  const run = { dispatch: { cwd: root, authority: { sandbox: { workspaceRoot } } } } as Run
  return captureCandidate(run, selected)
}

describe('Chef candidate scope', () => {
  it('covers changed, added, renamed and deleted source files without storing paths or contents', () => {
    mkdirSync(join(root, 'src'))
    const file = join(root, 'src', 'logic.ts')
    writeFileSync(file, 'release')
    const baseline = scan()
    expect(baseline).toMatchObject({ scope: 'project', files: 1, bytes: 7, digest: expect.stringMatching(/^[0-9a-f]{64}$/) })
    expect(JSON.stringify(baseline)).not.toMatch(/logic|release|application/)
    writeFileSync(file, 'changed')
    expect(scan().digest).not.toBe(baseline.digest)
    writeFileSync(file, 'release')
    expect(scan()).toEqual(baseline)
    writeFileSync(join(root, 'index.html'), 'new')
    expect(scan()).toMatchObject({ files: 2 })
    rmSync(join(root, 'index.html'))
    expect(scan()).toEqual(baseline)
    renameSync(file, join(root, 'src', 'renamed.ts'))
    expect(scan().digest).not.toBe(baseline.digest)
  })

  it('skips generated output, runtime state, secrets and sibling projects in a shared workspace', () => {
    writeFileSync(join(root, 'index.html'), 'hello')
    const original = scan()
    for (const dir of ['node_modules', 'coverage', 'dist', '.dsh-chef', 'sibling', '.git-copy']) {
      mkdirSync(join(root, dir))
      writeFileSync(join(root, dir, 'app.ts'), 'ignore')
    }
    for (const name of ['.env', '.env.ts', 'credentials.ts', 'private-key.ts', 'cookies.js', '.DS_Store']) {
      writeFileSync(join(root, name), 'must be excluded')
    }
    symlinkSync(base, join(root, 'src'))
    expect(scan()).toEqual(original)
    expect(scan(['credentials.ts'])).toMatchObject({ files: 0, reason: expect.any(String) })
    expect(scan(['../outside'])).not.toHaveProperty('digest')
    expect(scan(['src/application/index.html'])).not.toHaveProperty('digest')
  })

  it('binds only an explicit selection and refuses links, oversized files or escaped workspaces', () => {
    const file = join(root, 'out.txt')
    writeFileSync(file, 'result')
    const selected = scan(['out.txt'])
    expect(selected).toMatchObject({ scope: 'selected', files: 1, bytes: 6 })
    writeFileSync(join(root, 'other.ts'), 'new')
    expect(scan(['out.txt'])).toEqual(selected)
    mkdirSync(join(base, 'elsewhere'))
    expect(scan(['out.txt'], join(base, 'elsewhere'))).not.toHaveProperty('digest')
    linkSync(file, join(base, 'outside'))
    expect(scan(['out.txt'])).not.toHaveProperty('digest')
    rmSync(join(base, 'outside'))
    writeFileSync(file, Buffer.alloc(4 * 1024 * 1024 + 1))
    expect(scan(['out.txt']).reason).toMatch(/limits/)
  })

  it('does not guess which nested project to fingerprint', () => {
    for (const name of ['one', 'two']) {
      mkdirSync(join(root, name))
      writeFileSync(join(root, name, 'package.json'), '{}')
      writeFileSync(join(root, name, 'index.js'), 'ok')
    }
    expect(scan()).toMatchObject({ files: 0, reason: expect.any(String) })
    expect(scan(['one/index.js'])).toMatchObject({ files: 1, bytes: 2 })
  })
})

it('fingerprints only the selected project folder and rejects aliases and traversal',()=>{
  const run={dispatch:{cwd:root,authority:{sandbox:{workspaceRoot:root}}}} as Run
  const sub=join(root,'garden')
  mkdirSync(sub)
  writeFileSync(join(sub,'index.html'),'original')
  const probe=(s:string)=>captureCandidate(run,undefined,s)
  const baseline=probe('garden')
  expect(baseline.digest).toHaveLength(64)
  writeFileSync(join(root,'other.js'),'changed')
  expect(probe('garden')).toEqual(baseline)
  writeFileSync(join(sub,'index.html'),'different')
  expect(probe('garden').digest).not.toEqual(baseline.digest)
  symlinkSync(sub,join(root,'alias'))
  for(const bad of ['alias','..','/garden','garden/../garden','missing'])expect(probe(bad).digest).toBeUndefined()
  expect(captureCandidate(run,['other.js'],'garden').scope).toBe('selected')
})

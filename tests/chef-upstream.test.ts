import { createHash } from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { library } from '../client/skill-library.js'
import { sources, validPath } from '../src/updates/sources.js'
import { checkUpstream, downloadSkill } from '../src/updates/upstream.js'
import type { Remote } from '../src/updates/types.js'

const signal = new AbortController().signal
const repo = 'mattpocock/skills'
const prefix = 'skills/engineering/tdd'
const api = 'https://api.github.com/repos/' + repo
let serial = 0
const hash = (kind: string, data: Buffer) => createHash('sha1').update(kind + ' ' + data.length + '\0').update(data).digest('hex')
const tree = (items: [string, string][]) => hash('tree', Buffer.concat(items.flatMap(([label, sha]) =>
  [Buffer.from(label + '\0'), Buffer.from(sha, 'hex')])))
const ok = (data: unknown) => new Response(JSON.stringify(data))

function fixture(header = 'name: tdd') {
  const commit = hash('commit', Buffer.from(String(++serial)))
  const main = Buffer.from('---\n' + header + '\ndescription: demo\n---\nTest body.\n')
  const companion = Buffer.from('notes')
  const files = [
    { path: 'SKILL.md', sha: hash('blob', main), size: main.length },
    { path: 'refs/my notes.md', sha: hash('blob', companion), size: companion.length },
  ]
  const sub = tree([['100755 my notes.md', files[1].sha]])
  const root = tree([['100644 SKILL.md', files[0].sha], ['40000 refs', sub]])
  const rows = [
    { path: prefix, type: 'tree', mode: '040000', sha: root },
    { ...files[0], path: prefix + '/SKILL.md', type: 'blob', mode: '100644' },
    { path: prefix + '/refs', type: 'tree', mode: '040000', sha: sub },
    { ...files[1], path: prefix + '/refs/my notes.md', type: 'blob', mode: '100755' },
    { path: prefix + '-other/link', type: 'blob', mode: '120000', sha: sub },
  ]
  const listing = { sha: root, tree: rows, truncated: false }
  const remote: Remote = { id: 'tdd', commit, files, url: 'https://untrusted.invalid/ignored' }
  const raw = 'https://raw.githubusercontent.com/' + repo + '/' + commit + '/' + prefix + '/'
  const revision = api + '/git/trees/' + commit + '?recursive=1'
  const responses = new Map<string, () => Response>([
    [api + '/commits/main', () => new Response(commit)],
    [revision, () => ok(listing)],
    [raw + 'SKILL.md', () => new Response(main)],
    [raw + 'refs/my%20notes.md', () => new Response(companion)],
  ])
  const fetcher = vi.fn(async (url: string, _init: RequestInit) => responses.get(url)?.() ?? new Response('private response', { status: 429 }))
  vi.stubGlobal('fetch', fetcher)
  return { remote, responses, fetcher, listing, raw, main, companion, revision }
}

afterEach(() => vi.unstubAllGlobals())

describe('Chef public update sources', () => {
  it('maps the complete client catalog, including aliases and migrated roots', () => {
    expect(sources).toHaveLength(45)
    expect(sources.map(s => s.id).sort()).toEqual(library.map(s => s.id).sort())
    expect(new Set(sources.map(s => s.repo)).size).toBe(10)
    for (const s of sources) {
      expect(s.branch).toBe('main')
      expect(s.path).toMatch(/\/SKILL\.md$/)
      expect(s.repo).toMatch(/^[A-Za-z0-9-]+\/[A-Za-z0-9-]+$/)
    }
    expect(sources.find(s => s.id === 'impeccable')?.path).toBe('.dsh/skills/impeccable/SKILL.md')
    expect(sources.find(s => s.id === 'ce-compound')?.path).toBe('skills/ce-compound/SKILL.md')
    expect(sources.find(s => s.id === 'playwright-cli')?.path).toBe('skills/playwright-cli/SKILL.md')
    expect(sources.find(s => s.id === 'vercel-react-best-practices')?.path).toBe('skills/react-best-practices/SKILL.md')
  })

  it('rejects paths that can alias or escape the reviewed directory', () => {
    for (const path of ['', '/absolute', '../out', 'a/./x', 'a//b', 'a\\b', 'C:x', '.git/config', 'a.', 'b ',
      'x\0', '%2e%2e/a', 'x?y', 'a#b', 'x'.repeat(221), 'd/'.repeat(13) + 'x', 'x\n']) {
      expect(validPath(path), path).toBe(false)
    }
    expect(validPath('scripts/__init__.py')).toBe(true)
  })

  it('pins a single commit per repository, isolates failures and verifies full downloads without credentials', async () => {
    const f = fixture()
    const results = await checkUpstream(signal)
    expect(results).toHaveLength(45)
    expect(f.fetcher.mock.calls.filter(([u]) => u.includes('/commits/'))).toHaveLength(10)
    expect(f.fetcher.mock.calls.filter(([u]) => u === f.revision)).toHaveLength(1)
    const current = results.find(x => x.id === 'tdd') as Remote
    expect(current.files).toEqual(f.remote.files)
    expect(current.url).toBe('https://github.com/' + repo + '/blob/' + current.commit + '/' + prefix + '/SKILL.md')
    expect(results.find(x => x.id === 'swarm')).toMatchObject({ error: expect.stringMatching(/rate-limited/) })
    expect(JSON.stringify(results)).not.toContain('private response')
    expect(await downloadSkill(current, signal)).toEqual(new Map([['SKILL.md', f.main], ['refs/my notes.md', f.companion]]))
    expect(f.fetcher.mock.calls.filter(([u]) => u === f.revision)).toHaveLength(1)
    for (const [url, options] of f.fetcher.mock.calls) {
      expect(['api.github.com', 'raw.githubusercontent.com']).toContain(new URL(url).host)
      expect(options).toMatchObject({ redirect: 'manual', credentials: 'omit' })
      expect(new Headers(options.headers).has('authorization')).toBe(false)
    }
  })

  it('checks the pinned tree again on a cold start and snapshots before awaiting network IO', async () => {
    const f = fixture('name: "tdd"')
    const pending = downloadSkill(f.remote, signal)
    f.remote.files[0].path = '../other'
    f.remote.commit = 'other'
    expect((await pending).size).toBe(2)
    expect(f.fetcher.mock.calls.map(([url]) => url)).toEqual([f.revision, f.raw + 'SKILL.md', f.raw + 'refs/my%20notes.md'])
  })

  it('reuses a verified tree for another skill from that exact repository and commit', async () => {
    const f = fixture()
    const second = 'skills/engineering/triage'
    const bytes = Buffer.from('---\nname: triage\n---\nStandalone.\n')
    const sha = hash('blob', bytes)
    const file = { path: 'SKILL.md', sha, size: bytes.length }
    f.listing.tree.push(
      { path: second, type: 'tree', mode: '040000', sha: tree([['100644 SKILL.md', sha]]) },
      { ...file, path: second + '/SKILL.md', type: 'blob', mode: '100644' },
    )
    f.responses.set(f.raw.replace(prefix, second) + 'SKILL.md', () => new Response(bytes))
    await downloadSkill(f.remote, signal)
    const other = await downloadSkill({ ...f.remote, id: 'triage', files: [file] }, signal)
    expect(other.get('SKILL.md')).toEqual(bytes)
    expect(f.fetcher.mock.calls.filter(([url]) => url === f.revision)).toHaveLength(1)
  })

  it('refuses missing or extra files, edited hashes, short commits and non-standalone sources', async () => {
    const { remote, fetcher } = fixture()
    const files = remote.files
    for (const changed of [
      { id: 'unknown' }, { id: 'grill-me' }, { id: 'review' }, { commit: 'main' }, { commit: 'a'.repeat(39) },
      { files: [files[0]] }, { files: [...files, files[0]] }, { files: [{ ...files[0], sha: 'a'.repeat(40) }, files[1]] },
      { files: [{ ...files[0], path: '../escape' }] },
    ]) await expect(downloadSkill({ ...remote, ...changed }, signal)).rejects.toThrow()
    expect(fetcher.mock.calls.some(([url]) => url.startsWith('https://raw.'))).toBe(false)
  })

  it('fails closed for truncated, oversized, aliased, linked or tampered subtrees', async () => {
    for (const change of ['truncated', 'links', 'mode', 'path', 'collision', 'size', 'tree', 'missing', 'count']) {
      const { remote, listing, fetcher } = fixture()
      const rows = listing.tree
      if (change === 'truncated') listing.truncated = true
      if (change === 'links') rows[1].mode = '120000'
      if (change === 'mode') rows[1].mode = '100755'
      if (change === 'path') rows[1].path = prefix + '/../outside'
      if (change === 'collision') rows.push({ ...rows[1], path: prefix + '/skill.md' })
      if (change === 'size') Object.assign(rows[1], { size: 256 * 1024 + 1 })
      if (change === 'tree') rows[0].sha = '0'.repeat(40)
      if (change === 'missing') rows.splice(3, 1)
      if (change === 'count') rows.push(...Array(256).fill(rows[1]))
      await expect(downloadSkill(remote, signal)).rejects.toThrow()
      expect(fetcher).toHaveBeenCalledTimes(1)
    }
  })

  it('verifies the name before staging companions, even for valid Git objects', async () => {
    for (const header of ['name: elsewhere', 'name: tdd\nname: other', 'name: tdd\n"name": alias', 'name: tdd\n<<: *other', 'name: tdd\n  continued']) {
      const { remote, fetcher } = fixture(header)
      await expect(downloadSkill(remote, signal)).rejects.toThrow(/name/)
      expect(fetcher).toHaveBeenCalledTimes(2)
    }
  })

  it('rejects corrupted blobs, oversized streams and redirects', async () => {
    for (const reply of [new Response('other'), new Response('longer content'), Response.redirect('https://untrusted.invalid/')]) {
      const { remote, raw, responses } = fixture()
      responses.set(raw + 'refs/my%20notes.md', () => reply)
      await expect(downloadSkill(remote, signal)).rejects.toThrow(/verification|size limit|redirect/)
    }
  })

  it('honors caller cancellation and does not disclose raw network errors', async () => {
    const { remote, fetcher } = fixture()
    const stopped = AbortSignal.abort(new Error('stopped'))
    await expect(checkUpstream(stopped)).rejects.toThrow('stopped')
    await expect(downloadSkill(remote, stopped)).rejects.toThrow('stopped')
    expect(fetcher).not.toHaveBeenCalled()
    fetcher.mockRejectedValue(new Error('untrusted provider text'))
    expect(JSON.stringify(await checkUpstream(signal))).not.toContain('untrusted provider text')
  })
})

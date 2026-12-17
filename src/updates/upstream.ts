import { createHash } from 'node:crypto'
import { sources, validPath } from './sources.js'
import type { FileRef, Remote, RemoteResult, Source } from './types.js'

const sha = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{40}$/.test(value)
const maxEntries = 256
const maxBytes = 8 * 1024 * 1024
const maxInstructions = 256 * 1024
const rootFile = 'SKILL.md'
const api = (source: Source) => 'https://api.github.com/repos/' + source.repo
class CheckError extends Error {}
function errorText(error: unknown) {
  return error instanceof CheckError ? error.message : 'Could not reach GitHub. Check the network and retry later.'
}

// No Git, package manager, credentials, redirects or executable archive formats.
// Limit the decoded stream too, since Content-Length can be missing or compressed.
async function get(url: string, max: number, signal: AbortSignal, accept = 'application/json'): Promise<Buffer> {
  signal.throwIfAborted()
  const timeout = AbortSignal.timeout(15_000)
  const stop = AbortSignal.any([signal, timeout])
  try {
    const response = await fetch(url, {
      signal: stop, redirect: 'manual', credentials: 'omit',
      headers: { accept, 'user-agent': 'dsh-swarm-chef-skill-check' },
    })
    const reader = response.body?.getReader()
    try {
      if (response.redirected || (response.status >= 300 && response.status < 400)) throw new CheckError('GitHub redirected this source. Review its location.')
      if (response.status === 403 || response.status === 429) throw new CheckError('GitHub denied or rate-limited the public request. Retry later.')
      if (response.status !== 200 || !reader) throw new CheckError('GitHub returned HTTP ' + response.status + '.')
      if (!response.headers.has('content-encoding') && Number(response.headers.get('content-length')) > max) throw new CheckError('The GitHub response exceeded its size limit.')
      const chunks: Uint8Array[] = []
      let length = 0
      while (true) {
        stop.throwIfAborted()
        const { value, done } = await reader.read()
        if (done) break
        length += value.length
        if (length > max) throw new CheckError('The GitHub response exceeded its size limit.')
        chunks.push(value)
      }
      return Buffer.concat(chunks, length)
    } finally { await reader?.cancel().catch(() => {}) }
  } catch (error) {
    signal.throwIfAborted()
    if (timeout.aborted) throw new CheckError('GitHub timed out. Retry later.')
    throw new CheckError(errorText(error))
  }
}

type Entry = { path: string; mode: string; type: string; sha: string; size?: number }
async function tree(source: Source, commit: string, signal: AbortSignal): Promise<Entry[]> {
  if (!sha(commit)) throw new CheckError('Invalid Git revision.')
  const raw = await get(api(source) + '/git/trees/' + commit + '?recursive=1', 12 * 1024 * 1024, signal)
  let data
  try { data = JSON.parse(raw.toString('utf8')) } catch { throw new CheckError('Invalid GitHub tree response.') }
  if (!sha(data?.sha) || data.truncated !== false || !Array.isArray(data.tree) || data.tree.length > 100_000
    || data.tree.some((e: Entry) => typeof e?.path !== 'string')) throw new CheckError('Incomplete or invalid GitHub tree. No update was staged.')
  return data.tree
}

function gitHash(type: 'blob' | 'tree', bytes: Buffer) {
  return createHash('sha1').update(type + ' ' + bytes.length + '\0').update(bytes).digest('hex')
}

// Rebuild the Git subtree at every level. This catches partial directory
// listings, modified file modes and omitted or fabricated entries.
function verifyTree(expected: string, children: Entry[]) {
  const entries = children.map(e => ({
    ...e, sortKey: e.path + (e.type === 'tree' ? '/' : ''),
  })).sort((a, b) => a.sortKey < b.sortKey ? -1 : 1)
  const body = Buffer.concat(entries.flatMap(e => [
    Buffer.from(e.mode.replace(/^0/, '') + ' ' + e.path + '\0'), Buffer.from(e.sha, 'hex'),
  ]))
  if (gitHash('tree', body) !== expected) throw new CheckError('Skill folder failed Git tree verification.')
}

function manifest(source: Source, commit: string, entries: Entry[]): Remote {
  const url = 'https://github.com/' + source.repo + '/blob/' + commit + '/' + source.path
  const root = source.path.slice(0, -('/' + rootFile).length)
  const nodes = entries.filter(e => e.path === root || e.path.startsWith(root + '/'))
  if (nodes.length > maxEntries + 1) throw new CheckError('The skill folder exceeds 256 entries.')
  const dirs = new Map<string, string>()
  const children = new Map<string, Entry[]>()
  const seen = new Set<string>()
  const files: FileRef[] = []
  let total = 0
  for (const node of nodes) {
    const { mode, type, size } = node
    const path = node.path === root ? '' : node.path.slice(root.length + 1)
    if (!sha(node.sha) || (node.path !== root && !validPath(path)) || seen.has(path.toLowerCase())
        || path.toLowerCase().endsWith('/skill.md')) {
      throw new CheckError('Unsafe or ambiguous path in the skill folder.')
    }
    seen.add(path.toLowerCase())
    if (type === 'tree' && mode === '040000') dirs.set(path, node.sha)
    else if (path && type === 'blob' && (mode === '100644' || mode === '100755')) {
      if (typeof size !== 'number' || !Number.isSafeInteger(size) || size < 0 || total + size > maxBytes
          || (path === rootFile && (!size || size > maxInstructions))) throw new CheckError('Invalid or oversized skill resource.')
      total += size
      files.push({ path, sha: node.sha, size })
    } else throw new CheckError('Links, submodules and special files cannot be updated.')
    if (!path) continue
    const split = path.lastIndexOf('/')
    const parent = split < 0 ? '' : path.slice(0, split)
    if (!children.has(parent)) children.set(parent, [])
    children.get(parent)!.push({ ...node, path: path.slice(split + 1) })
  }
  if (!dirs.has('') || !files.some(f => f.path === rootFile)) throw new CheckError('The reviewed SKILL.md path is missing upstream.')
  for (const parent of children.keys()) if (!dirs.has(parent)) throw new CheckError('Incomplete skill folder.')
  for (const [path, hash] of dirs) {
    const listed = children.get(path)
    if (!listed) throw new CheckError('Empty or incomplete skill folder.')
    verifyTree(hash, listed)
  }
  files.sort((a, b) => a.path < b.path ? -1 : 1)
  const remote: Remote = { id: source.id, commit, files, url }
  if (source.referenceOnly) remote.referenceReason = source.repo === 'garrytan/gstack'
    ? 'Requires the full gstack installation and its command-line tools.'
    : 'This wrapper invokes other skills outside its folder.'
  return remote
}

// The host may persist the manifest between checks. Trust only an exact match
// against a GitHub-verified directory, checking the pinned tree again on cold start.
const verified = new Map<string, string>()
export function digest(files: FileRef[]) {
  return createHash('sha256').update(JSON.stringify(files.map(f => [f.path, f.sha, f.size]))).digest('hex')
}
async function checkRepo(group: Source[], commit: string, signal: AbortSignal): Promise<RemoteResult[]> {
  const entries = await tree(group[0], commit, signal)
  return group.map(source => {
    try {
      const remote = manifest(source, commit, entries)
      const key = remote.id + '@' + remote.commit
      verified.delete(key)
      if (verified.size >= 2 * sources.length) verified.delete(verified.keys().next().value!)
      verified.set(key, digest(remote.files))
      return remote
    } catch (error) { return { id: source.id, error: errorText(error) } }
  })
}

export async function checkUpstream(signal: AbortSignal): Promise<RemoteResult[]> {
  const repos = [...new Set(sources.map(s => s.repo))]
  const results = new Map<string, RemoteResult>()
  // Share a commit lookup and one tree listing among all skills in a repo.
  async function worker() {
    while (repos.length) {
      signal.throwIfAborted()
      const repo = repos.shift()!
      const group = sources.filter(s => s.repo === repo)
      const source = group[0]
      try {
        const commit = (await get(api(source) + '/commits/' + source.branch, 128, signal, 'application/vnd.github.sha')).toString('utf8').trim()
        for (const result of await checkRepo(group, commit, signal)) results.set(result.id, result)
      } catch (error) {
        signal.throwIfAborted()
        for (const { id } of group) results.set(id, { id, error: errorText(error) })
      }
    }
  }
  await Promise.all([worker(), worker()])
  signal.throwIfAborted()
  return sources.map(({ id }) => results.get(id)!)
}

// Read a conservative subset of front matter. Never evaluate YAML tags or
// merge keys, and do not accept duplicate or quoted aliases for the name key.
function verifyName(bytes: Buffer, expected: string) {
  const invalid = new CheckError('SKILL.md must declare one matching skill name in valid UTF-8 front matter.')
  let text
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes).replaceAll('\r\n', '\n') }
  catch { throw invalid }
  const metadata = /^---\n([\s\S]*?)\n---[ \t]*\n/.exec(text)
  if (!metadata || !text.slice(metadata[0].length).trim() || /[\x00-\x08\x0b-\x1f\x7f]/.test(text)) throw invalid
  let found = false
  let afterName = false
  for (const line of metadata[1].split('\n')) {
    if (!line.trim() || /^ *#/.test(line)) continue
    if (line.startsWith(' ')) {
      if (afterName) throw invalid
      continue
    }
    const field = /^([A-Za-z0-9_-]+):(?:[ \t]+(.*))?$/.exec(line)
    if (!field) throw invalid
    afterName = field[1] === 'name'
    if (!afterName) continue
    if (found || ![expected, '"' + expected + '"', "'" + expected + "'"].includes(field[2]?.trim())) throw invalid
    found = true
  }
  if (!found) throw invalid
}

/** Stage one complete, already-reviewed folder in memory. Never fetch a URL
 * from stored metadata or follow a branch after the owner chose a commit. */
export async function downloadSkill(remote: Remote, signal: AbortSignal): Promise<Map<string, Buffer>> {
  signal.throwIfAborted()
  const source = sources.find(s => s.id === remote?.id)
  const commit = remote?.commit
  if (!source || source.referenceOnly || remote.referenceReason || !sha(commit)
      || !Array.isArray(remote.files) || !remote.files.length || remote.files.length > maxEntries) {
    throw new CheckError('Unknown, unsupported or unpinned skill.')
  }
  // Snapshot every primitive before the first await so later edits cannot
  // redirect an in-flight download or replace the verified file hashes.
  const files = remote.files.map(file => {
    if (!file || !validPath(file.path) || !sha(file.sha) || !Number.isSafeInteger(file.size)
        || file.size < 0 || file.size > maxBytes) throw new CheckError('Invalid skill manifest.')
    return { path: file.path, sha: file.sha, size: file.size }
  })
  const key = source.id + '@' + commit
  if (!verified.has(key)) {
    // One cold tree fetch also verifies the siblings pinned to this revision.
    const group = sources.filter(s => s.repo === source.repo)
    const results = await checkRepo(group, commit, signal)
    const current = results.find(r => r.id === source.id)!
    if ('error' in current) throw new CheckError(current.error)
  }
  if (digest(files) !== verified.get(key)) throw new CheckError('The skill folder differs from the reviewed Git tree.')
  const base = 'https://raw.githubusercontent.com/' + source.repo + '/' + commit + '/' + source.path.slice(0, -rootFile.length)
  const bundle = new Map<string, Buffer>()
  const controller = new AbortController()
  const stop = AbortSignal.any([signal, controller.signal])
  async function load(file: FileRef) {
    const url = base + file.path.split('/').map(encodeURIComponent).join('/')
    const bytes = await get(url, file.size, stop, 'application/octet-stream')
    if (bytes.length !== file.size || gitHash('blob', bytes) !== file.sha) throw new CheckError('The download failed Git blob verification.')
    if (file.path === rootFile) verifyName(bytes, source!.id)
    bundle.set(file.path, bytes)
  }
  await load(files.find(f => f.path === rootFile)!)
  const pending = files.filter(f => f.path !== rootFile)
  async function worker() {
    while (pending.length) await load(pending.shift()!)
  }
  try {
    await Promise.all([worker(), worker(), worker()])
    signal.throwIfAborted()
    return bundle
  } finally { controller.abort() }
}

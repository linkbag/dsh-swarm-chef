import { checkProject } from './chef/controls.js'
import { createHash } from 'node:crypto'
import { closeSync, constants, fstatSync, lstatSync, openSync, opendirSync, readSync, realpathSync, type Stats } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import type { BuildCandidate, Run } from './domain/types.js'

// The default is a bounded source snapshot, not a backup or a disk inventory.
// Never run project code or Git (including user-configured filters and hooks).
const maxBytes = 32 * 1024 * 1024
const maxFile = 4 * 1024 * 1024
const maxEntries = 4096
const maxDepth = 12
const timeout = 1500
const source = /\.(?:[cm]?[jt]sx?|vue|svelte|astro|html?|css|less|s[ac]ss|swift|m|mm|pyi?|rb|go|rs|java|kt[s]?|scala|php|c|h|cpp|cxx|hpp|cs|fs|dart|lua|sh|sql|graphql|proto|mdx?|rst|txt|toml|json[c5]?|ya?ml|xml|svg|png|jpe?g|webp|avif|gif|ico|wasm)$/i
const manifest = /^(?:package\.json|pyproject\.toml|requirements\.txt|setup\.py|go\.mod|Gemfile|Cargo\.toml|pom\.xml|build\.gradle(?:\.kts)?|Package\.swift|CMakeLists\.txt|composer\.json|deno\.jsonc?|[^/]+\.csproj)$/
const named = /^(?:Dockerfile|Makefile|Procfile|README|yarn\.lock|bun\.lock|Cargo\.lock|go\.sum|Gemfile\.lock|uv\.lock|robots\.txt)$/
const sourceDir = /^(?:src|source[s]?|lib|app|web|client|server|public|static|components|assets|styles|pages|views|routes|templates|scripts|test[s]?|__tests__|spec[s]?|e2e|ui|api|cmd|internal|pkg|include|docs?|frontend|backend|migrations)$/i
const generated = /^(?:node_modules|bower_components|vendor|dist|out|build|coverage|target|obj|__pycache__|venv|cache|logs?|tmp|temp|playwright-report|test-results|screenshots?|artifacts?|snapshots?|__snapshots__|deriveddata|pods)$/i
const privateName = /(?:credentials?|secrets?|tokens?|passwd|password|private[-_. ]?key|api[-_. ]?key|service[-_. ]?account|oauth|cookies?|session[-_. ]?(?:state|store)|storage[-_. ]?state|(?:^|[-_. ])(?:env|keys?|keystore|auth[-_. ]?state|id_rsa|id_ed25519|private|local)(?:$|[-_. ])|\.(?:pem|pfx|p12|key|crt|cer|kdbx|jks|sqlite3?|db)$)/i
const omit = (name: string) => name.startsWith('.') || privateName.test(name)
const same = (a: Stats, b: Stats) => a.dev === b.dev && a.ino === b.ino && a.ctimeMs === b.ctimeMs && a.mtimeMs === b.mtimeMs && a.size === b.size
class ScopeError extends Error {}
const ambiguous = () => new ScopeError('Choose project files to verify when the workspace has no clear project boundary.')
const limit = () => new ScopeError('The project exceeds the source scan limits. Select specific files for a narrower check.')

/** Explicit owner-selected paths take precedence. Otherwise include source files
 * in a single project. Without a project marker, visit only standard source
 * folders and root-level code. Do not descend into sibling repositories. */
export function captureCandidate(run: Run, selected?: string[], projectFolder='', recent?: { since: number; paths: string[] }): BuildCandidate {
  const scope = selected?.length ? 'selected' : 'project'
  const start = performance.now()
  const bound = () => { if (performance.now() - start > timeout) throw limit() }
  try {
    checkProject(projectFolder)
    let cwd = run.dispatch?.cwd
    if(cwd&&projectFolder&&!selected?.length){
      if(!isAbsolute(cwd))throw ambiguous()
      const base=realpathSync.native(cwd)
      cwd=join(base,projectFolder)
      if(realpathSync.native(cwd)!==cwd||!cwd.startsWith(base+sep))throw ambiguous()
    }
    const workspace = run.dispatch?.authority?.sandbox.workspaceRoot
    if (!cwd || !workspace || !isAbsolute(cwd) || !isAbsolute(workspace) || !lstatSync(resolve(cwd)).isDirectory()) throw ambiguous()
    const root = realpathSync.native(cwd)
    const offset = relative(realpathSync.native(workspace), root)
    if (offset === '..' || offset.startsWith('..' + sep) || isAbsolute(offset)) throw ambiguous()
    if (dirname(root) === root || root === homedir() || root === dirname(homedir()) || root === process.env.DSH_HOME
      || ['/tmp', '/private/tmp', '/private/var', '/opt', '/usr', '/Applications', '/Library'].includes(root)
      || root.split(sep).some(part => ['.ssh', '.dsh', '.aws', '.gnupg', '.codex'].includes(part))) throw ambiguous()

    const candidates = new Set<string>()
    const directories = new Map<string, Stats>()
    let count = 0
    function discover(path: string, prefix: string, level: number, project: boolean): void {
      bound()
      if (level > maxDepth) throw limit()
      const dir = lstatSync(path)
      if (!dir.isDirectory() || realpathSync.native(path) !== path) throw ambiguous()
      directories.set(path, dir)
      const entries = []
      const handle = opendirSync(path)
      try {
        for (let item = handle.readSync(); item; item = handle.readSync()) {
          bound()
          if (++count > maxEntries) throw limit()
          entries.push(item)
        }
      } finally { handle.closeSync() }
      const repo = entries.some(e => e.name === '.git' && (e.isDirectory() || e.isFile()))
      const marker = entries.some(e => manifest.test(e.name) && e.isFile())
      if (!level) {
        project = repo || marker
        if (!project && (dirname(root) === homedir() && /^(?:Documents|Desktop|Downloads|Library|Projects|Workspace|Code)$/i.test(basename(root)))) throw ambiguous()
      } else if (repo || (level === 1 && marker && !sourceDir.test(basename(path)))) return
      for (const entry of entries) {
        const name = entry.name
        if (omit(name) || entry.isSymbolicLink()) continue
        const rel = prefix + name
        if (entry.isDirectory()) {
          if (generated.test(name) || !level && !project && !sourceDir.test(name)) continue
          discover(join(path, name), rel + '/', level + 1, project)
        } else if (entry.isFile() && (source.test(name) || manifest.test(name) || named.test(name))) {
          // Unknown JSON, documents and media at the top of a shared workspace
          // might be unrelated to this job. Only root code is inferred there.
          if (!level && !project && /\.(?:json[c5]?|ya?ml|xml|toml|mdx?|rst|txt|png|jpe?g|webp|avif|gif|ico)$/i.test(name)) continue
          candidates.add(rel)
        }
      }
    }

    if (selected?.length) {
      for (const rel of selected) {
        if (isAbsolute(rel) || /[\\:\x00-\x1f]/.test(rel) || rel.split('/').some(part => !part.trim() || omit(part))) throw ambiguous()
        candidates.add(rel)
      }
    } else discover(root, '', 0, false)
    if (!candidates.size) throw new ScopeError('No eligible project files could be verified automatically.')
    let bytes = 0
    const summary = createHash('sha256').update(JSON.stringify(['chef-candidate-v1', root, scope]) + '\n')
    const buffer = Buffer.alloc(64 * 1024)
    const inspected = new Map<string, Stats>()
    for (const rel of [...candidates].sort()) {
      bound()
      const file = join(root, rel)
      if (realpathSync.native(dirname(file)) !== dirname(file)) throw ambiguous()
      const info = lstatSync(file)
      if (!info.isFile() || info.nlink !== 1 || realpathSync.native(file) !== file) throw ambiguous()
      if (info.size > maxFile || (bytes += info.size) > maxBytes) throw limit()
      const hash = createHash('sha256')
      const fd = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
      try {
        if (!same(info, fstatSync(fd))) throw ambiguous()
        for (let pos = 0; pos < info.size;) {
          bound()
          const n = readSync(fd, buffer, 0, Math.min(buffer.length, info.size - pos), pos)
          if (!n) throw ambiguous()
          hash.update(buffer.subarray(0, n))
          pos += n
        }
        if (!same(info, fstatSync(fd))) throw ambiguous()
      } finally { closeSync(fd) }
      // Optional hints for the owner looking at a live review. Never persisted
      // in the candidate or used to decide whether the content changed.
      if (recent && info.mtimeMs > recent.since && recent.paths.length < 8) {
        recent.paths.push(rel.slice(0, 240).replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g, '�'))
      }
      inspected.set(file, info)
      summary.update(JSON.stringify([rel, info.size, hash.digest('hex')]) + '\n')
    }
    for (const [path, info] of [...directories, ...inspected]) {
      bound()
      if (!same(info, lstatSync(path))) throw ambiguous()
    }
    return { scope, digest: summary.digest('hex'), files: candidates.size, bytes }
  } catch (error) {
    return { scope, files: 0, bytes: 0, reason: error instanceof ScopeError ? error.message : 'Automatic verification could not safely read the project files.' }
  }
}

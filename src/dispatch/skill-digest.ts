import { createHash } from 'node:crypto'
import { constants } from 'node:fs'
import { lstat, open, opendir, realpath } from 'node:fs/promises'
import { join } from 'node:path'

// Only registry-resolved local resources are eligible. Bound scanning work even
// for a misconfigured skill whose resource base points at a large repository.
const MAX_FILES = 256
const MAX_BYTES = 8 * 1024 * 1024

/** The returned digest is the only companion data saved in the task log. */
export async function skillDigest(root: string, content: string, signal: AbortSignal): Promise<string> {
  const base = await realpath(root)
  const entries: [string, string][] = []
  let remaining = MAX_BYTES
  let nodes = 0
  async function scan(directory: string, relative: string, depth: number): Promise<void> {
    if (depth > 12 || (await realpath(directory)) !== directory) throw new Error('unsafe skill directory')
    for await (const entry of await opendir(directory)) {
      signal.throwIfAborted()
      if (++nodes > MAX_FILES) throw new Error('skill directory has too many entries')
      if (entry.name === '.DS_Store') continue
      const path = join(directory, entry.name)
      const key = relative + entry.name
      if (entry.isDirectory()) {
        await scan(path, key + '/', depth + 1)
        continue
      }
      // Reject nested links, special files and replacements. A symlink to
      // the skill folder itself is supported by binding its resolved root.
      if (!entry.isFile() || (await realpath(path)) !== path) throw new Error('unsupported skill resource')
      const info = await lstat(path)
      if (!info.isFile() || info.size > remaining) throw new Error('unsupported or oversized skill resource')
      const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
      try {
        const stat = await file.stat()
        if (!stat.isFile() || stat.dev !== info.dev || stat.ino !== info.ino || stat.size > remaining) throw new Error('skill resource changed')
        remaining -= stat.size
        const bytes = Buffer.alloc(stat.size)
        let pos = 0
        while (pos < bytes.length) {
          signal.throwIfAborted()
          const { bytesRead } = await file.read(bytes, pos, bytes.length - pos, pos)
          if (!bytesRead) throw new Error('short skill resource read')
          pos += bytesRead
        }
        const after = await file.stat()
        if (after.size !== stat.size || after.ctimeMs !== stat.ctimeMs || after.mtimeMs !== stat.mtimeMs) throw new Error('skill resource changed')
        entries.push([key, createHash('sha256').update(bytes).digest('hex')])
      } finally {
        await file.close()
      }
    }
  }
  await scan(base, '', 0)
  signal.throwIfAborted()
  if (await realpath(root) !== base) throw new Error('skill directory changed')
  entries.sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0)
  return createHash('sha256').update(JSON.stringify(['chef-skill-v1', base, content, entries])).digest('hex')
}

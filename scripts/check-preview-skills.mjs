// Child of preview-local --tdd ... --check. Never boot a regular user profile.
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { listRoleSkills, loadRoleSkill } from '../lib/dispatch/skills.js'

const root = dirname(process.cwd())
const home = join(root, 'home', '.dsh')
if (dirname(root) !== dirname(dirname(fileURLToPath(import.meta.url))) || !/^\.swarm-preview-[a-z0-9]+$/i.test(basename(root))
    || process.env.DSH_HOME !== home || process.env.HOME !== dirname(home) || process.cwd() !== join(root, 'workspace')) {
  throw new Error('Run this check through scripts/preview-local.mjs in a disposable preview.')
}
const fromCli = createRequire(process.argv[2])
const { runProfile } = await import(pathToFileURL(fromCli.resolve('@deepseek-ai/dsh/profile-boot')))
const { loadLayeredEnv } = await import(pathToFileURL(fromCli.resolve('@deepseek-ai/dsh-app-boot')))
// Only this socket-free check uses the overlay. Leave the web bundle's skill
// registry, filesystem provider settings and preset composition intact.
const overlay = join(root, 'check-only.patch.yml')
writeFileSync(overlay, ['web-startup', 'webserver', 'web-runtime', 'connection']
  .map(id => `- id: ${id}\n  disabled: true\n`).join(''))
const { ctx, shutdown } = await runProfile({
  profile: 'web', environment: loadLayeredEnv('dsh'), args: ['--no-open'], patchFiles: [overlay],
})
let status = 1
try {
  const registry = ctx.get('skills')
  const view = { presets: ctx.get('agentPresets') }
  const signal = new AbortController().signal
  const choices = await listRoleSkills(registry, signal, view)
  const tdd = choices.find(item => item.name === 'tdd' && item.source === 'user-dsh')
  if (!tdd) throw new Error('The default roster catalog is missing tdd (user-dsh).')
  const prompt = await loadRoleSkill(registry, tdd, signal, view)
  const base = join(home, 'skills', 'tdd').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  if (!prompt.includes(`Base directory for this skill: ${base}\n`)) throw new Error('Unexpected tdd resource base.')
  console.log('Verified tdd (user-dsh) in the default web catalog with its staged skill directory.')
  status = 0
} catch (error) {
  console.error(error.message)
} finally {
  await shutdown.shutdown(status)
}

// Run the built plugin in a disposable Harness web profile. No package manager,
// inherited credentials, normal profile, or shared Swarm storage is involved.
import { spawn, spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual, parseArgs } from 'node:util'
import { collectBuildInputs, collectBuildOutputs } from './build-receipt.mjs'

const { values } = parseArgs({ options: { dsh: { type: 'string' }, tdd: { type: 'string' }, check: { type: 'boolean' }, open: { type: 'boolean' }, alongside: { type: 'string' }, demo: { type: 'boolean' }, exercise: { type: 'boolean' } } })
if (!values.dsh || values.exercise && (!values.check || !values.tdd)) {
  throw new Error('Usage: node scripts/preview-local.mjs --dsh /path/to/dsh/lib/bin.js [--tdd /path/to/tdd] [--check]. Add --exercise with --check and --tdd to run a simulated workflow.')
}
const cli = realpathSync(values.dsh)
const project = dirname(dirname(fileURLToPath(import.meta.url)))
const manifest = JSON.parse(readFileSync(join(project, 'package.json'), 'utf8'))
const receipt = JSON.parse(readFileSync(join(project, 'lib/build-receipt.json'), 'utf8'))
if (receipt.scope !== 'full' || !receipt.outputs['lib/index.js'] || !receipt.outputs['lib/client.js']
    || !isDeepStrictEqual(receipt.inputs, collectBuildInputs(project))
    || !isDeepStrictEqual(receipt.outputs, collectBuildOutputs(project))) {
  throw new Error('Build the current host and client together before starting the preview.')
}
// Harness resolves its own installation before the profile. Avoid showing a
// different copy even if the CLI happens to ship this plugin in the future.
const requireFromCli = createRequire(cli)
try {
  requireFromCli.resolve(manifest.name + '/package.json')
  throw new Error('The selected Harness installation already resolves Swarm. Choose an unmodified Harness CLI.')
} catch (error) {
  if (error.code !== 'MODULE_NOT_FOUND') throw error
}

const root = mkdtempSync(join(project, '.swarm-preview-'))
const home = join(root, 'home')
const dsh = join(home, '.dsh')
const profile = join(dsh, 'profiles', 'web')
const plugin = join(profile, 'node_modules', manifest.name)
const tmp = join(root, 'tmp')
const cwd = join(root, 'workspace')
const env = {
  PATH: process.env.PATH, LANG: process.env.LANG, SystemRoot: process.env.SystemRoot,
  HOME: home, USERPROFILE: home, TMPDIR: tmp, TEMP: tmp, TMP: tmp,
  DSH_HOME: dsh, DSH_CHEF_NO_BACKGROUND: '1', DSH_AGENTS_HOME: join(home, '.agents'), DSH_TELEMETRY_DISABLED: '1',
  NODE_DISABLE_COMPILE_CACHE: '1',
}

function copy(rootDir, file, target) {
  const source = realpathSync(join(rootDir, file))
  if (!source.startsWith(rootDir + sep) || !statSync(source).isFile()) throw new Error('Invalid preview input: ' + file)
  mkdirSync(dirname(join(target, file)), { recursive: true })
  copyFileSync(source, join(target, file))
}

try {
  console.log('Disposable preview directory', root)
  for (const dir of [plugin, tmp, cwd]) mkdirSync(dir, { recursive: true })
  for (const file of ['package.json', 'cordis.patch.yml', ...Object.keys(receipt.outputs)]) copy(project, file, plugin)
  writeFileSync(join(profile, 'package.json'), JSON.stringify({
    name: 'dsh-profile-web', private: true, dependencies: { [manifest.name]: manifest.version },
    dsh: { profile: { bundles: ['@deepseek-ai/dsh-base', '@deepseek-ai/dsh-web-app', manifest.name] } },
  }))
  if (values.alongside) {
    const sibling = realpathSync(values.alongside)
    const pkg = JSON.parse(readFileSync(join(sibling, 'package.json'), 'utf8'))
    if (pkg.name !== 'dsh-swarm-orchestrator') throw new Error('Expected an installed original Swarm package.')
    const target = join(profile, 'node_modules', pkg.name)
    for (const file of ['package.json', 'cordis.patch.yml', ...Object.keys(collectBuildOutputs(sibling))]) copy(sibling, file, target)
    const path = join(profile, 'package.json')
    const staged = JSON.parse(readFileSync(path, 'utf8'))
    staged.dependencies[pkg.name] = pkg.version
    staged.dsh.profile.bundles.splice(2, 0, pkg.name)
    writeFileSync(path, JSON.stringify(staged))
  }
  if (values.tdd) {
    const source = realpathSync(values.tdd)
    for (const file of ['SKILL.md', 'tests.md', 'mocking.md', 'agents/openai.yaml']) copy(source, file, join(dsh, 'skills', 'tdd'))
  }
  if (values.demo) (await import('./demo-profile.mjs')).stageDemo(profile, requireFromCli)
  // macOS resolves Documents through the OS account even with a disposable HOME.
  const patchFile = join(profile, 'cordis.patch.yml')
  const patchText = values.demo ? readFileSync(patchFile, 'utf8') : ''
  writeFileSync(patchFile, patchText + '- id: workspace-controller\n  config:\n    documentsDirectory: ' + JSON.stringify(cwd) + '\n')
  const args = [cli, '--profile', 'web']
  const dump = spawnSync(process.execPath, [...args, '--dump-config'], { env, cwd, encoding: 'utf8' })
  if (dump.error) throw dump.error
  if (dump.status !== 0 || !/^\s*name:\s*['"]?dsh-swarm-chef['"]?\s*$/m.test(dump.stdout)) {
    throw new Error('Harness did not compose the local Swarm bundle. ' + dump.stderr)
  }
  console.log('Harness composed the local Swarm web profile.')
  if (values.check && values.tdd) {
    // A successful config dump says nothing about the loaded preset's catalog.
    // Boot it in a separate process without the HTTP transport for this check.
    const check = spawnSync(process.execPath, [join(project, 'scripts/check-preview-skills.mjs'), cli], {
      env, cwd, encoding: 'utf8', timeout: 30000, killSignal: 'SIGKILL',
    })
    if (check.error) throw check.error
    if (check.status !== 0 || !check.stdout.includes('Verified tdd (user-dsh)')) {
      throw new Error('Harness could not verify tdd in the default web preset. ' + check.stderr)
    }
    console.log(check.stdout.trim())
    if (values.exercise) {
      const exercise = spawnSync(process.execPath, [join(project, 'scripts/check-chef-host.mjs'), cli], {
        env, cwd, encoding: 'utf8', timeout: 45000, killSignal: 'SIGKILL',
      })
      if (exercise.error) throw exercise.error
      if (exercise.status !== 0 || !exercise.stdout.includes('Verified Chef workflow')) {
        throw new Error('Harness workflow check failed. ' + exercise.stdout + exercise.stderr)
      }
      console.log(exercise.stdout.trim())
    }
  }
  if (!values.check) {
    const child = spawn(process.execPath, [...args, '--host', '127.0.0.1', '--port', '0', ...(values.open ? [] : ['--no-open'])], { env, cwd, stdio: 'inherit' })
    const stop = () => { if (!child.killed) child.kill('SIGTERM') }
    process.once('SIGINT', stop)
    process.once('SIGTERM', stop)
    await new Promise((resolve, reject) => {
      child.once('error', reject)
      child.once('exit', (code, signal) => {
        if (code || (signal && !child.killed)) process.exitCode = code || 1
        resolve()
      })
    })
  }
} finally {
  rmSync(root, { recursive: true, force: true })
  console.log('Removed preview directory', root)
}

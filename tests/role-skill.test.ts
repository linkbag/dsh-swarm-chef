import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { DutyTableStore } from '../src/domain/duty-table.js'
import type { Run, Task } from '../src/domain/types.js'
import { startHostChild, type HostSubagents } from '../src/dispatch/host.js'
import { listRoleSkills, loadRoleSkill, type HostSkills } from '../src/dispatch/skills.js'
import { buildTaskPrompt, spawnTaskAgent } from '../src/dispatch/spawn.js'

function summary(root: string) {
  return {
    name: 'tdd', provider: 'filesystem', source: 'user-dsh',
    invocation: { modelInvocable: true, userInvocable: true },
    resourceBase: { kind: 'directory', path: root },
  }
}

describe('installed role skills', () => {
  it('reads a web preset without a workspace and releases the same scope after listing and loading', async () => {
    const tdd = summary(join(tmpdir(), 'tdd'))
    const office = { ...summary(join(tmpdir(), 'office')), name: 'office', source: 'bundled' }
    const key = {}
    const release = vi.fn(async () => {})
    const acquireScope = vi.fn(async (_id?: string) => ({ key, [Symbol.asyncDispose]: release }))
    const registry: HostSkills = {
      list: vi.fn(async ({ scope }) => scope === key ? [office, tdd] : [office]),
      get: vi.fn(async (name, { scope }) => {
        expect(release).toHaveBeenCalledTimes(1)
        return name === 'tdd' && scope === key ? { ...tdd, content: 'Read [tests](tests.md)' } : undefined
      }),
    }
    const presets = { acquireScope }
    const signal = new AbortController().signal
    expect((await listRoleSkills(registry)).map(item => item.name)).toEqual(['office'])
    const choices = await listRoleSkills(registry, signal, { presets })
    expect(choices.map(item => item.name)).toEqual(['office', 'tdd'])
    expect(acquireScope).toHaveBeenCalledWith(undefined)
    expect(registry.list).toHaveBeenLastCalledWith({ signal, scope: key })
    expect(release).toHaveBeenCalledTimes(1)
    const view = { presets, agentPreset: 'standard', parent: {} }
    expect(await loadRoleSkill(registry, choices[1], signal, view)).toContain('Read [tests](tests.md)')
    expect(acquireScope).toHaveBeenLastCalledWith('standard')
    expect(registry.get).toHaveBeenCalledWith('tdd', { signal, scope: key })
    expect(release).toHaveBeenCalledTimes(2)
    // A child without an override inherits the exact live generation. A
    // different scope must not silently switch back to the default preset.
    const parent = {}
    await expect(loadRoleSkill(registry, choices[1], signal, { presets, parent })).rejects.toThrow(/unavailable/)
    expect(vi.mocked(registry.list).mock.calls.at(-1)?.[0].scope).toBe(parent)
    expect(acquireScope).toHaveBeenCalledTimes(2)
    expect(registry.get).toHaveBeenCalledTimes(1)
    vi.mocked(registry.list).mockRejectedValueOnce(new Error('private details'))
    await expect(loadRoleSkill(registry, choices[1], signal, view)).rejects.toThrow(/unavailable/)
    expect(release).toHaveBeenCalledTimes(3)
    acquireScope.mockRejectedValueOnce(new Error('unknown preset'))
    await expect(loadRoleSkill(registry, choices[0], signal, view)).rejects.toThrow(/unavailable/)
    expect(registry.get).toHaveBeenCalledTimes(1)
  })

  it('delivers current instructions and the original resource directory to a managed child after reload', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'swarm-role-skill-'))
    try {
      const root = join(dir, 'skills', 'test first')
      mkdirSync(join(root, 'agents'), { recursive: true })
      const resources = { 'tests.md': 'Test examples', 'mocking.md': 'Mock examples', 'agents/openai.yaml': 'interface: {}' }
      for (const [name, body] of Object.entries(resources)) writeFileSync(join(root, name), body)
      const info = summary(root)
      const key = {}
      const skillPresets = {
        acquireScope: async (id?: string) => {
          expect(id).toBe('restricted')
          return { key, [Symbol.asyncDispose]: async () => {} }
        },
      }
      const skills: HostSkills = {
        list: async ({ scope }) => scope === key ? [info] : [],
        get: async (_, { scope }) => scope === key ? { ...info, content: readFileSync(join(root, 'SKILL.md'), 'utf8') } : undefined,
      }
      const { name, origin } = (await listRoleSkills(skills, undefined, { presets: skillPresets, agentPreset: 'restricted' }))[0]
      const store = new DutyTableStore(join(dir, 'duty-table.json'))
      const table = store.get()
      table.roles.builder.skill = { name, origin }
      table.roles.builder.agentPreset = 'restricted'
      store.save(table)
      expect(readFileSync(store.file, 'utf8')).not.toContain(root)
      const role = new DutyTableStore(store.file).role('builder')!
      const run: Run = { id: 'run', title: 'Test', spec: 'Verify', status: 'running', taskIds: ['a'], createdAt: 1, updatedAt: 1 }
      const task: Task = { id: 'a', runId: 'run', subject: 'Test', description: 'The task', role: 'builder', status: 'running', attempts: 1, updatedAt: 1 }
      const starts: string[][] = []
      const host: HostSubagents = {
        startActivation: async spec => {
          starts.push(spec.prompt.map(block => block.text))
          expect(spec.agentPreset).toBe('restricted')
          return { childId: spec.childId, result: Promise.resolve({ stopReason: 'completed', output: [] }), dispose: async () => {} }
        },
      }
      for (const version of ['first', 'edited']) {
        const body = version + ' [tests](tests.md) and [mocking](mocking.md)'
        writeFileSync(join(root, 'SKILL.md'), body)
        const result = await spawnTaskAgent({ skills, skillPresets, start: (request, reserve) => startHostChild(host, request, reserve) },
          { role, run, task, candidates: [], parent: {} as never, signal: new AbortController().signal })
        expect(result.ok).toBe(true)
        const [persona, prompt] = starts.at(-1)!
        expect(persona).toBe(role.persona)
        expect(prompt).toContain(body)
        expect(prompt.endsWith(buildTaskPrompt(run, task, role))).toBe(true)
        const base = prompt.match(/^Base directory for this skill: (.+)$/m)?.[1]
        expect(base).toBe(root)
        for (const [path, content] of Object.entries(resources)) {
          expect(readFileSync(join(base!, path), 'utf8')).toBe(content)
          expect(prompt).not.toContain(content)
        }
      }
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('exposes only local invocable choices and rechecks the loaded identity and policy', async () => {
    const info = summary(join(tmpdir(), 'tdd'))
    const blocked = { ...info, invocation: { userInvocable: true, modelInvocable: false } }
    const list = vi.fn(async () => [
      info, blocked, { ...info, invocation: { userInvocable: false, modelInvocable: true } },
      { ...info, source: 'project-dsh' }, { ...info, resourceBase: { kind: 'url' } },
      { ...info, resourceBase: { ...info.resourceBase, host: 'remote' } },
      { ...info, resourceBase: { kind: 'directory', path: 'relative' } },
    ])
    const get = vi.fn<HostSkills['get']>()
    const registry = { list, get }
    const choices = await listRoleSkills(registry)
    expect(choices).toEqual([{ name: 'tdd', source: 'user-dsh', origin: expect.stringMatching(/^[a-f0-9]{64}$/) }])
    expect(get).not.toHaveBeenCalled()
    const load = () => loadRoleSkill(registry, choices[0], new AbortController().signal)
    for (const other of [blocked, { ...info, name: 'other' }, summary(join(tmpdir(), 'elsewhere'))]) {
      get.mockResolvedValueOnce({ ...other, content: 'Goes to the wrong agent' })
      await expect(load()).rejects.toThrow(/unavailable/)
    }
    get.mockResolvedValueOnce(undefined)
    await expect(load()).rejects.toThrow(/unavailable/)
    get.mockRejectedValueOnce(new Error('private provider details'))
    await expect(load()).rejects.toThrow(/Harness skill "tdd" is unavailable/)
    list.mockResolvedValueOnce([])
    await expect(load()).rejects.toThrow(/unavailable/)
    expect(get).toHaveBeenCalledTimes(5)
    expect(list).toHaveBeenLastCalledWith({ signal: expect.any(AbortSignal) })
  })
})

import { describe, expect, it, vi } from 'vitest'
import { registerSwarmTools } from '../src/tools/index.js'

type Tool = { name: string; description: string; parameters: Record<string, unknown>; execute(args: unknown, exec: never): Promise<unknown> }
function tools() {
  const definitions = new Map<string, Tool>()
  const service = { chefRunFor: vi.fn((_id, requested) => requested), dispatch: vi.fn(() => ({ runId: 'r', taskCount: 1, status: 'planning' })), waitForChange: vi.fn(async () => 'cursor 12'), interruptTask: vi.fn(), retryTask: vi.fn(), completeTaskExternally: vi.fn() }
  const desk = { suggest: vi.fn(async () => 'Draft'), catalog: vi.fn(async () => 'options') }
  registerSwarmTools({ get: () => ({ register: (definition: Tool) => { definitions.set(definition.name, definition); return () => definitions.delete(definition.name) } }) } as never, service as never, desk as never)
  return { definitions, service, desk, invoke: (name: string, args: unknown) => definitions.get(name)!.execute(args, { agent: { id: 'owner' }, signal: new AbortController().signal } as never) }
}

describe('model-facing hardening contracts', () => {
  it('exposes only proposals, progress and waiting to the model', async () => {
    const r = tools()
    expect([...r.definitions.keys()].sort()).toEqual(['chef_options','chef_plan','chef_recovery','chef_report','chef_status','chef_wait'])
    expect(await r.invoke('chef_options', {})).toBe('options')
    await r.invoke('chef_plan', { goal: 'Repair exports', workflow: 'bug', steps: { build: { skill: 'tdd' } } })
    expect(r.desk.suggest).toHaveBeenCalledWith({ id: 'owner' }, 'Repair exports', { workflow: 'bug', steps: { build: { skill: 'tdd' } } })
    expect(r.service.dispatch).not.toHaveBeenCalled()
  })
  it('does not expose approval, shell evidence or authority parameters', () => {
    const r = tools()
    const schema = JSON.stringify(r.definitions.get('chef_plan')!.parameters)
    expect(schema).not.toMatch(/endorse|sandbox|evidence|command|authority|locked/)
    expect(schema).toContain('workflow')
  })
  it('forwards cursor waits with the abort signal', async () => {
    const r = tools()
    await r.invoke('chef_wait', { runId: 'r', timeoutSeconds: 5, afterSeq: 12, mode: 'drained', maxChars: 512 })
    expect(r.service.waitForChange).toHaveBeenCalledWith('r', 5000, expect.any(AbortSignal), { afterSeq: 12, mode: 'drained', maxChars: 512 })
  })
})

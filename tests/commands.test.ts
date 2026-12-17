import { describe, expect, it, vi } from 'vitest'
import { registerSwarmCommand } from '../src/command.js'

function setup() {
  const agent = { id: 'owner' }
  const service = { statusText: vi.fn(() => 'waiting'), dispatch: vi.fn(), endorse: vi.fn() }
  const desk = { suggest: vi.fn(async () => 'Draft 1') }
  const register = vi.fn()
  registerSwarmCommand({ get: () => ({ register }) } as never, service as never, desk as never)
  const command = register.mock.calls[0]![0]
  const run = (rawInput: string, signal = new AbortController().signal) => command.handler({ rawInput, agent, signal })
  return { run, command, service, agent, desk }
}

describe('owner slash command', () => {
  it('drafts via the actual registered handler, without dispatch or endorsement', async () => {
    const { run, service, agent, desk, command } = setup()
    expect(command.name).toBe('chef')
    expect(await run('  add dark mode  ')).toEqual({ kind: 'success', text: 'Draft 1' })
    expect(desk.suggest).toHaveBeenCalledWith(agent, 'add dark mode')
    expect(service.dispatch).not.toHaveBeenCalled()
    expect(service.endorse).not.toHaveBeenCalled()
  })
  it.each(['', '  ', 'status', 'status run-3'])('reads status for %s', async raw => {
    const { run, service, desk } = setup()
    expect((await run(raw)).text).toBe('waiting')
    expect(service.statusText).toHaveBeenCalledWith(raw.includes('run') ? 'run-3' : undefined)
    expect(desk.suggest).not.toHaveBeenCalled()
  })
  it.each(['complete run-x step','endorse run-x','approve run-3','start','retry run-y job','status run-x extra'])('keeps %s on the board', async raw => {
    const { run, service, desk } = setup()
    expect((await run(raw)).text).toContain('Board')
    expect(service.endorse).not.toHaveBeenCalled()
    expect(desk.suggest).not.toHaveBeenCalled()
  })
  it('handles cancellation, hints and host errors in the composer', async () => {
    const { run, desk } = setup()
    expect((await run('help')).text).toContain('/chef')
    expect((await run('add a button', AbortSignal.abort())).kind).toBe('error')
    expect(desk.suggest).not.toHaveBeenCalled()
    desk.suggest.mockRejectedValueOnce(new Error('Open the original chat.'))
    expect(await run('statuspage redesign')).toMatchObject({ kind: 'error', text: 'Open the original chat.' })
  })
})

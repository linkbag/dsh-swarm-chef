import type { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import type { SwarmService } from './service.js'
import type { ChefDesk } from './chef/desk.js'

type Result = { kind: 'success' | 'error'; text: string }
interface Command {
  name: string
  description: string
  input: { hint: string }
  handler(invocation: { agent: Agent; rawInput: string; signal: AbortSignal }): Promise<Result>
}

const usage = [
  '/chef <goal>    Draft a plan in this chat. Review it in Swarm Chef before starting.',
  '/chef status [runId]    Check recent progress or one run.',
  'Use the Board to approve, interrupt, retry or stop a specific attempt.',
].join('\n')

/** Keep decisions that need a revision or attempt ID in the authenticated dashboard. */
export function registerSwarmCommand(ctx: Context, service: SwarmService, desk: ChefDesk): (() => void) | undefined {
  const commands = ctx.get('commands') as { register(d: Command): () => void } | undefined
  return commands?.register({
    name: 'chef',
    description: 'Swarm Chef · Draft a software workflow or check run status.',
    input: { hint: '[<goal>|status [runId]]' },
    async handler({ rawInput, agent, signal }) {
      try {
        signal.throwIfAborted()
        const goal = rawInput.trim()
        const [head, runId, extra] = goal.split(/\s+/u)
        if (/^(?:help|-h|--help|\?)$/i.test(goal)) return { kind: 'success', text: usage }
        if (!goal || /^status$/i.test(head)) {
          if (extra) return { kind: 'error', text: usage }
          return { kind: 'success', text: service.statusText(runId) }
        }
        if (/^(?:endorse|retry|complete|start|approve|abort)$/i.test(head) && (!runId || /^run[-_]/.test(runId))) return { kind: 'error', text: usage }
        return { kind: 'success', text: await desk.suggest(agent, goal) }
      } catch (err) {
        return { kind: 'error', text: err instanceof Error ? err.message : 'Could not draft that goal.' }
      }
    },
  })
}

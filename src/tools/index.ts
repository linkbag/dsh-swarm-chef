import { defineTool } from '@deepseek-ai/dsh-tools'
import type { Context } from '@deepseek-ai/cordis'
import type { SwarmService } from '../service.js'
import type { ChefDesk } from '../chef/desk.js'
import type { Proposal } from '../chef/types.js'
import type { WaitMode } from '../wait.js'

const choice = { type: 'string' as const }
const step = {
  type: 'object' as const, additionalProperties: false,
  properties: { role: choice, skill: choice, helper1: choice, helper2: choice, model: choice, effort: choice },
}

/** The tool registry surface this module uses; mirrors WebServerLike in routes.ts. */
interface ToolsLike {
  register(definition: unknown): () => void
}

/**
 * Register the model-facing swarm tools into the global tools layer.
 *
 * Resolves the registry with ctx.get('tools') rather than the ctx.tools
 * property: this plugin declares no `inject` for its optional services, and
 * cordis throws "cannot get property ... without inject" on property access
 * alone. ctx.get() is the un-guarded lookup, same as registerSwarmRoutes does
 * for webServer.
 */
export function registerSwarmTools(ctx: Context, service: SwarmService, desk?: ChefDesk): () => void {
  const tools = ctx.get('tools') as unknown as ToolsLike | undefined
  if (tools === undefined) return () => {}
  const definitions: unknown[] = []

  definitions.push(defineTool({
    name: 'chef_options',
    description: 'Read the current Swarm Chef draft, project cues, installed worker skills, roleDefaults from Roster and available model routes for this conversation. Use when the user asks for a Swarm Chef workflow.',
    parameters: {},
    output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: value }] },
    isConcurrencySafe: () => true,
    execute: async (_args, exec) => {
      if (!desk || !exec.agent) throw new Error('Open a DSH conversation first.')
      return desk.catalog(exec.agent)
    },
  }))

  definitions.push(defineTool({
    name: 'chef_plan',
    description: 'Propose a Swarm Chef draft only when the user explicitly requests a team, swarm or Chef plan. First inspect chef_options and relevant workspace context. Resolve scope before dispatch. By default use a grill-me style scope interview. Inspect the project for facts. Ask only consequential unanswered questions, group independent ones with recommended answers, then revisit dependent decisions. Carry agreed choices into the goal. When enabled propose a real scope decision and one to four followUps on dependent trade-offs or how to verify success. Wait for answers between rounds. The owner must confirm step 00 in Overview even if the conversation appears clear. Never assume an owner-only skill has run. Propose the shortest useful workflow. For complex work design graph branches (parallel roots, explicit joins, independent checks). Use investigate for read-only. Preserve every constraint in the goal. Verification and visual workers are added by default as appropriate. For bare bones omit graph and point the owner to Bare bones in Overview. Only the owner can turn off Grill Me. Never treat a proposed answer or a chat response as the two confirmations in Overview. Name the observable acceptance test in rationale. Explain the primary skill (or built-in brief) and supporting skills for each role in your proposal summary. Use at most two supporting skills where they add a specific check. Mention the Skill library in Overview for alternatives. Supply only eligible skill names and exact provider/model routes from chef_options. Respect roleDefaults. Omit model and effort when set in Roster. Only suggest missing values. Summarize the effective models returned by this tool. Only Auto fields can change. Reuse the exact goal for revisions. No worker starts here. Ask the owner to review and start in the Swarm Chef tab.',
    parameters: {
      goal: { type: 'string', required: true, description: 'The user goal and constraints, up to 4096 characters.' },
      workflow: { type: 'string', enum: ['create','feature','bug','optimize','refactor','small','investigate'] },
      rationale: { type: 'string', description: 'One line of concrete reasoning and how to tell whether the change worked.' },
      timing:{type:'object', additionalProperties:false,description:'Suggested minutes per worker. Defaults 30/90/45. Only suggest a change to match complexity.',properties:{planMinutes:{type:'number'},buildMinutes:{type:'number'},reviewMinutes:{type:'number'}}},
      project:{type:'string',description:'Relative project folder under cwd for the build fingerprint. Omit for a project-root workspace.'},
      followUps:{type:'array',description:'One to four material follow-up decisions for the owner, each with a recommended answer. Include boundaries and a concrete acceptance example.',items:{type:'object',additionalProperties:false,properties:{question:choice,answer:choice}}},
      question: {type:'string',description:'One material scope question already discussed, max 300 characters.'},
      answer: {type:'string',description:'Scope decision or proposed default to show the owner, max 600 characters.'},
      layers: {type:'object', additionalProperties:false, properties:{grill:{type:'boolean'},verify:{type:'boolean'},visual:{type:'boolean'}}, description:'Specify all three only if needed. Default scope and independent verification on, visual on for UI.'},
      graph: {type:'array',description:'Optional ordered 2–12 nodes. Each needs id (lowercase), title, kind, after (array of earlier ids, [] for roots). Join all planning and investigation at one build (omit build for investigate), then verify/visual branches, then one review joining every branch. Optional focus, check (only verify/visual/review), choices for that worker.',items:{
        type:'object',additionalProperties:false,properties:{id:choice,title:choice,kind:{type:'string',enum:['plan','investigate','build','verify','visual','review']},after:{type:'array',items:choice},focus:choice,check:choice,choices:step}
      }},
      steps: { type: 'object', additionalProperties: false, properties: { plan: step, build: step, review: step, verify:step, visual:step, investigate:step } },
    },
    output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: value }] },
    execute: async (args, exec) => {
      if (!desk || !exec.agent) throw new Error('Open a DSH conversation first.')
      const { goal, ...proposal } = args
      return desk.suggest(exec.agent, goal, proposal as Proposal)
    },
  }))

  definitions.push(defineTool({
    name: 'chef_recovery',
    description: 'Parent only. Record read-only findings for a future retry of an active task in this conversation. Cannot start, extend, approve or interrupt work. Use the exact IDs from the deadline notice.',
    parameters: {
      runId:{type:'string',required:true},taskId:{type:'string',required:true},attemptId:{type:'string',required:true},
      note:{type:'string',required:true,description:'Verified files, observed failure and remaining work within the original scope. Up to 1200 characters.'}
    },
    output:{schema:{type:'string'},render:(_args,value)=>[{type:'text',text:value}]},
    execute:async (args,exec)=>service.recoveryAdvice(String(exec.agent?.id??''),args.runId,args.taskId,args.attemptId,args.note),
  }))

  definitions.push(defineTool({
    name: 'chef_status',
    description: 'Report the current swarm board: runs, task states, models in use, and the latest per-task notes.',
    parameters: {
      runId: { type: 'string', description: 'A run from this chat. Defaults to its most recent run.' },
    },
    output: {
      schema: { type: 'string' },
      render: (_args, value) => [{ type: 'text', text: value }],
    },
    isConcurrencySafe: () => true,
    execute: async (args, exec) => {
      const id = service.chefRunFor(String(exec.agent?.id ?? ''), args.runId)
      return id ? service.statusText(id) : 'No runs yet in this conversation.'
    },
  }))

  definitions.push(defineTool({
    name: 'chef_report',
    description:
      'Post an interim progress note from a swarm task agent to the dashboard (one line: what you are doing or just finished). '
      + 'Only the agent executing the tracked task may report; finish your turn to complete the task.',
    parameters: {
      taskId: { type: 'string', description: 'Your task id. Optional — the service resolves it from your session; pass it only to be explicit.' },
      note: { type: 'string', required: true, description: 'One-line progress note' },
    },
    output: {
      schema: { type: 'string' },
      render: (_args, value) => [{ type: 'text', text: value }],
    },
    isConcurrencySafe: () => true,
    execute: async (args, exec) => {
      if (exec.agent === undefined) throw new Error('chef_report is only available to swarm task agents')
      return service.report(String(exec.agent.id), args.taskId === undefined ? undefined : String(args.taskId), args.note)
    },
  }))

  definitions.push(defineTool({
    name: 'chef_wait',
    description:
      'Wait for meaningful swarm progress or a final-state predicate. Returns a bounded board report and durable cursor; pass that cursor next time to avoid missed changes. Heartbeats do not wake the default mode.',
    parameters: {
      runId: { type: 'string', description: 'A run from this chat. Defaults to its most recent run.' },
      timeoutSeconds: { type: 'number', description: 'Max seconds to wait (default 240, max 600)' },
      afterSeq: { type: 'integer', description: 'Nonnegative durable cursor returned by the previous wait.' },
      mode: { type: 'string', enum: ['meaningful', 'any', 'terminal', 'drained', 'any-final'], description: 'Default meaningful; any includes heartbeats; terminal waits for the run, drained also requires resource cleanup; any-final waits for an accepted/failed task.' },
      maxChars: { type: 'integer', description: 'Bounded report size, 512–24000 characters; default 8000.' },
    },
    output: {
      schema: { type: 'string' },
      render: (_args, value) => [{ type: 'text', text: value }],
    },
    isConcurrencySafe: () => true,
    execute: async (args, exec) => {
      const timeoutSeconds = Math.min(Math.max(args.timeoutSeconds ?? 240, 5), 600)
      const id = service.chefRunFor(String(exec.agent?.id ?? ''), args.runId)
      if (!id) return 'No runs yet in this conversation.'
      return service.waitForChange(id, timeoutSeconds * 1000, exec.signal, { ...(args.afterSeq !== undefined ? { afterSeq: args.afterSeq } : {}), ...(args.mode !== undefined ? { mode: args.mode as WaitMode } : {}), ...(args.maxChars !== undefined ? { maxChars: args.maxChars } : {}) })
    },
  }))

  const disposers: Array<() => void> = []
  const dispose = (): void => {
    const errors: unknown[] = []
    for (const remove of disposers.splice(0).reverse()) {
      try { remove() } catch (error) { errors.push(error) }
    }
    if (errors.length > 0) throw new AggregateError(errors, 'swarm tool cleanup failed')
  }
  try {
    for (const definition of definitions) disposers.push(tools.register(definition))
  } catch (error) {
    try { dispose() } catch (cleanup) { throw new AggregateError([error, cleanup], 'swarm tool registration and rollback failed') }
    throw error
  }
  return dispose
}

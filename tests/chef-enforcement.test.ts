import { createHash } from 'node:crypto'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as plugin from '../src/index.js'
import { ChefDesk } from '../src/chef/desk.js'
import type { SwarmService } from '../src/service.js'
import type { HostSubagents } from '../src/dispatch/host.js'
import type { DispatchInput, TaskSpec } from '../src/domain/types.js'
import { loadRoleSkill, type HostSkills } from '../src/dispatch/skills.js'

const roots: string[] = []
const contexts: Context[] = []

afterEach(async () => {
  for (const ctx of contexts.splice(0)) ctx.registry.delete(plugin)
  // Allow Cordis to release the event log after the last child disposes.
  await new Promise(resolve => setImmediate(resolve))
  for (const dir of roots.splice(0)) rmSync(dir, { recursive: true, force: true })
})

async function confirmScope(desk:ChefDesk){
  const p=(await desk.read('lead')).plan!
  const base={action:'interview',sessionId:'lead',id:p.id}
  const round=(await desk.mutate({...base,revision:p.revision,decision:{round:'scope',answers:[p.answer!]}})).plan!
  return (await desk.mutate({...base,revision:round.revision,decision:{round:'followUps',answers:round.interview!.followUps.map(q=>q.answer)}})).plan!
}

async function fixture() {
  const dir = mkdtempSync(join(tmpdir(), 'chef-enforcement-'))
  roots.push(dir)
  const ctx = new Context()
  contexts.push(ctx)
  const parent = { id: 'lead', session: { header: { id: 'lead', cwd: dir } }, options: { provider: 'parent', model: 'default' } } as unknown as Agent
  const anchor = { ...parent, id: 'anchor', session: { header: { id: 'anchor', cwd: dir } } }
  const worker = { id: 'worker', session: { header: { id: 'worker', cwd: dir, origin: 'subagent' } } }
  const otherChats = new Map<string, unknown>()
  const archivedSessionIds: string[] = []
  ctx.reflect.provide('workspaceRegistry', { archivedSessionIds } as never)
  ctx.reflect.provide('agents', {
    get: (id: string) => id === 'lead' ? parent : id === 'worker' ? worker : otherChats.get(id),
    create: async () => ({ agent: anchor, dispose: async () => {} }),
  } as never)
  const permissions = { mode: 'workspace-write', workspaceRoot: dir }
  ctx.reflect.provide('sandboxPolicy', { resolve: () => permissions } as never)

  const summaries = ['tdd', 'debug', 'audit'].map(name => {
    const path = join(dir, name)
    mkdirSync(path)
    writeFileSync(join(path, 'SKILL.md'), 'Instructions for ' + name)
    writeFileSync(join(path, 'example.md'), 'Example for ' + name)
    return {
      name, source: 'user-dsh', provider: 'filesystem', resourceBase: { kind: 'directory', path },
      invocation: { modelInvocable: true, userInvocable: true },
    }
  })
  const skills: HostSkills = {
    list: async () => summaries,
    get: async name => {
      const entry = summaries.find(summary => summary.name === name)
      return entry && { ...entry, content: readFileSync(join(entry.resourceBase.path, 'SKILL.md'), 'utf8') }
    },
  }
  ctx.reflect.provide('skills', skills as never)
  const results: string[] = []
  const start = vi.fn<NonNullable<HostSubagents['startActivation']>>(async spec => {
    const diagnostic = results.shift()
    return {
      childId: spec.childId, dispose: async () => {},
      result: Promise.resolve({ stopReason: diagnostic ? 'error' : 'completed', output: [{ type: 'text', text: 'Checked' }], diagnostic }),
    }
  })
  ctx.reflect.provide('subagents', { startActivation: start } as never)
  await ctx.plugin(plugin, {
    storageDir: join(dir, 'store'), maxSubagentDepth: 0, requireArchitectReview: true, requireManualEndorsement: false,
    spawnStaggerMs: 0, retryBackoffBaseMs: 0, maxRetries: 2, circuitBreakerThreshold: 0,
  })
  const traced = ctx.get('chef') as Record<symbol, unknown>
  const service = traced[Symbol.for('cordis.original')] as SwarmService
  const table = service.duty.get()
  table.roles.builder.attachment = { name: 'hints.md', content: 'Remember the acceptance criteria' }
  table.roles.builder.fallbacks = [{ provider: 'forbidden', model: 'fallback' }]
  service.setDutyTable(table, 'test')
  const role = { ...service.duty.role('builder')!, provider: 'chosen', model: 'specific', fallbacks: [] }
  const [skill, helper1, helper2] = await Promise.all((await service.listSkills()).map(ref => service.chefPin('lead', role, ref)))
  const step: TaskSpec = {
    id: 'verify', role: 'builder', subject: 'Check code', description: 'Exercise the main path', reviewGate: 'human',
    chef: { planId: 'plan-1', revision: 3, role: { ...role, skill }, helpers: [helper1, helper2] },
  }
  const input: DispatchInput = { title: 'Test', spec: 'Target', tasks: [step] }
  const task = () => service.snapshot().tasks[0]
  return { dir, service, parent, worker, input, task, start, skills, summaries, permissions, results, ctx, otherChats, archivedSessionIds }
}

describe('approved Chef execution', () => {
  it('recovers an approved result from an archived chat without repeating work or transferring ownership', async () => {
    const { dir, parent, service, task, input, start, otherChats, archivedSessionIds } = await fixture()
    const { runId } = service.dispatchChef(input, parent)
    const current = () => service.snapshot().runs[0]
    const followup = vi.fn<(message: { id: string }) => void>()
    for (const [id, cwd] of [['other', dir], ['unrelated', join(dir, 'elsewhere')]]) {
      otherChats.set(id, { id, session: { header: { id, cwd } }, followup })
    }
    service.endorse(runId)
    await vi.waitFor(() => expect(task().status).toBe('reviewing'))
    archivedSessionIds.push('lead')
    const waiting = task()
    const observed = { attemptId: waiting.attemptId!, reviewEpisode: waiting.reviewEpisode!, artifactDigest: waiting.artifactDigest! }
    expect(() => service.review(runId, 'verify', 'approve', observed, undefined, undefined, 'unrelated')).toThrow(/same workspace/)
    expect(task().status).toBe('reviewing')
    service.review(runId, 'verify', 'approve', observed)
    await vi.waitFor(() => expect(current().status).toBe('completed'))
    expect(current()).toMatchObject({ noticeTargetState:'archived', notice:{state:'unavailable'} })
    const completed = current().completedAt!
    const relay = () => service.routeChefNotice(runId, 'other', completed)
    for (const id of ['worker', 'lead', 'unrelated', 'absent']) {
      expect(() => service.routeChefNotice(runId, id, completed)).toThrow(/same workspace/)
    }
    expect(() => service.routeChefNotice(runId, 'other', completed - 1)).toThrow(/changed/)
    expect(() => service.routeChefNotice(runId, 'other')).toThrow(/no longer active/)
    expect(followup).not.toHaveBeenCalled()
    relay()
    relay()
    expect(followup).toHaveBeenCalledOnce()
    const first = followup.mock.calls[0][0].id
    service.noticeReceipt('lead', first, 'delivered')
    expect(current().notice?.state).toBe('queued')
    service.noticeReceipt('other', first, 'blocked')
    expect(current().notice?.state).toBe('blocked')
    relay()
    const second = followup.mock.calls[1][0].id
    service.noticeReceipt('other', first, 'delivered')
    expect(current().notice?.state).toBe('queued')
    service.noticeReceipt('other', second, 'delivered')
    service.noticeReceipt('other', second, 'blocked')
    expect(current().notice?.state).toBe('delivered')
    relay()
    expect(followup).toHaveBeenCalledTimes(2)
    otherChats.set('third',{id:'third',session:{header:{id:'third',cwd:dir}},followup})
    service.routeChefNotice(runId,'third',completed)
    expect(followup).toHaveBeenCalledTimes(3)
    relay()
    expect(followup).toHaveBeenCalledTimes(3)
    otherChats.set('afterRestart',{id:'afterRestart',session:{header:{id:'afterRestart',cwd:dir}},followup})
    service.events.append('notice/status',{runId,data:{sessionId:'afterRestart',outcome:'completed',state:'queued',id:'previous-process'}})
    expect(current().notice?.state).toBe('unconfirmed')
    service.routeChefNotice(runId,'afterRestart',completed)
    service.routeChefNotice(runId,'afterRestart',completed)
    expect(followup).toHaveBeenCalledTimes(4)
    expect(start).toHaveBeenCalledOnce()
    expect(() => service.chefRunFor('other', runId)).toThrow(/outside/)
    expect(current().dispatch?.sessionId).toBe('lead')
  })

  it('selects methods from the effective worker preset and the active parent context', async()=>{
    const {parent,service,skills,summaries,ctx,dir}=await fixture()
    const child={id:'separate'}
    ctx.reflect.provide('agentPresets',{acquireScope:async(preset?:string)=>({key:preset==='separate'?child:{},[Symbol.asyncDispose]:async()=>{}})} as never)
    skills.list=async ({scope})=>scope===child?[summaries[2]]:scope===parent?[summaries[0]]:[summaries[1]]
    const table=service.duty.get()
    table.roles.reviewer.agentPreset='separate'
    service.setDutyTable(table,'test')
    const desk=new ChefDesk(service,join(dir,'store'),ctx)
    const catalog=JSON.parse(await desk.catalog(parent))
    expect(catalog.skills).toEqual(['tdd'])
    expect(catalog.roleDefaults.reviewer.skills).toEqual(['audit'])
    const plan=await desk.suggest(parent,'Build a small offline task manager from scratch',{workflow:'create',steps:{review:{skill:'audit'}}})
    expect((await desk.read('lead')).plan?.issues).toEqual([])
    expect(plan).toContain('audit')
  })
  it('pins all guidance, prevents duplicate dispatch and keeps the final decision human', async () => {
    const { parent, service, input, task, start } = await fixture()
    const run = service.dispatchChef(input, parent)
    expect(run.taskCount).toBe(1)
    expect(service.chefRunFor('lead')).toBe(run.runId)
    expect(service.chefRunFor('other')).toBeUndefined()
    expect(() => service.chefRunFor('other', run.runId)).toThrow(/outside/)
    expect(service.dispatchChef(input, parent).runId).toBe(run.runId)
    const changed = structuredClone(input)
    changed.tasks[0].chef!.revision++
    expect(() => service.dispatchChef(changed, parent)).toThrow(/already bound/)
    expect(() => service.dispatch(input, parent)).toThrow(/approved Chef plan/)
    expect(service.chefParent('worker')).toBeUndefined()
    expect(service.chefParent('lead')).toBe(parent)
    input.tasks[0].chef!.role.model = 'mutated'
    task().chef!.role.model = 'snapshot-mutation'
    expect(task().chef!.role.model).toBe('specific')
    service.renameRun(run.runId, 'Display-only title')
    service.endorse(run.runId)
    await vi.waitFor(() => expect(task().status).toBe('reviewing'))
    expect(start).toHaveBeenCalledOnce()
    const [activation] = start.mock.calls[0]
    expect(activation.agentOptions).toMatchObject({ provider: 'chosen', model: 'specific' })
    expect(activation.maxDepth).toBe(1)
    const prompt = activation.prompt.map(block => block.text).join('\n')
    expect(prompt).toMatch(/Primary skill[\s\S]*Instructions for tdd[\s\S]*Supporting skill[\s\S]*Instructions for debug[\s\S]*Instructions for audit[\s\S]*Remember the acceptance criteria/)
    expect(prompt).not.toContain('Example for')
    expect(prompt).not.toContain('Display-only title')
    expect(prompt).toContain('plan plan-1, revision 3')
    expect(() => service.completeTaskExternally(run.runId, 'verify', 'lead', 'skip')).toThrow(/cannot be completed externally/)
    expect(() => service.review(run.runId, 'verify', 'approve')).toThrow(/stale/)
    const waiting = task()
    service.review(run.runId, 'verify', 'approve', { attemptId: waiting.attemptId!, reviewEpisode: waiting.reviewEpisode!, artifactDigest: waiting.artifactDigest! })
    await vi.waitFor(() => expect(service.snapshot().runs[0].status).toBe('completed'))
    expect(service.dispatchChef(input, parent).runId).toBe(run.runId)
    expect(start).toHaveBeenCalledOnce()
  })

  it('follows the approved draft through planning, implementation, independent review and the operator gate', async () => {
    const { service, ctx, dir, parent, start } = await fixture()
    const desk = new ChefDesk(service, join(dir, 'store'), ctx)
    await desk.suggest(parent, 'Add a validation rule', { workflow: 'feature', layers:{grill:false,verify:false,visual:false}, steps: { build: { skill: 'tdd', helper1: 'debug' } } })
    const suggested = (await desk.read('lead')).plan!
    expect(suggested.layers?.grill).toBe(true)
    // The owner may explicitly select the short flow. A parent cannot do this on their behalf.
    const draft = (await desk.mutate({sessionId:'lead',id:suggested.id,revision:suggested.revision,
      action:'layers',layers:{grill:false,verify:false,visual:false}})).plan!
    expect(draft.interview).toBeUndefined()
    expect(draft.issues).toEqual([])
    expect(start).not.toHaveBeenCalled()
    const approve = { action: 'start', sessionId: 'lead', id: draft.id, revision: draft.revision }
    const run = (await desk.mutate(approve)).plan!
    expect(run.runId).toBeTruthy()
    expect((await desk.mutate(approve)).plan?.runId).toBe(run.runId)
    await vi.waitFor(() => expect(service.snapshot().tasks.at(-1)?.status).toBe('reviewing'))
    const steps = service.snapshot().tasks
    expect(steps.map(step => step.role)).toEqual(['architect', 'builder', 'reviewer'])
    expect(steps.map(step => step.acceptanceState)).toEqual(['accepted', 'accepted', 'pending'])
    expect(steps.every(step => step.chef?.planId === draft.id)).toBe(true)
    expect(steps[2].humanReview).toBe(true)
    expect(start).toHaveBeenCalledTimes(3)
    const buildPrompt = start.mock.calls[1][0].prompt.map(b => b.text).join('\n')
    expect(buildPrompt).toContain('Instructions for tdd')
    expect(buildPrompt).toContain('Instructions for debug')
    expect(buildPrompt).toContain('plan: Checked')
    expect(start.mock.calls[2][0].prompt.at(-1)?.text).toContain('build: Checked')
  })

  it('reopens the committed plan after the host restarts without duplicating work', async () => {
    const { service, input, parent, ctx, dir, start } = await fixture()
    const run = service.dispatchChef(input, parent)
    ctx.registry.delete(plugin)
    await new Promise(resolve => setImmediate(resolve))
    await ctx.plugin(plugin, { storageDir: join(dir, 'store') })
    const restarted = (ctx.get('chef') as Record<symbol, unknown>)[Symbol.for('cordis.original')] as SwarmService
    expect(restarted.dispatchChef(input, parent)).toMatchObject({ runId: run.runId, taskCount: 1 })
    expect(restarted.snapshot().tasks[0].chef?.helpers).toEqual(input.tasks[0].chef!.helpers)
    restarted.endorse(run.runId)
    await vi.waitFor(() => expect(restarted.snapshot().tasks[0].status).toBe('reviewing'))
    expect(start).toHaveBeenCalledOnce()
  })

  it('stops an in-flight route change even if a host swallows the rejection', async () => {
    const { service, input, parent, task, start } = await fixture()
    start.mockImplementationOnce(async spec => {
      expect(() => service.beginObservedRequest(spec.childId, { provider: 'other', model: 'substituted' })).toThrow(/approved Chef model/)
      return { childId: spec.childId, dispose: async () => {}, result: Promise.resolve({ stopReason: 'completed', output: [] }) }
    })
    service.dispatchChef({ ...input, endorse: true }, parent)
    await vi.waitFor(() => expect(task().status).toBe('blocked'))
    expect(task().blockedReason).toMatch(/approved Chef model/)
    expect(start).toHaveBeenCalledOnce()
  })

  it('checks provider eligibility, companion changes and links before delivering guidance', async () => {
    const { dir, service, parent, input, task, start, skills, summaries } = await fixture()
    const ref = input.tasks[0].chef!.role.skill!
    const signal = new AbortController().signal
    summaries[0].invocation.userInvocable = false
    await expect(loadRoleSkill(skills, ref, signal)).rejects.toThrow(/unavailable/)
    summaries[0].invocation.userInvocable = true
    symlinkSync(join(dir, 'debug'), join(dir, 'tdd', 'outside'))
    await expect(loadRoleSkill(skills, ref, signal)).rejects.toThrow(/Cannot verify/)
    rmSync(join(dir, 'tdd', 'outside'))
    const run = service.dispatchChef(input, parent)
    writeFileSync(join(dir, 'debug', 'example.md'), 'Changed companion')
    service.endorse(run.runId)
    await vi.waitFor(() => expect(task().status).toBe('blocked'))
    expect(task().acceptanceState).toBe('held')
    expect(task().blockedReason).toMatch(/debug.*changed/)
    expect(start).not.toHaveBeenCalled()
  })

  it.each(['roster', 'permissions', 'skill'] as const)('holds after %s drift and never substitutes another worker', async change => {
    const { service, input, parent, permissions, task, start, dir } = await fixture()
    const run = service.dispatchChef(input, parent)
    if (change === 'roster') {
      const table = service.duty.get()
      table.roles.builder.persona = 'Different worker'
      service.setDutyTable(table, 'test')
    }
    if (change === 'permissions') permissions.mode = 'read-only'
    if (change === 'skill') writeFileSync(join(dir, 'tdd', 'SKILL.md'), 'New instructions')
    service.endorse(run.runId)
    await vi.waitFor(() => expect(task().status).toBe('blocked'))
    expect(task().acceptanceState).toBe('held')
    expect(task().blockedReason).toMatch(/changed/)
    expect(start).not.toHaveBeenCalled()
  })

  it('tries only the approved route and rechecks skill content on manual retry', async () => {
    const { service, input, parent, task, start, results, dir } = await fixture()
    results.push('temporary failure')
    const run = service.dispatchChef({ ...input, endorse: true }, parent)
    await vi.waitFor(() => expect(task().status).toBe('reviewing'))
    expect(start.mock.calls.map(([spec]) => spec.agentOptions?.model)).toEqual(['specific', 'specific'])
    const waiting = task()
    writeFileSync(join(dir, 'audit', 'SKILL.md'), 'Unapproved instructions')
    service.review(run.runId, 'verify', 'reject', { attemptId: waiting.attemptId!, reviewEpisode: waiting.reviewEpisode!, artifactDigest: waiting.artifactDigest! })
    await vi.waitFor(() => expect(task().status).toBe('blocked'))
    expect(task().blockedReason).toMatch(/audit.*changed/)
    expect(start).toHaveBeenCalledTimes(2)
  })

  it('blocks on unsupported effort instead of silently dropping the pin', async () => {
    const { service, input, parent, task, start, results } = await fixture()
    input.tasks[0].chef!.role.reasoningEffort = 'high'
    results.push('UNSUPPORTED_REASONING_EFFORT')
    service.dispatchChef({ ...input, endorse: true }, parent)
    await vi.waitFor(() => expect(task().status).toBe('blocked'))
    expect(task().blockedReason).toMatch(/effort/)
    expect(start.mock.calls.length).toBeLessThanOrEqual(1)
    for (const [activation] of start.mock.calls) expect(activation.agentOptions?.reasoningEffort).toBe('high')
  })

  it('rejects injected route overrides, nested reviews, unwired helpers and alternate presets', async () => {
    const { service, input, parent } = await fixture()
    for (const mutate of [
      (step: TaskSpec) => { step.model = { provider: 'other', model: 'other' } },
      (step: TaskSpec) => { step.reviewBy = 'builder' },
      (step: TaskSpec) => { delete step.chef!.helpers[0].digest },
      (step: TaskSpec) => { step.chef!.role.agentPreset = 'other' },
      (step: TaskSpec) => { step.chef!.role.fallbacks = [{ provider: 'other', model: 'other' }] },
      (step: TaskSpec) => { delete step.reviewGate },
    ]) {
      const bad = structuredClone(input)
      mutate(bad.tasks[0])
      expect(() => service.dispatchChef(bad, parent)).toThrow()
    }
    expect(service.snapshot().runs).toHaveLength(0)
  })
})

describe('Chef approval safety and repairs', () => {
  it('blocks a pre-upgrade parent route even with a matching roster digest, then starts only the reviewed refresh', async () => {
    const {service,ctx,dir,parent,start}=await fixture()
    const table=service.duty.get()
    for(const role of Object.values(table.roles))Object.assign(role,{provider:'official',model:'flash',reasoningEffort:'max'})
    service.setDutyTable(table,'test')
    const root=join(dir,'store')
    const desk=new ChefDesk(service,root,ctx)
    const catalog=JSON.parse(await desk.catalog(parent))
    expect(catalog.roleDefaults.builder).toEqual({model:'official/flash',effort:'max'})
    expect(catalog.roles).toContain('builder')
    expect(JSON.stringify(catalog)).not.toContain('Remember the acceptance criteria')
    expect(JSON.stringify(catalog)).not.toContain('hints.md')
    const reply=await desk.suggest(parent,'Fix duplicate exports',{workflow:'bug',steps:{build:{model:'parent/default',effort:'high'}}})
    expect(reply).toContain('Model source: Roster · Effort: max · Effort source: Roster')
    const draft=await confirmScope(desk)
    const file=join(root,'plans',createHash('sha256').update(JSON.stringify('lead')).digest('hex')+'.json')
    const legacy=JSON.parse(readFileSync(file,'utf8'))
    const old=legacy.plan.steps.find((s:{id:string})=>s.id==='build')
    old.model={value:'parent/default',mode:'auto',why:'Recommended by the parent agent.'}
    old.effort={...old.model,value:'high'}
    writeFileSync(file,JSON.stringify(legacy))
    const base={sessionId:'lead',id:draft.id,revision:draft.revision}
    const issue=(await desk.read('lead')).plan!.issues.join(' ')
    expect(issue).toContain('Auto model differs from Roster')
    await expect(desk.mutate({...base,action:'start'})).rejects.toThrow(/Refresh Auto/)
    expect(start).not.toHaveBeenCalled()
    expect(service.snapshot().runs).toHaveLength(0)
    const next=(await desk.mutate({...base,action:'refresh'})).plan!
    expect(next.interview?.confirmedAt).toBe(draft.interview?.confirmedAt)
    expect(next.issues).toEqual([])
    expect(next.steps.every(s=>s.model.value==='official/flash' && s.effort.value==='max')).toBe(true)
    await expect(desk.mutate({...base,action:'start'})).rejects.toThrow(/changed/)
    const run=(await desk.mutate({...base,action:'start',revision:next.revision})).plan!
    await vi.waitFor(()=>expect(start).toHaveBeenCalledTimes(next.steps.length))
    for(const [spec] of start.mock.calls)expect(spec.agentOptions).toMatchObject({provider:'official',model:'flash',reasoningEffort:'max'})
    expect(run.runId).toBeTruthy()
    const newer=service.duty.get()
    newer.roles.builder.model='new-model'
    service.setDutyTable(newer,'test')
    const history=(await desk.read('lead')).plan!
    expect(history.issues).toEqual([])
    expect(history.steps.every(s=>s.model.value==='official/flash')).toBe(true)
  })

  it('binds acceptance to exact file bytes and reruns build and the downstream proof and review with feedback', async () => {
    const { service, ctx, dir, parent, start } = await fixture()
    const desk = new ChefDesk(service, join(dir, 'store'), ctx)
    writeFileSync(join(dir, 'out.txt'), 'before')
    await desk.suggest(parent, 'Fix duplicate exports', { workflow: 'bug' })
    const draft = (await desk.read('lead')).plan!
    const initial = { sessionId: 'lead', id: draft.id, revision: draft.revision }
    for (const files of [['../outside'], ['/tmp/file'], ['.git/config'], ['path\u0000name']]) {
      await expect(desk.mutate({ ...initial, action: 'evidence', files })).rejects.toThrow(/relative/)
    }
    const amended = (await desk.mutate({ ...initial, action: 'evidence', files: ['out.txt'] })).plan!
    const run = (await desk.mutate({ ...initial, action: 'start', revision: (await confirmScope(desk)).revision })).plan!
    const review = () => service.snapshot().tasks.find(t => t.id === 'review')!
    await vi.waitFor(() => expect(review().humanReview).toBe(true))
    const obs = () => ({ attemptId: review().attemptId!, reviewEpisode: review().reviewEpisode!, artifactDigest: review().artifactDigest! })
    const old = obs()
    writeFileSync(join(dir, 'out.txt'), 'after')
    expect(() => service.review(run.runId!, 'review', 'approve', old)).toThrow(/changed/)
    expect(() => service.review(run.runId!, 'review', 'reject', old)).toThrow(/builder/)
    service.review(run.runId!, 'review', 'reject', old, 'owner', 'Check the double click.')
    await vi.waitFor(() => expect(review().humanReview).toBe(true))
    expect(start).toHaveBeenCalledTimes(8)
    expect(JSON.stringify(start.mock.calls[5]![0].prompt)).toContain('Check the double click.')
    expect(obs().attemptId).not.toBe(old.attemptId)
    expect(obs().artifactDigest).not.toBe(old.artifactDigest)
    expect(() => service.review(run.runId!, 'review', 'approve', old)).toThrow(/stale/)
    expect(()=>service.review(run.runId!, 'review', 'approve', obs())).toThrow(/lack evidence/)
    service.review(run.runId!, 'review', 'approve', {...obs(),confirmChecks:true,checkNote:'Rechecked the export by hand.'})
    await vi.waitFor(() => expect(service.snapshot().runs[0]!.status).toBe('completed'))
  })
  it('reopens Grill Me when explicit verification files change and preserves it when they stay the same', async () => {
    const {service, ctx, dir, parent, start} = await fixture()
    const desk = new ChefDesk(service, join(dir, 'store'), ctx)
    await desk.suggest(parent, 'Fix duplicate exports', {workflow:'bug'})
    let plan = await confirmScope(desk)
    const request = () => ({sessionId:'lead', id:plan.id, revision:plan.revision})
    const files = async (files:string[]) => (await desk.mutate({...request(),action:'evidence',files})).plan!
    plan = await files(['report.txt'])
    expect(plan.interview?.confirmedAt).toBeUndefined()
    await expect(desk.mutate({...request(),action:'start'})).rejects.toThrow(/Grill Me/)
    plan = await confirmScope(desk)
    plan = await files(['report.txt'])
    expect(plan.interview?.confirmedAt).toBeTruthy()
    plan = await files([])
    expect(plan.interview?.confirmedAt).toBeUndefined()
    expect(start).not.toHaveBeenCalled()
  })
  it('routes missing required files back to the writer and forbids approval until a new review', async () => {
    const { service, ctx, dir, parent } = await fixture()
    const desk = new ChefDesk(service, join(dir, 'store'), ctx)
    await desk.suggest(parent, 'Fix the export')
    const draft = (await desk.read('lead')).plan!
    const edit = { sessionId: 'lead', id: draft.id, revision: draft.revision }
    const next = (await desk.mutate({ ...edit, action: 'evidence', files: ['missing.txt'] })).plan!
    await desk.mutate({ ...edit, action: 'start', revision: (await confirmScope(desk)).revision })
    const review=()=>service.snapshot().tasks.at(-1)!
    await vi.waitFor(() => expect(review().artifactState).toBe('invalid'))
    const t=review()
    expect(t.status).toBe('reviewing')
    const seen={attemptId:t.attemptId!,reviewEpisode:t.reviewEpisode!,artifactDigest:t.artifactDigest!,confirmUnbound:true,confirmChecks:true,checkNote:'Inspected'}
    expect(()=>service.review(t.runId,t.id,'approve',seen)).toThrow(/required/i)
    writeFileSync(join(dir,'missing.txt'),'added after the review')
    expect(()=>service.review(t.runId,t.id,'approve',seen)).toThrow()
    service.review(t.runId,t.id,'reject',seen,'peer:test','Restore the missing deliverable.')
    await vi.waitFor(()=>expect(review().humanReview).toBe(true))
    expect(review().artifactState).toBe('valid')
    expect(review().attemptId).not.toBe(t.attemptId)
    expect(service.snapshot().tasks.find(s=>s.id==='build')?.attempts).toBe(2)
  })
  it('rejects stale or revoked starts, hidden fields, cross-session edits and a changed locked bundle', async () => {
    const { service, ctx, dir, parent, start } = await fixture()
    const desk = new ChefDesk(service, join(dir, 'store'), ctx)
    await desk.suggest(parent, 'Fix the export')
    const state = await desk.read('lead')
    expect(state.options.roles.builder.attachment).toBeUndefined()
    expect(state.options.roles.builder.persona).toBeUndefined()
    const edit = { sessionId: 'lead', id: state.plan!.id, revision: state.plan!.revision }
    const locked = (await desk.mutate({ ...edit, action: 'edit', edits: [{step:'build', field:'skill', mode:'locked'}] })).plan!
    await expect(desk.mutate({ ...edit, action: 'start' })).rejects.toThrow(/changed/)
    const launch = { ...edit, revision: locked.revision, action: 'start' }
    await expect(desk.mutate({ ...launch, sessionId:'other' })).rejects.toThrow(/changed/)
    await expect(desk.mutate({ ...launch, command:'echo bad' })).rejects.toThrow(/unknown field/)
    await expect(desk.mutate(launch, () => {throw new Error('revoked')})).rejects.toThrow(/revoked/)
    writeFileSync(join(dir, 'tdd', 'example.md'), 'replacement')
    await expect(desk.mutate(launch)).rejects.toThrow(/Skill changed/)
    const refreshed = (await desk.mutate({ ...launch, action: 'refresh' })).plan!
    expect(refreshed.issues.join(' ')).toContain('Skill changed')
    expect(start).not.toHaveBeenCalled()
  })
})

it('recovers an interrupted build without rerunning planning or changing the approved reviewer', async () => {
  const { service, ctx, dir, parent, start } = await fixture()
  const desk = new ChefDesk(service, join(dir, 'store'), ctx)
  await desk.suggest(parent, 'Create a new interactive app', { workflow: 'create', steps: { build: { skill: 'tdd' } } })
  writeFileSync(join(dir,'index.html'),'<h1>Recovered</h1>')
  const draft = (await desk.read('lead')).plan!
  const original = start.getMockImplementation()!
  let broken = true
  start.mockImplementation(async spec => {
    if (!broken || start.mock.calls.length === 1) return original(spec)
    service.recordChildFailure(spec.childId, { code: 'TRANSPORT' })
    return { childId: spec.childId, dispose: async () => {},
      result: Promise.resolve({ stopReason: 'error', output: [], diagnostic: 'stream ended' }) }
  })
  const run = (await desk.mutate({ action: 'start', sessionId: 'lead', id: draft.id, revision: (await confirmScope(desk)).revision })).plan!
  await vi.waitFor(() => expect(service.snapshot().runs[0].status).toBe('failed'), { timeout: 3000 })
  const [plan, build, , review] = service.snapshot().tasks
  expect(plan.acceptanceState).toBe('accepted')
  expect(build).toMatchObject({ status: 'failed', interruption: 'TRANSPORT', acceptanceState: 'pending' })
  expect(review).toMatchObject({ status: 'blocked' })
  const frozen = review.chef!.role
  expect(() => service.retryTask(run.runId!, review.id, 'lead', review)).toThrow(/prerequisite/)
  const table = service.duty.get()
  table.roles.reviewer.provider = 'parent'
  table.roles.reviewer.model = 'changed-default'
  table.roles.reviewer.reasoningEffort = 'low'
  service.setDutyTable(table, 'test')
  broken = false
  const before = start.mock.calls.length
  service.retryTask(run.runId!, build.id, 'lead', build)
  expect(service.snapshot().runs[0].report).toBeUndefined()
  expect(() => service.retryTask(run.runId!, build.id, 'lead', build)).toThrow()
  await vi.waitFor(() => expect(service.snapshot().tasks[3].status).toBe('reviewing'), { timeout: 3000 })
  expect(start).toHaveBeenCalledTimes(before + 3)
  const recovery = start.mock.calls[before][0].prompt.map(b => b.text).join('\n')
  expect(recovery).toContain('Resume from verified work')
  expect(recovery).toContain('launchable entry point')
  expect(recovery).toContain('TRANSPORT')
  expect(start.mock.calls[1][0].prompt.map(b => b.text).join('\n')).not.toContain('Recovery from a previous attempt')
  expect(start.mock.calls[before + 2][0].agentOptions).toMatchObject({ provider: frozen.provider, model: frozen.model })
  const steps = service.snapshot().tasks
  expect(steps[0].attempts).toBe(1)
  expect(steps[1].interruption).toBeUndefined()
  expect(steps[3].humanReview).toBe(true)
  const last = steps[3]
  service.review(run.runId!, last.id, 'approve', { attemptId: last.attemptId!, reviewEpisode: last.reviewEpisode!, artifactDigest: last.artifactDigest!,confirmChecks:true,checkNote:'Reviewed the recovered example independently.' })
  await vi.waitFor(() => expect(service.snapshot().runs[0].status).toBe('completed'))
})

it('makes Grill Me an owner-only, two-round gate, including after a parent refresh',async()=>{
  const {service,ctx,dir,parent,start}=await fixture()
  const desk=new ChefDesk(service,join(dir,'store'),ctx)
  const goal='Build a campus map'
  await desk.suggest(parent,goal,{question:'New directory?',answer:'New folder',project:'map',timing:{buildMinutes:110}})
  let p=(await desk.read('lead')).plan!
  const base=()=>({sessionId:'lead',id:p.id,revision:p.revision})
  const launch=()=>desk.mutate({...base(),action:'start'})
  expect(p.control?.buildMinutes).toBe(110)
  await expect(launch()).rejects.toThrow(/Grill Me/)
  await expect(desk.mutate({...base(),action:'interview',decision:{round:'followUps',answers:['ok']}})).rejects.toThrow()
  await expect(desk.suggest(parent,goal,{control:{mode:'autonomous'}} as never)).rejects.toThrow()
  p=(await desk.mutate({...base(),action:'interview',decision:{round:'scope',answers:['Separate directory']}})).plan!
  await expect(launch()).rejects.toThrow(/Grill Me/)
  p=(await desk.mutate({...base(),action:'controls',control:{...p.control,buildMinutes:95,locked:['buildMinutes']}})).plan!
  await desk.suggest(parent,goal,{layers:{grill:false,verify:true,visual:true},timing:{buildMinutes:180}})
  p=(await desk.read('lead')).plan!
  expect(p.control?.buildMinutes).toBe(95)
  expect(p.layers?.grill).toBe(true)
  p=await confirmScope(desk)
  expect(p.interview?.confirmedAt).toBeTruthy()
  await desk.suggest(parent,goal,{question:'Replace the existing project?'})
  p=(await desk.read('lead')).plan!
  expect(p.interview?.confirmedAt).toBeUndefined()
  await expect(launch()).rejects.toThrow(/Grill Me/)
  expect(start).not.toHaveBeenCalled()
})

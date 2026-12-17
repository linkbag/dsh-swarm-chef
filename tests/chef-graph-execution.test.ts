import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as plugin from '../src/index.js'
import type { SwarmService } from '../src/service.js'
import type { HostSubagents } from '../src/dispatch/host.js'
import type { TaskSpec } from '../src/domain/types.js'
import { fold } from '../src/domain/projection.js'

const fixtures: { ctx: Context; dir: string }[] = []
afterEach(async () => {
  for (const { ctx, dir } of fixtures.splice(0)) {
    ctx.registry.delete(plugin)
    await new Promise(resolve => setImmediate(resolve))
    rmSync(dir, { recursive: true, force: true })
  }
})

async function fixture(readOnly=false, result=(id:string,call:number)=>'Checked '+id) {
  const dir = mkdtempSync(join(tmpdir(), 'chef-graph-'))
  const root = join(dir, 'app')
  mkdirSync(root)
  const ctx = new Context()
  fixtures.push({ ctx, dir })
  const parent = { id: 'lead', session: { header: { id: 'lead', cwd: root } }, options: { provider: 'local', model: 'chosen' } } as unknown as Agent
  ctx.reflect.provide('sandboxPolicy', { resolve: () => ({ mode: readOnly?'read-only':'workspace-write', workspaceRoot: root }) } as never)
  const calls: string[] = []
  const prompts: string[] = []
  let release!: () => void
  const gate = new Promise<void>(resolve => { release = resolve })
  const host: HostSubagents = {
    startActivation: async spec => {
      const text = spec.prompt.at(-1)!.text
      const id = text.match(/^id: (\S+)$/m)?.[1]!
      calls.push(id)
      prompts.push(text)
      // A provider can return a plausible final message after a deadline abort.
      spec.signal.addEventListener('abort',release,{once:true})
      const wait = id === 'behavior' || id === 'layout' ? gate : Promise.resolve()
      return {
        childId: spec.childId, result: wait.then(() => ({ stopReason: 'completed', output: [{ type: 'text', text: result(id,calls.filter(k=>k===id).length) }] })),
        dispose: async () => { if (spec.signal.aborted) release() },
      }
    },
  }
  ctx.reflect.provide('subagents', host as never)
  await ctx.plugin(plugin, {
    storageDir: join(dir, 'state'), spawnStaggerMs: 0, maxConcurrent: 4, maxTotalConcurrentAgents: 4,
    requireManualEndorsement: false, requireArchitectReview: false, retryBackoffBaseMs: 0,
  })
  const service = (ctx.get('chef') as Record<symbol, unknown>)[Symbol.for('cordis.original')] as SwarmService
  const step = (id: string, kind: string, blockedBy: string[] = []): TaskSpec => {
    const role = kind === 'build' ? 'builder' : kind === 'plan' ? 'architect' : 'reviewer'
    return {
      id, subject: id, description: 'Exercise ' + id, role, blockedBy,
      ...(kind === 'review' ? { reviewGate: 'human' } : {}),
      chef: { planId: 'approved', revision: 7, kind, helpers: [],
        role: { ...service.duty.role(role)!, provider: 'local', model: 'chosen', fallbacks: [] } },
    }
  }
  const launch = (tasks: TaskSpec[]) => service.dispatchChef({ title: 'Graph', spec: 'Check this product', tasks, endorse: true }, parent).runId
  const task = (id: string) => service.snapshot().tasks.find(t => t.id === id)!
  const observed = () => {
    const review = task('decision')
    return { attemptId: review.attemptId!, reviewEpisode: review.reviewEpisode!, artifactDigest: review.artifactDigest! }
  }
  const ready = () => vi.waitFor(() => expect(task('decision').humanReview).toBe(true))
  return { root, service, calls, prompts, release, step, launch, task, observed, ready }
}

describe('Chef repair graph', () => {
  it('fans out dependent checks and fences every stale attempt during repair', async () => {
    const { root, service, calls, prompts, release, step, launch, task, observed, ready } = await fixture()
    writeFileSync(join(root, 'app.ts'), 'first')
    const run = launch([
      step('scope', 'plan'), step('write', 'build', ['scope']),
      step('behavior', 'verify', ['write']), step('layout', 'visual', ['write']),
      step('decision', 'review', ['layout', 'behavior']),
    ])
    await vi.waitFor(() => expect(calls.slice(2).sort()).toEqual(['behavior', 'layout']))
    expect(task('decision').status).toBe('pending')
    expect(task('write').candidate).toMatchObject({ scope: 'project', files: 1 })
    const prior = task('write').candidate
    writeFileSync(join(root, 'added.ts'), 'new')
    release()
    await ready()
    const first = observed()
    expect(() => service.review(run, 'decision', 'approve', { ...first, confirmUnbound: true })).toThrow(/changed/)
    expect(() => service.review(run, 'decision', 'reject', first)).toThrow(/builder/)
    const previous = service.snapshot().tasks
    service.review(run, 'decision', 'reject', first, 'owner', 'Recheck input handling.')
    for (const id of ['write', 'behavior', 'layout', 'decision']) {
      expect(task(id)).toMatchObject({ status: 'pending', attemptRevoked: true, executionState: 'pending' })
      expect(task(id).summary).toBeUndefined()
    }
    expect(task('write').candidate).toBeUndefined()
    const events = service.events.all()
    const last = events.at(-1)!
    const old = previous.find(t => t.id === 'behavior')!
    const staleRepair = structuredClone(last)
    const claims = staleRepair.data!.repairAttempts as { id: string; attemptId: string }[]
    claims.find(claim => claim.id === 'behavior')!.attemptId = 'superseded-worker'
    const stale = fold([...events.slice(0, -1), staleRepair])
    expect(stale.tasks.get(run + '/write')?.status).toBe('completed')
    expect(stale.tasks.get(run + '/decision')?.status).toBe('reviewing')
    const replay = fold([...events, { seq: last.seq + 1, at: last.at + 1, kind: 'task/completed', runId: run,
      taskId: old.id, data: { attemptId: old.attemptId, summary: 'Stale result' } }])
    expect(replay.tasks.get(run + '/behavior')?.status).toBe('pending')
    await ready()
    expect(task('scope').attempts).toBe(1)
    expect(calls).toHaveLength(9)
    expect(prompts[5]).toContain('Recheck input handling.')
    for (const t of service.snapshot().tasks) {
      const oldTask = previous.find(p => p.id === t.id)!
      expect(t.chef).toEqual(oldTask.chef)
      if (t.id !== 'scope') expect(t.attemptId).not.toEqual(oldTask.attemptId)
    }
    expect(task('write').candidate?.digest).not.toBe(prior?.digest)
    expect(() => service.review(run, 'decision', 'approve', first)).toThrow(/stale/)
    service.review(run, 'decision', 'approve', observed())
    await vi.waitFor(() => expect(service.snapshot().runs[0].status).toBe('completed'))
  })

  it('repeats investigations and their join without redoing the original plan or creating a writer', async () => {
    const { service, calls, step, launch, task, observed, ready } = await fixture(true)
    const run = launch([
      step('scope', 'plan'), step('trace', 'investigate', ['scope']), step('measure', 'investigate', ['scope']),
      step('decision', 'review', ['trace', 'measure']),
    ])
    await ready()
    expect(() => service.review(run, 'decision', 'reject', observed())).toThrow(/investigate/)
    service.review(run, 'decision', 'reject', observed(), 'owner', 'Isolate network overhead.')
    await ready()
    expect(calls).toHaveLength(7)
    expect(task('scope').attempts).toBe(1)
    expect(task('trace').attempts).toBe(2)
    expect(task('measure').attempts).toBe(2)
    service.review(run, 'decision', 'approve', observed())
  })

  it('pins a manual exception to the exact project, decision and both digests', async () => {
    const { root, service, step, launch, task, observed, ready } = await fixture()
    const file = join(root, 'app.ts')
    writeFileSync(file, 'first')
    const run = launch([step('write', 'build'), step('decision', 'review', ['write'])])
    await ready()
    const first = observed()
    const inspect = () => service.inspectReview(run, 'decision', first)
    const original = task('write').candidate!
    const sequence = service.events.seq
    expect(inspect()).toMatchObject({status:'same', currentDigest:original.digest, recent:[]})
    expect(() => service.inspectReview(run,'decision',{...first,reviewEpisode:'old'})).toThrow(/stale/)
    writeFileSync(file, 'first // checked')
    const {status, buildDigest, currentDigest, recent} = inspect()
    expect(status).toBe('changed')
    expect(recent).toEqual(['app.ts'])
    expect(buildDigest).toBe(original.digest)
    expect(currentDigest).not.toBe(buildDigest)
    const change = {buildDigest, currentDigest:currentDigest!, reason:'Reviewed comment. Tests passed.'}
    const accept = (data = change, actor = 'peer:test') => service.review(run,'decision','approve',{...first,change:data},actor)
    expect(() => accept(change, 'chef-policy')).toThrow(/owner/)
    expect(() => accept({...change,reason:' '})).toThrow(/reason/)
    expect(() => accept({...change,buildDigest:'0'.repeat(64)})).toThrow(/changed/)
    expect(() => service.review(run,'decision','approve',first,'peer:test')).toThrow(/changed/)
    writeFileSync(file, 'first // revised')
    expect(() => accept()).toThrow(/changed/)
    writeFileSync(file, 'first')
    expect(() => accept()).toThrow(/changed/)
    rmSync(file)
    expect(inspect().status).toBe('unavailable')
    expect(() => accept()).toThrow(/changed/)
    writeFileSync(file, 'first // checked')
    writeFileSync(join(root,'extra.ts'),'extra')
    expect(inspect().status).toBe('blocked')
    expect(() => accept({...change,currentDigest:inspect().currentDigest!})).toThrow(/changed/)
    rmSync(join(root,'extra.ts'))
    expect(service.events.seq).toBe(sequence)
    accept()
    expect(task('decision').acceptanceState).toBe('accepted')
    expect(task('write').candidate).toEqual(original)
    expect(service.events.all().at(-1)?.data).toMatchObject({observed:{change},feedback:expect.stringContaining('Reviewed comment')})
    expect(() => accept()).toThrow(/not awaiting/)
  })

  it('checks selected outputs and verification exceptions independently', async () => {
    const { root, service, step, launch, task, observed, ready } = await fixture()
    const path = join(root, 'deliverable.txt')
    writeFileSync(path, 'A')
    const writer = step('make', 'build')
    writer.chef!.files = ['deliverable.txt']
    const verify = step('test', 'verify', ['make'])
    verify.chef!.check = 'Test the public entry point'
    const run = launch([writer, verify, step('decision', 'review', ['test'])])
    await ready()
    expect(task('make').candidate?.scope).toBe('selected')
    expect(task('test').chef?.check).toBe('Test the public entry point')
    expect(() => service.review(run, 'decision', 'approve', observed())).toThrow(/checks/)
    const exception = { ...observed(), confirmChecks: true, checkNote: 'Owner manually tested locally.' }
    writeFileSync(path, 'B')
    const check = service.inspectReview(run, 'decision', observed())
    expect(check.status).toBe('blocked')
    expect(() => service.review(run, 'decision', 'approve', {...exception, change: {
      buildDigest: check.buildDigest, currentDigest: check.currentDigest!, reason:'Changed required files',
    }}, 'peer:test')).toThrow(/changed/)
    expect(() => service.review(run, 'decision', 'approve', exception)).toThrow(/changed/)
    writeFileSync(path, 'A')
    service.review(run, 'decision', 'approve', exception)
    expect(task('decision').acceptanceState).toBe('accepted')
  })

  it('requires explicit confirmation for an unbound workspace', async () => {
    const { service, step, launch, task, observed, ready } = await fixture()
    const run = launch([step('write', 'build'), step('decision', 'review', ['write'])])
    await ready()
    expect(task('write').candidate?.reason).toBeTruthy()
    expect(() => service.review(run, 'decision', 'approve', observed())).toThrow(/confirm/)
    service.review(run, 'decision', 'approve', { ...observed(), confirmUnbound: true })
  })

  it('rejects more than one build writer', async () => {
    const { step, launch } = await fixture()
    expect(() => launch([step('write', 'build'), step('rewrite', 'build'), step('decision', 'review', ['write','rewrite'])])).toThrow(/one build/)
  })
})

import { defaults } from '../src/chef/controls.js'
describe('Run controls',()=>{
  it.each(['supervised','balanced','autonomous'] as const)('enforces %s with failed evidence, real file binding and rechecks',async mode=>{
    const {root,task,step,launch,release,calls,service}=await fixture(false,(id,n)=>id==='behavior'&&n===1?'CHEF_CHECK FAIL | Reload lost the earned stamp on first visit.':'CHEF_CHECK PASS | Earned one stamp and saw 1 of 8 after reopening with public controls.')
    writeFileSync(join(root,'app.ts'),'sample')
    const steps=[step('write','build'),step('behavior','verify',['write']),step('decision','review',['behavior'])]
    steps.forEach(s=>{s.chef!.control={...defaults,mode};if(s.id!=='write')s.chef!.check='Compare earned stamps after reload'})
    launch(steps)
    release()
    await vi.waitFor(()=>expect(mode==='autonomous'?task('decision').autoAccepted:task('decision').humanReview).toBe(true),{timeout:3000})
    expect(calls.filter(v=>v==='write')).toHaveLength(mode==='supervised'?1:2)
    expect(task('decision').automaticRepairs??0).toBe(mode==='supervised'?0:1)
    expect(task('decision').status).toBe(mode==='autonomous'?'completed':'reviewing')
    expect(service.snapshot().tasks[0].candidate?.digest).toBeTruthy()
  })
  it.each([
    ['clipped', 'x'.repeat(33000) + '\nCHEF_CHECK FAIL | A late failure'],
    ['simulation', 'The browser check was simulated.'],
    ['negative', 'Do not approve. Reload loses changes.'],
    ['negative-zh', '实际浏览器验证未通过。'],
  ])('holds incomplete proof for both policy and ordinary approval (%s)',async (_case,detail)=>{
    const pass='CHEF_CHECK PASS | Reopened the saved item after reload.'
    const {root,service,step,launch,release,task,observed}=await fixture(false,id=>id==='test'?pass+'\n'+detail:pass)
    writeFileSync(join(root,'app.ts'),'sample')
    const steps=[step('write','build'),step('test','verify',['write']),step('decision','review',['test'])]
    for(const s of steps){s.chef!.control={...defaults,mode:'autonomous'};if(s.id!=='write')s.chef!.check='Inspect reload'}
    const run=launch(steps)
    release()
    await vi.waitFor(()=>expect(task('decision').executionState).toBe('succeeded'))
    expect(task('decision').status).toBe('reviewing')
    expect(() => service.review(run, 'decision', 'approve', observed())).toThrow(/checks/)
    service.review(run, 'decision', 'approve',{...observed(),confirmChecks:true,checkNote:'I repeated the reload by hand.'})
    expect(task('decision').acceptanceState).toBe('accepted')
  })
  it.each(['Could not finish. Do not approve. The save path still fails.', 'BLOCKER: Saving loses changes.', '存在阻塞项，保存时会丢数据。'])('keeps a builder blocker visible when both checks pass (%s)', async (message) => {
    const {root,step,launch,release,task}=await fixture(false,id=>id==='write'
      ? message
      : 'CHEF_CHECK PASS | Reopened the saved item after reload.')
    writeFileSync(join(root,'app.ts'),'sample')
    const steps=[step('write','build'),step('test','verify',['write']),step('decision','review',['test'])]
    for(const s of steps){s.chef!.control={...defaults,mode:'autonomous'};if(s.id!=='write')s.chef!.check='Inspect reload'}
    launch(steps);release()
    await vi.waitFor(()=>expect(task('decision').executionState).toBe('succeeded'))
    expect(task('decision').status).toBe('reviewing')
  })
  it('does not infer consent from an inconclusive independent check',async()=>{
    const {root,step,launch,release,task,ready}=await fixture(false,()=> 'CHEF_CHECK UNVERIFIED | No image viewer available.')
    writeFileSync(join(root,'app.ts'),'sample')
    const steps=[step('write','build'),step('behavior','verify',['write']),step('decision','review',['behavior'])]
    for(const s of steps){s.chef!.control={...defaults,mode:'autonomous'};if(s.id!=='write')s.chef!.check='Inspect'}
    launch(steps);release();await ready()
    expect(task('decision').autoAccepted).toBeUndefined()
    expect(task('write').attempts).toBe(1)
  })
})

describe('Chef clock and recovery',()=>{
  it.each(['supervised','balanced'] as const)('drains a late worker and respects %s authority',async mode=>{
    const {root,service,calls,step,launch,task,prompts,release}=await fixture()
    writeFileSync(join(root,'app.ts'),'sample')
    const steps=[step('write','build'),step('behavior','verify',['write']),step('decision','review',['behavior'])]
    for(const s of steps)s.chef!.control={...defaults,mode,reviewMinutes:12,recoveries:1}
    vi.useFakeTimers({toFake:['setTimeout','clearTimeout','Date']})
    try{
      const id=launch(steps)
      const flush=async()=>{for(let i=0;i<30;i++){
        await vi.advanceTimersByTimeAsync(25)
        await new Promise<void>(resolve=>setImmediate(resolve))
      }}
      await flush()
      const pending=task('behavior')
      expect(pending.status).toBe('running')
      const attempt=pending.attemptId!
      const owner = vi.spyOn(service,"chefParent").mockReturnValue({id:"lead"} as Agent)
      expect(pending.attemptDeadlineAt!-pending.attemptStartedAt!).toBeCloseTo(720000,-2)
      expect(()=>service.recoveryAdvice('other',id,'behavior',attempt,'read')).toThrow()
      expect(()=>service.recoveryAdvice('lead',id,'behavior','old','read')).toThrow()
      if(mode==='balanced')service.recoveryAdvice('lead',id,'behavior',attempt,'Keep the test fixture.')
      else expect(()=>service.recoveryAdvice('lead',id,'behavior',attempt,'read')).toThrow()
      owner.mockRestore()
      await vi.advanceTimersByTimeAsync(600_000)
      service.watchdog()
      expect(task('behavior').lastCapture?.summary).toContain('No worker checkpoint')
      expect(task('behavior').checkpointAt).toBeUndefined()
      await vi.advanceTimersByTimeAsync(120_000)
      await flush()
      if(mode==='supervised'){
        expect(task('behavior').blockedReason).toContain('ATTEMPT_TIME_LIMIT')
        expect(calls).toEqual(['write','behavior'])
        const blocked=task('behavior')
        service.retryTask(id,'behavior',undefined,{attemptId:blocked.attemptId,status:blocked.status,attemptRevoked:blocked.attemptRevoked},'owner','Inspect the saved screenshot.')
        await flush()
      }
      expect(calls).toEqual(['write','behavior','behavior','decision'])
      expect(prompts[2]).toContain(mode==='balanced'?'Keep the test fixture.':'Inspect the saved screenshot.')
      expect(prompts[2]).toContain('No worker checkpoint')
      expect(task('behavior').automaticRecoveries??0).toBe(mode==='balanced'?1:0)
      expect(task('decision').humanReview).toBe(true)
      await vi.advanceTimersByTimeAsync(24*3600_000)
      service.watchdog()
      expect(task('decision').humanReview).toBe(true)
      expect(task('decision').autoAccepted).toBeUndefined()
    }finally{release();vi.useRealTimers()}
  })
})

it('extends the live attempt once, then holds it at its new deadline without a second extension',async()=>{
  const {root,service,step,launch,task,calls,release}=await fixture()
  writeFileSync(join(root,'app.ts'),'sample')
  const steps=[step('write','build'),step('behavior','verify',['write']),step('decision','review',['behavior'])]
  for (const s of steps)s.chef!.control={...defaults,reviewMinutes:15,extensionMinutes:8,recoveries:0}
  vi.useFakeTimers({toFake:['setTimeout','clearTimeout','Date']})
  try{
    const id=launch(steps)
    const advance=async(ms:number)=>{
      await vi.advanceTimersByTimeAsync(ms)
      for(let i=0;i<25;i++){
        await vi.advanceTimersByTimeAsync(20)
        await new Promise<void>(resolve=>setImmediate(resolve))
      }
    }
    await advance(0)
    const original=task('behavior')
    expect(original.status).toBe('running')
    await advance(10*60_000)
    const note=(n:number)=>service.events.append('task/heartbeat',{runId:id,taskId:'behavior',
      data:{attemptId:original.attemptId,note:'progress: Verified reload | Evidence: '+n+' tests passed | Next: check links'}})
    note(12)
    await advance(5*60_000)
    expect(task('behavior').attemptDeadlineAt).toBe(original.attemptDeadlineAt!+480000)
    expect(task('behavior').attemptId).toBe(original.attemptId)
    expect(task('behavior').extendedAt).toBeTruthy()
    note(13)
    await advance(8*60_000)
    expect(task('behavior').blockedReason).toContain('ATTEMPT_TIME_LIMIT')
    expect(calls).toEqual(['write','behavior'])
  }finally{release();vi.useRealTimers()}
})

it.each(['CHEF_CHECK PASS | Opened the page and saw the map.\nVisual checks failed.',
  'CHEF_CHECK PASS | Verified key controls on the home page.\n图像检查未通过。',
  'CHEF_CHECK PASS | Confirmed all five tasks after reload.\nCHEF_CHECK FAIL | other result'])
  ('requires a human when evidence contradicts the initial claim · %s',async response=>{
    const {root,step,launch,task,ready,release}=await fixture(false,()=>response)
    writeFileSync(join(root,'app.ts'),'sample')
    const steps=[step('write','build'),step('behavior','verify',['write']),step('decision','review',['behavior'])]
    for(const s of steps){s.chef!.control={...defaults,mode:'autonomous'};if(s.id!=='write')s.chef!.check='Inspect'}
    launch(steps);release();await ready()
    expect(task('decision').autoAccepted).toBeUndefined()
  })

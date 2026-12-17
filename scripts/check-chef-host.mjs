// Child of preview-local --check --exercise --tdd ... . Use a real Harness loop,
// its preset, tool registry and subagents. Only the model and HTTP peer are fixtures.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { Socket } from 'node:net'
import { basename, dirname, join } from 'node:path'
import { Readable } from 'node:stream'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = dirname(process.cwd())
const home = join(root, 'home', '.dsh')
if (dirname(root) !== dirname(dirname(fileURLToPath(import.meta.url))) || !/^\.swarm-preview-[a-z0-9]+$/i.test(basename(root))
    || process.env.DSH_HOME !== home || process.env.HOME !== dirname(home) || process.cwd() !== join(root, 'workspace')) {
  throw new Error('Run this check through scripts/preview-local.mjs in a disposable preview.')
}
Socket.prototype.connect = () => { throw new Error('Network disabled in the Chef host check.') }
const fromCli = createRequire(process.argv[2])
const load = name => import(pathToFileURL(fromCli.resolve('@deepseek-ai/' + name)))
const { runProfile } = await load('dsh/profile-boot')
const { loadLayeredEnv } = await load('dsh-app-boot')
const { LlmAdapter } = await load('dsh-llm')
const overlay = join(root, 'exercise.patch.yml')
writeFileSync(overlay, ['web-startup', 'webserver', 'web-runtime', 'connection']
  .map(id => `- id: ${id}\n  disabled: true\n`).join(''))

const sessionId = 'session-chef-check'
const provider = 'chef-fixture'
const model = 'local'
const alternate = 'local-alternate'
const goal = 'Fix duplicate export jobs on retry'
const requests = []
const workers = []
const interrupted = []
let builderSession, linkedChat, recoveryChat
const recoveryId = 'session-result-recovery'
const linkedId = 'session-follow-approval'
const notices = []
const checkpoint = 'progress: Checked the draft. Next verify the saved files.'
const helper = 'fixture-helper'
const helperMarker = 'Fixture helper instruction visible only to the assigned worker.'
mkdirSync(join(home, 'skills', helper))
writeFileSync(join(home, 'skills', helper, 'SKILL.md'),
  `---\nname: ${helper}\ndescription: A local exercise skill.\n---\n\n${helperMarker}\n`)
writeFileSync(join(process.cwd(),'index.html'),'<h1>Fixture project</h1>')
// The parent deliberately requests the more expensive route for every check.
const contrary = {model:provider+'/'+alternate,effort:'high'}
const proposal = { goal, workflow: 'bug', graph:[
  {id:'plan',kind:'plan',title:'Trace retry behavior',after:[]},
  {id:'build',kind:'build',title:'Repair duplicate exports',after:['plan']},
  {id:'journey',kind:'verify',choices:contrary,title:'Repeat export path',after:['build'],check:'Repeat a double click in a fresh session.'},
  {id:'screen',kind:'visual',choices:contrary,title:'Inspect job count on screen',after:['build']},
  {id:'review',kind:'review',choices:contrary,title:'Compare both reports',after:['journey','screen']},
], rationale: 'Two retries should still yield one export.', steps: { build: { skill: 'tdd' } } }
class Fixture extends LlmAdapter {
  async listModels() { return [model, alternate].map(id => ({ provider, id, name: id })) }
  async resolveModel(provider, id) { return { provider, id, name: id, context: { contextWindow: 131072 }, reasoning:{efforts:['high','max'].map(id=>({id,name:id}))} } }
  async *stream(options) {
    let block = { type: 'text', text: 'Fixture response.' }
    if (!options.purpose && options.sessionId === sessionId) {
      requests.push(options.messages)
      if (requests.length <= 2) {
        const first = requests.length === 1
        block = { type: 'tool-call', id: 'fixture-' + requests.length, name: first ? 'chef_options' : 'chef_plan',
          arguments: JSON.stringify(first ? {} : proposal) }
      } else if (requests.length === 4) {
        // Reconsider the proposal after the owner locked a method. Auto fields
        // should still update, but this change to the primary method must not.
        block = { type: 'tool-call', id: 'fixture-4', name: 'chef_plan', arguments: JSON.stringify({
          ...proposal, steps: { build: { skill: '', helper1: helper } },
        }) }
      }
    } else if (!options.purpose && (options.sessionId === linkedId || options.sessionId === recoveryId)) {
      notices.push(JSON.stringify(options.messages))
    } else if (!options.purpose) {
      const prompt = JSON.stringify(options.messages)
      if (workers.length === 1 && !builderSession) {
        // Execute a real tool, then interrupt the NEXT request twice, just as
        // an adapter can lose its stream after a successful workspace edit.
        builderSession = options.sessionId
        block = { type: 'tool-call', id: 'checkpoint', name: 'chef_report', arguments: JSON.stringify({ note: checkpoint }) }
      } else if (workers.length === 1 && interrupted.length < 2) {
        interrupted.push({ id: options.sessionId, model: options.model, prompt })
        yield { type: 'block-start', index: 0, blockType: 'text' }
        yield { type: 'text-delta', index: 0, text: 'Discard this partial model stream' }
        yield { type: 'finish', reason: { kind: 'error', failure: { code: 'TRANSPORT', message: 'Simulated model disconnect' } } }
        return
      } else {
        workers.push({ id: options.sessionId, model: options.model, effort:options.reasoningEffort, prompt })
        block.text = 'Synthetic evidence from stage ' + workers.length + '. No external changes.' + (workers.length === 5 ? 'A'.repeat(2300) + ' End of review.' : '')
      }
    }
    yield { type: 'block-start', index: 0, blockType: block.type }
    if (block.type === 'tool-call') {
      yield { type: 'tool-call-delta', index: 0, id: block.id, name: block.name, argumentsDelta: block.arguments }
    } else yield { type: 'text-delta', index: 0, text: block.text }
    yield { type: 'block-end', index: 0, block }
    yield { type: 'usage', usage: { inputTokens: 12, outputTokens: 6 } }
    yield { type: 'finish', reason: { kind: block.type === 'tool-call' ? 'tool-calls' : 'stop' } }
  }
}

let route
async function request(path, body, expected = 200, kind = 'owner') {
  const req = Readable.from(body ? [Buffer.from(JSON.stringify(body))] : [])
  req.url = '/chef/' + path
  req.method = body ? 'POST' : 'GET'
  req.headers = { 'content-type': 'application/json' }
  let status, data
  await route.handler(req, {
    writeHead(code) { status = code },
    end(json) { data = JSON.parse(json) },
  }, { principal: { kind }, id: 'fixture' })
  assert.equal(status, expected, req.url + ': ' + (data?.error || 'unexpected response'))
  return data
}
const board = () => request('board?session=' + sessionId)
const { ctx, shutdown } = await runProfile({
  profile: 'web', environment: loadLayeredEnv('dsh'), args: ['--no-open'], patchFiles: [overlay],
})
let status = 1
let handle
try {
  // Capture the real registered dashboard handler in process. No listening port.
  ctx.provide('webServer', {
    register(candidate) {
      if (candidate.path === '/chef') route = candidate
      return () => {}
    },
  })
  if (existsSync(join(home, 'profiles', 'web', 'node_modules', 'dsh-swarm-orchestrator'))) {
    assert.ok(ctx.get('swarm'), 'Original orchestrator did not boot')
    assert.ok(ctx.get('chef'), 'Swarm Chef did not boot')
    assert.notEqual(ctx.get('chef'), ctx.get('swarm'))
    console.log('Original Swarm and Chef both registered in the disposable profile.')
  }
  ctx.get('llm').registerAdapter([provider], new Fixture())
  const presets = ctx.get('agentPresets')
  handle = await ctx.get('agents').create({
    sessionId, agentOptions: { provider, model }, meta: { cwd: process.cwd() },
    setup: async scoped => { await presets.mount(scoped) },
  })
  assert.equal(route?.auth, 'required', 'Missing authenticated Chef dashboard route.')
  const {roles} = await board()
  Object.assign(roles.reviewer,{provider,model,reasoningEffort:'max'})
  await request('action',{action:'set-duty-table',table:{version:1,updatedAt:Date.now(),roles}})
  const catalog = await request('updates')
  assert.equal(catalog.intervalDays, 7)
  assert.equal(catalog.items.length, 45)
  assert.equal(catalog.items.filter(i => i.status === 'reference').length, 4)
  const tdd = catalog.items.find(i => i.id === 'tdd')
  assert.ok(tdd && ['current', 'changed', 'update'].includes(tdd.status), 'Unexpected TDD inspection ' + JSON.stringify(tdd))
  const schedule = { action: 'schedule', revision: catalog.revision, intervalDays: 0 }
  await request('updates', undefined, 403, 'guest')
  await request('updates', schedule, 403, 'guest')
  await request('updates', { ...schedule, url: 'https://example.invalid' }, 400)
  const off = await request('updates', schedule)
  assert.equal(off.intervalDays, 0)
  await request('updates', schedule, 409)
  const weekly = await request('updates', { ...schedule, revision: off.revision, intervalDays: 7 })
  assert.equal(weekly.intervalDays, 7)
  if (tdd.status === 'current') {
    const auto = { action: 'auto', revision: weekly.revision, enabled: true, id: tdd.id, commit: tdd.commit }
    await request('updates', { ...auto, commit: '0'.repeat(40) }, 409)
    const enabled = await request('updates', auto)
    assert.equal(enabled.items.filter(i => i.auto).length, 1)
    const disabled = await request('updates', { action: 'auto', revision: enabled.revision, id: tdd.id, enabled: false })
    assert.equal(disabled.items.some(i => i.auto), false)
  }
  console.log('Verified 45 skill entries, owner access, schedule persistence, revision checks and per-skill settings.')
  // The browser can sit on an empty chat while the parent prepares its proposal.
  const stream = Readable.from([])
  Object.assign(stream,{url:'/chef/events',method:'GET',headers:{}})
  const frames = []
  const sink = new Readable({read(){}})
  Object.assign(sink,{writeHead(status){assert.equal(status,200)},write(frame){frames.push(frame);return true}})
  await route.handler(stream, sink, {principal:{kind:'owner'}, id:'watch'})
  handle.agent.ctx.on('agent/error', ({ error }) => console.error(error.message))
  handle.agent.followup({ content: [{ type: 'text', text: 'Use Swarm Chef to plan this goal: ' + goal }], source: { kind: 'user' } })
  await handle.agent.whenIdle()
  assert.equal(requests.length, 3, 'Expected two parent tool turns and a summary.')
  assert.ok(JSON.stringify(requests[1].at(-1)).includes(helper), 'chef_options did not expose the fixture skill.')
  const draft = await request('plan?sessionId=' + sessionId)
  assert.ok(draft.plan, 'No plan. Last tool reply: ' + JSON.stringify(requests[2].at(-1)).slice(-512))
  assert.equal(frames.filter(frame=>frame.includes('"proposalFor":"' + sessionId + '"')).length,1)
  assert.ok(!frames.some(frame=>frame.includes(goal)))
  assert.ok(JSON.stringify(requests[2].at(-1)).includes('Primary: tdd'))
  const { plan } = draft
  assert.ok(JSON.stringify(requests[1].at(-1)).includes('roleDefaults'))
  assert.ok(JSON.stringify(requests[2].at(-1)).includes('Model source: Roster · Effort: max'))
  assert.equal(plan.source, 'parent')
  assert.deepEqual(plan.issues, [])
  assert.deepEqual(plan.steps.map(s => s.id), ['plan', 'build', 'journey', 'screen', 'review'])
  assert.equal(plan.steps[1].skill.value, 'tdd')
  assert.deepEqual((await board()).runs, [])
  const original = { sessionId, action: 'start', id: plan.id, revision: plan.revision }
  const { plan: locked } = await request('plan', {
    ...original, action: 'edit', edits: [
      { step: 'build', field: 'skill', mode: 'locked' },
      { step: 'build', field: 'model', mode: 'locked' },
    ],
  })
  await handle.agent.model.select({ provider, model: alternate })
  handle.agent.followup({ content: [{ type: 'text', text: 'Refresh the draft with one supporting method.' }], source: { kind: 'user' } })
  await handle.agent.whenIdle()
  const { plan: revised } = await request('plan?sessionId=' + sessionId)
  assert.equal(revised.revision, locked.revision + 1, 'The second parent recommendation did not update the draft.')
  assert.deepEqual(revised.steps[1].skill, locked.steps[1].skill)
  assert.equal(revised.steps[1].skill.mode, 'locked')
  assert.equal(revised.steps[1].helper1.value, helper)
  assert.equal(frames.filter(frame=>frame.includes('"proposalFor":"' + sessionId + '"')).length,2)
  assert.ok(JSON.stringify(requests.at(-1)).includes('Supporting: ' + helper))
  sink.emit('close')
  console.log('Verified automatic proposal refresh on the shared stream and the primary and supporting skills in the parent reply.')
  assert.deepEqual(revised.steps.map(step => step.model.value), [alternate, model, model, model, model].map(id => provider + '/' + id))
  assert.deepEqual(revised.issues, [])
  await request('plan', original, 409)
  async function interview(sessionId, plan) {
    const start={sessionId,id:plan.id,revision:plan.revision,action:'start'}
    assert.equal(plan.layers.grill,true)
    await request('plan',start,409)
    await request('plan',{...start,action:'interview',decision:{round:'scope',answers:[plan.answer]}},403,'guest')
    const first=(await request('plan',{...start,action:'interview',decision:{round:'scope',answers:[plan.answer]}})).plan
    start.revision=first.revision
    await request('plan',start,409)
    assert.ok(first.interview.followUps.length)
    const final=(await request('plan',{...start,action:'interview',decision:{round:'followUps',answers:first.interview.followUps.map(q=>q.answer)}})).plan
    assert.ok(final.interview.confirmedAt)
    start.revision=final.revision
    return start
  }
  const start = await interview(sessionId,revised)
  console.log('Verified the owner-only two-round Grill Me gate and blocked launch after just one answer.')
  await request('plan', start, 403, 'guest')
  assert.equal(workers.length, 0)
  const { plan: approved } = await request('plan', start)
  const { runId } = approved
  assert.ok(runId)
  assert.equal((await request('plan', start)).plan.runId, runId, 'Starting the approved revision twice must be idempotent.')
  const deadline = Date.now() + 22000
  let state, review
  do {
    await sleep(50)
    state = await board()
    review = state.tasks.find(t => t.id === 'review')
    if (review?.status === 'reviewing' || review?.status==='blocked' || state.runs[0]?.status === 'failed') break
  } while (Date.now() < deadline)
  const active = await request('updates')
  assert.ok(!active.items.some(i => i.canApply || i.canRollback), 'Cannot publish skill changes while awaiting review')
  assert.ok(review?.humanReview, JSON.stringify(state.tasks.map(t => [t.id, t.status, t.error, t.blockedReason, t.lastNote, t.summary, t.notes])).slice(-1200))
  const builder = state.tasks.find(t => t.id === 'build')
  assert.equal(builder.attempts, 1, 'A connection loss restarted the worker')
  assert.equal(builder.requestRetries, 2)
  assert.equal(builder.checkpoint, checkpoint)
  assert.equal(interrupted.length, 2)
  for (const attempted of [...interrupted, workers[1]]) {
    assert.equal(attempted.id, builderSession)
    assert.equal(attempted.model, model)
    assert.ok(attempted.prompt.includes(checkpoint), 'The completed tool call was lost')
    assert.ok(!attempted.prompt.includes('Discard this partial model stream'))
  }
  const notes = ctx.get('chef').events.all().filter(e => e.taskId === 'build' && e.kind === 'task/heartbeat')
  assert.equal(notes.filter(e => e.data.note === checkpoint).length, 1, 'Duplicated a completed tool')
  assert.equal(notes.filter(e => e.data.requestRetry).length, 2)
  console.log('Verified two interrupted model streams recovered in the same worker. Kept the tool result and executed the tool exactly once.')
  assert.equal(workers.length, 5)
  assert.equal(new Set(workers.map(w => w.id)).size, 5)
  assert.deepEqual(workers.map(w => w.model), [alternate, model, model, model, model])
  assert.deepEqual(workers.slice(2).map(w=>w.effort), ['max','max','max'])
  const reviewers=state.tasks.filter(t=>t.role==='reviewer')
  assert.equal(reviewers.length,3)
  assert.ok(reviewers.every(t=>t.agent?.model===model && t.agent?.effort==='max'))
  console.log('Verified the reviewer Roster model and effort beat contrary parent proposals on all three checks. Unpinned chat inheritance and a builder lock stayed independent.')
  for (const [i, step] of plan.steps.entries()) {
    assert.ok(workers[i].prompt.includes(step.title), 'Worker order mismatch at ' + step.id)
    assert.equal(workers[i].prompt.includes(helperMarker), i === 1, 'Unexpected helper assignment at ' + step.id)
    for(const dep of step.after) {
      const n=plan.steps.findIndex(item=>item.id===dep)+1
      assert.ok(workers[i].prompt.includes('Synthetic evidence from stage ' + n), 'Missing '+dep+' handoff at '+step.id)
    }
  }
  const base = join(home, 'skills', 'tdd').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  assert.ok(workers[1].prompt.includes('Base directory for this skill: ' + base))
  assert.equal(state.runs[0].status, 'running')
  const { attemptId, reviewEpisode, artifactDigest } = review
  assert.ok(builder.candidate?.digest, 'Missing build fingerprint')
  const approval = { action: 'review', runId, taskId: review.id, verdict: 'approve', observed: { attemptId, reviewEpisode, artifactDigest } }
  await request('action', { ...approval, observed: { ...approval.observed, reviewEpisode: 'stale' } }, 409)
  await request('action', approval, 400)
  approval.observed.confirmChecks=true
  approval.observed.checkNote='Local scripted exercise only. No product verification claimed.'
  const index=join(process.cwd(),'index.html')
  const inspect = { ...approval, action:'inspect-review' }
  await request('action', inspect, 403, 'guest')
  await request('action', { ...inspect, observed:{...approval.observed, reviewEpisode:'stale'} }, 409)
  assert.equal((await request('action', inspect)).inspection.status, 'same')
  writeFileSync(index,'changed while waiting')
  const scan = (await request('action', inspect)).inspection
  assert.equal(scan.status, 'changed')
  const change = {buildDigest:scan.buildDigest, currentDigest:scan.currentDigest, reason:'Test change.'}
  await request('action',approval,400)
  await request('action',{...approval,observed:{...approval.observed,change:{...change,reason:' '}}},400)
  writeFileSync(index,'another edit')
  await request('action',{...approval,observed:{...approval.observed,change}},400)
  writeFileSync(index,'<h1>Fixture project</h1>')
  console.log('Verified default rejection of unverified checks, explicit exception, and file drift rejection.')
  assert.ok(review.summary.endsWith(' End of review.'), 'Full report tail is missing')
  linkedChat = await ctx.get('agents').create({
    sessionId: linkedId, agentOptions: { provider, model }, meta: { cwd: process.cwd() },
    setup: async scoped => { await presets.mount(scoped) },
  })
  const registry = ctx.get('workspaceRegistry')
  if (registry) {
    await handle.agent.whenIdle()
    await registry.archiveSession(sessionId)
    assert.equal((await board()).runs[0].noticeTargetState, 'archived')
    await request('action', {...approval, notifySessionId: sessionId}, 400)
  }
  const linked = { ...approval, notifySessionId: linkedId }
  await request('action', linked, 403, 'guest')
  await request('action', { ...linked, observed: { ...approval.observed, reviewEpisode: 'old' } }, 409)
  assert.equal((await board()).runs[0].noticeSession, undefined)
  await request('action', linked)
  const final = await board()
  assert.equal(final.runs[0].status, 'completed')
  assert.ok(final.tasks.every(t => t.status === 'completed'))
  await linkedChat.agent.whenIdle()
  const receipt = (await board()).runs[0]
  assert.equal(receipt.dispatch.sessionId, sessionId)
  assert.equal(receipt.noticeSession, linkedId)
  assert.equal(receipt.notice?.state, 'delivered', JSON.stringify(receipt.notice))
  assert.equal(notices.length, 1)
  assert.ok(notices[0].includes('Human approved review'))
  await request('action', {action: 'notify-result', notifySessionId: linkedId, runId, completedAt: final.runs[0].completedAt})
  await linkedChat.agent.whenIdle()
  assert.equal(notices.length, 1)
  // Re-open this completed result from another parent in the same workspace.
  recoveryChat = await ctx.get('agents').create({
    sessionId: recoveryId, agentOptions: { provider, model }, meta: { cwd: process.cwd() },
    setup: async scoped => { await presets.mount(scoped) },
  })
  const recover = {action: 'notify-result', runId, notifySessionId: recoveryId, completedAt: final.runs[0].completedAt}
  await request('action', recover, 403, 'guest')
  await request('action', { ...recover, completedAt: recover.completedAt - 1 }, 400)
  await request('action', recover)
  await recoveryChat.agent.whenIdle()
  await request('action', recover)
  await recoveryChat.agent.whenIdle()
  const recovered = (await board()).runs[0]
  assert.equal(recovered.notice?.state, 'delivered')
  assert.equal(recovered.notice.sessionId, recoveryId)
  assert.equal(recovered.dispatch.sessionId, sessionId)
  assert.equal(recovered.completedAt, recover.completedAt)
  assert.equal(notices.length, 2)
  assert.ok(notices[1].includes('Human approved review'))
  assert.equal(workers.length, 5)
  console.log('Verified result recovery after approval without duplicating the turn or restarting workers.')
  console.log('Verified notification delivery to the chosen chat, unchanged ownership, long reports and duplicate suppression. Archive test:', !!registry)
  const diagnosis=await request('plan',{sessionId:recoveryId,action:'create',goal:'Diagnose the missing journal. Do not edit any files.'})
  assert.equal(diagnosis.plan.workflow.value,'investigate')
  assert.deepEqual(diagnosis.plan.steps.map(s=>s.kind),['investigate','verify','review'])
  const rd=await request('plan',await interview(recoveryId,diagnosis.plan))
  const end=Date.now()+11000
  let proof
  do {
    await sleep(50)
    proof=(await request('board?session='+recoveryId)).tasks.filter(t=>t.runId===rd.plan.runId)
  } while (!proof.some(t=>['reviewing','blocked','failed'].includes(t.status)) && Date.now()<end)
  assert.equal(proof.at(-1)?.status,'reviewing', JSON.stringify(proof.map(t=>[t.id,t.status,t.blockedReason,t.summary?.slice(0,70)])))
  assert.equal(ctx.get('chef').view().runs.get(rd.plan.runId).dispatch.authority.sandbox.mode,'read-only')
  console.log('Verified separate investigation-only graph, sandbox and handoffs.')
  console.log('Verified Chef workflow with a fixture provider: parent tools, owner locks, start, five Harness workers with parallel checks, staged tdd, helper, handoffs and final approval.')
  status = 0
} catch (error) {
  console.error(error.stack)
} finally {
  await recoveryChat?.dispose()
  await linkedChat?.dispose()
  await handle?.dispose()
  await shutdown.shutdown(status)
}

import { createHash, randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync, lstatSync, opendirSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import { assertAllowedKeys, isPlainRecord } from '../domain/limits.js'
import type { RoleConfig, TaskSpec } from '../domain/types.js'
import type { RoleSkill } from '../domain/role-attachment.js'
import type { SwarmService } from '../service.js'
import { captureAuthority } from '../authority.js'
import { assertControl, buildInterview, proposeControl, scopeReady } from './controls.js'
import { validateLayers } from './graph.js'
import { methodHints, parentMethod, catalogForRole } from './methods.js'
import { rosterModel, routingIssues, routeLabels, routeSource } from './routing.js'
import { issues, recommend } from './planner.js'
import type { ChefPlan, ChefRequest, ChefState, Options, Proposal } from './types.js'

export class PlanConflict extends Error {}
const stale = () => new PlanConflict('This plan changed in another window. Reload the draft before editing or starting it.')
const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex')
type Pins = Record<string, RoleSkill>
interface Saved { plan: ChefPlan; pins: Pins; roster: string; proposal?: Proposal; authority: string }
type Llm = {
  listProviders(): {id: string}[]
  listModels?(provider: string): Promise<Array<{id: string}>>
}
type Handle = { header?: { cwd?: string; parentId?: string; parentSessionId?: string; parent?: unknown } }

function session(value: unknown): string {
  if (typeof value !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(value)) throw new Error('Open a DSH conversation with a workspace first.')
  return value
}
function goalText(value: unknown): string {
  if (typeof value !== 'string' || !value.trim() || value.length > 4096 || value.includes('\0')) throw new Error('Describe your goal in 1 to 4,096 characters.')
  return value.trim()
}
function evidencePaths(files: unknown): string[] {
  if (!Array.isArray(files) || files.length > 8) throw new Error('Choose up to eight workspace files.')
  const paths = files.map(file => {
    if (typeof file !== 'string' || file.length > 512 || /[\x00-\x1f\\:]/.test(file)
        || file.split('/').some(part => !part.trim() || part === '.' || part === '..' || part === '.git'))
      throw new Error('Use a relative file path inside the project, one per line.')
    return file
  })
  return [...new Set(paths)]
}
function cues(cwd: string): string[] {
  // No shell, repository scripts or file content are evaluated. Inspect a bounded local manifest only.
  if (!isAbsolute(cwd)) return []
  const hints: string[] = []
  try {
    const dir = opendirSync(cwd)
    let populated = false
    try {
      for (let i = 0; i < 32; i++) {
        const entry = dir.readSync()
        if (!entry) break
        if (!['.DS_Store', '.git', '.dsh-chef'].includes(entry.name)) { populated = true; break }
      }
    } finally { dir.closeSync() }
    hints.push(populated ? 'Existing project' : 'Empty workspace')
    for (const name of ['package.json', 'Cargo.toml', 'go.mod', 'pyproject.toml', 'Package.swift', 'pom.xml', 'Gemfile', 'tsconfig.json']) {
      const path = join(cwd, name)
      const stat = lstatSync(path, { throwIfNoEntry: false })
      if (!stat?.isFile()) continue
      hints.push(name)
      if (name === 'package.json' && stat.size < 262144) {
        const pkg = JSON.parse(readFileSync(path, 'utf8'))
        if (pkg?.scripts?.test) hints.push('Test script available')
        for (const [key, label] of [['react','React'],['next','Next.js'],['vue','Vue'],['svelte','Svelte']]) {
          if (pkg?.dependencies?.[key] || pkg?.devDependencies?.[key]) hints.push(label)
        }
      }
    }
  } catch { /* discovery is optional */ }
  return hints
}

function assignments(plan: ChefPlan, options: Options, pins: Pins): TaskSpec[] {
  return plan.steps.map((s, i, steps) => {
    const kind = s.kind ?? s.id
    const check=s.check || (kind==='review' && plan.layers?.verify?'Review the runnable result, verify all required evidence independently and identify unresolved risks.':'')
    const deps = s.after ?? (i > 0 ? [steps[i-1]!.id] : [])
    const split = s.model.value.indexOf('/')
    if (split <= 0 || split === s.model.value.length - 1 || !options.models.includes(s.model.value)) throw new Error('Choose an available model for ' + s.title + '.')
    const role = structuredClone(options.roles[s.role.value])
    role.provider = s.model.value.slice(0, split)
    role.model = s.model.value.slice(split + 1)
    role.fallbacks = []
    delete role.effortFallbacks
    delete role.reasoningEffort
    if (s.effort.value) role.reasoningEffort = s.effort.value
    delete role.skill
    if (s.skill.value) role.skill = pins[s.id + '.skill']
    const helpers = (['helper1','helper2'] as const).filter(f => s[f].value).map(f => pins[s.id + '.' + f])
    if ((s.skill.value && !role.skill) || helpers.some(h => !h)) throw new Error('A selected method needs to be rechecked.')
    return {
      id: s.id, subject: s.title, role: role.id,
      description: [
        ...(kind !== 'build' ? ['Read-only assignment. Do not change project files, sources or tests. Use a separate temporary directory for permitted test artifacts.'] : []),
        ...(plan.layers?.grill && plan.interview?.scope ? ['Scope decisions confirmed by the owner',
          ...[plan.interview.scope,...plan.interview.followUps].map(d=>d.question+' '+d.answer)] : []),
        ...(plan.control?.project?['Evidence folder inside the approved workspace: '+plan.control.project]:[]),
        s.instructions, 'Evidence to return', s.evidence,
        ...(check ? ['Required check',check,
          'Begin your final answer with one plain line in this format, replacing the placeholders: CHEF_CHECK PASS | specific observations including expected and actual results. Use FAIL for a demonstrated issue or UNVERIFIED for skipped, inconclusive, simulated or unavailable checks. Never infer a pass from another worker. Include the reproduction and details below.'] : []),
        ...(kind === 'review' ? ['Read all handoffs and underlying evidence. Surface every failed or unverified check prominently. Do not promote an internal shortcut to a user-facing pass.'] : []),
        ...(plan.files?.length && kind === 'build' ? ['These outputs must be present at final review: ' + JSON.stringify(plan.files)] : []),
        'Stay within the approved goal. Do not delegate, publish, merge, deploy or contact third parties.',
        'Summarize actual checks and unresolved risks. Never claim an unrun check passed.'].join('\n'),
      ...(deps.length ? { blockedBy: deps } : {}),
      ...(i === steps.length - 1 ? { reviewGate: 'human' as const } : {}),
      ...(plan.files?.length && kind === 'review' ? {
        evidence: { files: plan.files }, policy: { evidence: 'required' as const },
      } : {}),
      chef: { control:plan.control, planId: plan.id, revision: plan.revision, role, helpers,
        ...(s.kind ? {kind:s.kind} : {}), ...(check ? {check}:{}),
        ...(plan.files?.length && kind==='build' ? {files:plan.files}:{}) },
    }
  })
}

/** One active draft per conversation. The event log owns all execution state. */
export class ChefDesk {
  private readonly proposalListeners = new Set<(sessionId: string) => void>()
  onProposal(listener: (sessionId: string) => void): () => void {
    this.proposalListeners.add(listener)
    return () => { this.proposalListeners.delete(listener) }
  }
  private readonly directory: string
  private readonly busy = new Set<string>()
  constructor(private service: SwarmService, root: string, private ctx: Context) {
    this.directory = join(root, 'plans')
  }
  // This runs again synchronously immediately before publication. Protect
  // every draft choice, including automatic choices and supporting skills.
  skillProtection(): Set<string> | string {
    if (this.busy.size || this.service.chefActive()) return 'Waiting for Swarm Chef to finish active work.'
    try {
      const other = (this.ctx as unknown as {get(key: string): unknown}).get('swarm') as
        { snapshot(): { runs: {status: string}[] } } | undefined
      if (other?.snapshot().runs.some(r => !['completed', 'aborted', 'failed'].includes(r.status)))
        return 'Waiting for the original Swarm to finish active work.'
      const used = new Set<string>()
      if (!existsSync(this.directory)) return used
      const dir = opendirSync(this.directory)
      try {
        for (let entry; (entry = dir.readSync());) {
          if (!/^[a-f0-9]{64}\.json$/.test(entry.name)) continue
          if (!entry.isFile()) throw new Error()
          const saved = JSON.parse(readFileSync(join(this.directory, entry.name), 'utf8')) as Saved | null
          if (!saved || saved.plan.runId) continue
          for (const step of saved.plan.steps)
            for (const key of ['skill','helper1','helper2'] as const) used.add(step[key].value)
        }
      } finally { dir.closeSync() }
      return used
    } catch { return 'Could not verify which skills are in use. Changes are paused.' }
  }

  private path(id: string) { return join(this.directory, hash(session(id)) + '.json') }
  private load(id: string): Saved | undefined {
    const file = this.path(id)
    if (!existsSync(file)) return undefined
    const saved = JSON.parse(readFileSync(file, 'utf8')) as Saved | null
    if (!saved) return undefined
    if (saved.plan.sessionId !== id) throw new Error('Wrong plan for this conversation.')
    return saved
  }
  private save(id: string, value: Saved | null) {
    mkdirSync(this.directory, { recursive: true, mode: 0o700 })
    const file = this.path(id)
    const temp = file + '.' + randomUUID()
    writeFileSync(temp, JSON.stringify(value), { flag: 'wx', mode: 0o600, flush: true })
    renameSync(temp, file)
  }
  private parent(id: string) {
    const agent = this.service.chefParent(session(id))
    const h = (agent?.session as Handle | undefined)?.header
    if (h?.parentId || h?.parentSessionId || h?.parent) throw new Error('Manage plans from the main conversation.')
    return agent
  }
  private authority(agent: Agent | undefined, cwd: string) {
    if (!agent) return ''
    const presets = this.ctx.get('agentPresets') as { composedPreset?(ctx: unknown): string | undefined } | undefined
    return hash([captureAuthority(this.ctx, agent, cwd), presets?.composedPreset?.(agent.ctx)])
  }
  private async options(id: string) {
    const parent = this.parent(id)
    const cwd = this.service.resolveSessionWorkspace(id) ?? ''
    const roles = structuredClone(this.service.duty.get().roles)
    const notices: string[] = []
    if (!parent) notices.push('Send a message in this conversation to activate its DSH agent, then refresh Auto.')
    if (!isAbsolute(cwd)) notices.push('Select a local project in DSH before starting.')
    const llm = this.ctx.get('llm') as Llm | undefined
    const providers = llm?.listProviders?.().map(p => p.id)
    const models = new Set<string>()
    function available(ref?: {provider?: string; model?: string}) {
      if (!ref?.provider || !ref.model || (providers && !providers.includes(ref.provider))) return ''
      const key = ref.provider + '/' + ref.model
      models.add(key)
      return key
    }
    const liveModel = (parent as {model?: {current?(): {provider: string; model: string}}} | undefined)?.model?.current?.()
    const parentModel = available(liveModel ?? parent?.options)
    const efforts = new Set(['low','medium','high','max'])
    for (const r of Object.values(roles)) {
      available(r)
      for (const alt of r.fallbacks) available(alt)
      if (r.reasoningEffort) efforts.add(r.reasoningEffort)
    }
    // Switching the main chat must not make another advertised route disappear.
    // Only query providers already selected by this owner or present in Roster.
    const current = this.load(id)?.plan
    const routes = new Set([...models, ...(current?.steps.map(s => s.model.value) ?? [])]
      .map(key => key.split('/')[0]).filter(p => p && providers?.includes(p)))
    if (llm?.listModels) {
      const rows = await Promise.all([...routes].slice(0, 12).map(async provider => {
        let timer: ReturnType<typeof setTimeout> | undefined
        try {
          const timeout = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), 1800) })
          const catalog = await Promise.race([llm.listModels!(provider), timeout])
          return catalog.slice(0, 512).filter(m => m.id && m.id.length <= 256 && !/\s/u.test(m.id)).map(m => provider + '/' + m.id)
        } catch {
          notices.push('Could not refresh ' + provider + ' models. Check the current route before starting.')
          return []
        } finally { clearTimeout(timer) }
      }))
      for (const row of rows) for (const key of row) models.add(key)
    }
    if (!models.size) notices.push('Select a model in chat or configure a model for each role in Roster.')
    // Resolve once per distinct preset. A missing child catalog must not
    // silently expose the contents of another preset.
    const signal = AbortSignal.timeout(6000)
    const byPreset = new Map<string | undefined, Options['skills']>()
    const presets = new Set([undefined,...Object.values(roles).map(r => r.agentPreset)])
    await Promise.all([...presets].map(async preset => {
      try { byPreset.set(preset, await this.service.listSkills(signal,preset,parent)) }
      catch {
        notices.push('DSH skills are unavailable. Built-in instructions still work.')
        byPreset.set(preset, [])
      }
    }))
    const skills = byPreset.get(undefined)!
    const skillsByRole = Object.fromEntries(Object.values(roles).filter(r => r.agentPreset !== undefined)
      .map(r => [r.id,byPreset.get(r.agentPreset)!]))
    const options: Options = { roles, models: [...models], efforts: [...efforts], parentModel, skills, skillsByRole, context: cues(cwd) }
    return { options, cwd, parent, notices }
  }
  async read(id: string): Promise<ChefState> {
    const { options, notices } = await this.options(id)
    const plan = this.load(id)?.plan ?? null
    if (plan && !plan.runId) plan.issues = [...new Set([...plan.issues, ...routingIssues(plan.steps,options)])]
    return this.publicState({ plan, options, notices })
  }
  private publicState(state: ChefState): ChefState {
    // Only publish labels and routing defaults. Do not expose personas, attachments or prompt text.
    const roles: Record<string, RoleConfig> = {}
    for (const {id,label,provider,model,reasoningEffort} of Object.values(state.options.roles)) {
      roles[id] = {id,label,description:'',fallbacks:[], ...(provider && model ? {provider,model} : {}),
        ...(reasoningEffort ? {reasoningEffort} : {})}
    }
    return { ...state, options: { ...state.options, roles } }
  }
  async catalog(agent: Agent): Promise<string> {
    const id = session(agent.id)
    const { options, plan } = await this.read(id)
    if (!this.parent(id)) throw new Error('Open the main conversation to plan.')
    const eligible = (choices: Options['skills']) => {
      const names = choices.map(s => s.name)
      return names.filter(name => !parentMethod(name) && names.indexOf(name) === names.lastIndexOf(name))
    }
    return JSON.stringify({ ...options, skillsByRole:undefined, roles: Object.keys(options.roles), skills: eligible(options.skills), methodHints:methodHints(options.skills),
      roleDefaults:Object.fromEntries(Object.values(options.roles).map(role=>[role.id,{
        model:rosterModel(role), effort:role.reasoningEffort || '',
        ...(options.skillsByRole && Object.hasOwn(options.skillsByRole,role.id) ? {skills:eligible(catalogForRole(options, role.id))} : {}),
      }])),
      routing:'The owner’s per-step Manual or Locked choice takes priority. Auto uses each explicit Roster model and effort. Omit those fields in your proposal. Only suggest values for unset fields. Report the actual selections returned by chef_plan.',
      planning:'First inspect the project. Unless the user opts out, ask the next small set of independent scope questions with recommended answers. Resolve dependent questions in the next round. When Grill Me is enabled, work through the design in rounds. Provide followUps for consequential dependent decisions. Never mark suggested answers as confirmed. The owner confirms step 00 in Overview. Carry the agreed decision into question and answer. Use graph for parallel discovery or distinct proof paths. Each independent step has after:[] or only its true prerequisites. Join the branches at build, fan out verification, join all leaves at one final review. Respect any existing owner selections.',
      graphExample:[{id:'api',kind:'investigate',title:'Trace the API',after:[]},{id:'ui',kind:'plan',title:'Map user journeys',after:[]},{id:'build',kind:'build',title:'Implement the change',after:['api','ui']},{id:'review',kind:'review',title:'Review the result',after:['build']}],
      current: plan && { goal: plan.goal, revision: plan.revision, workflow: plan.workflow, layers:plan.layers, control:plan.control, interview:plan.interview, layersManual:plan.layersManual, question:plan.question, answer:plan.answer, custom:plan.custom, steps: plan.steps, runId: plan.runId } })
  }
  async suggest(agent: Agent, input: string, proposal?: Proposal) {
    const id = session(agent.id)
    if (!this.parent(id)) throw new Error('Open the main conversation to plan.')
    const goal = goalText(input)
    const old = this.load(id)?.plan
    if (old && !old.runId && old.goal !== goal) throw new Error('A draft is open. Review or discard it in Swarm Chef before starting a different goal.')
    const { plan } = await this.update({ sessionId: id, action: old && !old.runId ? 'refresh' : 'create',
      id: old?.id, revision: old?.revision, goal }, () => {}, proposal)
    if (!plan) throw new Error('Draft unavailable.')
    for (const listener of this.proposalListeners) {
      try { listener(id) } catch { /* A disconnected dashboard cannot invalidate a saved draft. */ }
    }
    const title = plan.goal.length > 180 ? plan.goal.slice(0, 180).trimEnd() + '…' : plan.goal
    return ['Draft ' + plan.revision + ' · ' + plan.workflow.value + ' · ' + title, plan.rationale,
      ...(plan.layers?.grill ? ['00 · Grill Me · '+(scopeReady(plan)?'Owner confirmed':'Owner input required in Overview before launch'),plan.question+' '+(plan.interview?.scope?.answer??plan.answer)] : []),
      ...(plan.control?['Run settings · '+plan.control.mode+' · planning '+plan.control.planMinutes+' min · build '+plan.control.buildMinutes+' min · checks '+plan.control.reviewMinutes+' min · active work '+plan.control.runMinutes+' min']:[]),
      ...plan.steps.map(s => s.id + ' · '+ s.title + (s.after ? ' · '+(s.after.length?'after '+s.after.join(', '):'ready at start'):'') + ' · ' + s.role.value + ' · ' + (s.model.value || 'model needed') +
        '\nModel source: '+routeLabels[routeSource(s.model)]+' · Effort: '+(s.effort.value || 'default')+' · Effort source: '+routeLabels[routeSource(s.effort)] +
        '\nPrimary: ' + (s.skill.value || 'Built-in instructions') + ' · Supporting: ' +
        ([s.helper1.value, s.helper2.value].filter(Boolean).join(', ') || 'None') + '\n' + s.evidence + (s.check ? '\nRequired check: '+s.check : '')),
      ...plan.issues, 'No workers started. Open Swarm Chef in this conversation to review the full goal and choose Start run. Explore alternatives in the Skill library before starting.'].join('\n')
  }
  async mutate(input: unknown, check = () => {}): Promise<ChefState> {
    if (!isPlainRecord(input)) throw new Error('Invalid plan request.')
    assertAllowedKeys(input, ['sessionId','action','id','revision','goal','edits','files','layers','answer','resetGraph','autoLayers','decision','control'], 'plan request')
    if (!['create','start','discard','refresh','edit','evidence','layers','controls','interview'].includes(String(input.action)) || typeof input.action !== 'string') throw new Error('Unknown plan action.')
    if(input.action==='controls') assertControl(input.control)
    else if(input.control!==undefined)throw new Error('Save execution settings separately.')
    if(input.action==='interview'){
      const d=input.decision
      if(!isPlainRecord(d)||typeof d.round!=='string'||!['scope','followUps','reset'].includes(d.round)||!Array.isArray(d.answers)||
         d.answers.length>4||d.answers.some(a=>typeof a!=='string'||a.length>600))throw new Error('Invalid Grill Me round.')
      assertAllowedKeys(d,['round','answers'],'Interview decision')
    }else if(input.decision!==undefined)throw new Error('Answer Grill Me separately.')
    if (input.action==='layers' || input.action==='create') {
      if (input.layers!==undefined || input.action==='layers') validateLayers(input.layers)
      for(const flag of [input.resetGraph,input.autoLayers]) if(flag!==undefined && typeof flag!=='boolean') throw new Error('Use boolean layer controls.')
      if (input.answer!==undefined && (typeof input.answer!=='string'||input.answer.length>600||/[\0-\x1f\x7f]/.test(input.answer))) throw new Error('Use one line of up to 600 characters for the scope decision.')
    } else if ([input.layers,input.resetGraph,input.answer,input.autoLayers].some(x=>x!==undefined)) throw new Error('Save layer changes separately before starting.')
    if (input.action === 'evidence') evidencePaths(input.files)
    else if (input.files !== undefined) throw new Error('Save evidence paths separately before starting.')
    if (input.action === 'edit') {
      if (!Array.isArray(input.edits) || !input.edits.length || input.edits.length > 32) throw new Error('Supply 1 to 32 edits.')
    } else if (input.edits !== undefined) throw new Error('Edit the plan separately before starting.')
    return this.publicState(await this.update(input as unknown as ChefRequest, check))
  }
  private async update(request: ChefRequest, check: () => void, proposal?: Proposal): Promise<ChefState> {
    const id = session(request.sessionId)
    if (this.busy.has(id)) throw stale()
    this.busy.add(id)
    try {
      const saved = this.load(id)
      const prev = saved?.plan
      const make = request.action === 'create'
      const start = request.action === 'start'
      if (prev?.id !== request.id || prev?.revision !== request.revision || (!make && !prev)) throw stale()
      if (make && prev && !prev.runId) throw new PlanConflict('Finish or discard the current draft first.')
      if (!make && prev?.runId && !start) throw new PlanConflict('Approved plans are frozen. Create a new draft for changes.')
      const { parent, options, notices, cwd } = await this.options(id)
      check()
      if (request.action === 'discard') {
        this.save(id, null)
        return { options, notices, plan: null }
      }
      if (!make && prev?.runId) return { plan: prev, options, notices }
      if (!isAbsolute(cwd)) throw new Error('Choose a local project in DSH and open its conversation.')
      if (!make && prev?.cwd !== cwd) throw new PlanConflict('The workspace changed. Reopen the original workspace or discard this draft.')
      const goal = make ? goalText(request.goal) : prev!.goal
      const prior = make ? undefined : prev
      let suggestion = proposal ?? (make ? undefined : saved?.proposal)
      if (proposal && saved?.proposal && !make && (!proposal.workflow || proposal.workflow===prev?.workflow.value))
        suggestion = { ...saved.proposal, ...proposal }
      if ((request.resetGraph || request.autoLayers) && suggestion) {
        if (request.autoLayers && !request.resetGraph) suggestion = {...suggestion, layers:undefined}
        else {
          const {graph, steps, layers, rationale, ...rest}=suggestion
          suggestion=rest
        }
      }
      // An enabled interview can only be turned off through the owner's layer controls.
      if(proposal && (prior===undefined || !!prior.layers?.grill) && suggestion?.layers?.grill===false)
        suggestion={...suggestion,layers:{...suggestion.layers,grill:true}}
      const recipe = start || request.action==='interview' || request.action==='controls' ? prev! : recommend(goal, options, prior, suggestion, request.edits, request)
      const plan: ChefPlan = {
        ...recipe,
        id: prior?.id ?? randomUUID(), revision: (prior?.revision ?? 0) + (start ? 0 : 1), goal, cwd, sessionId: id,
        workflow: recipe.workflow, rationale: recipe.rationale, steps: recipe.steps, issues: issues(recipe, options),
        files: request.action === 'evidence' ? evidencePaths(request.files) : prior?.files ?? [],
        updatedAt: Date.now(), source: suggestion ? 'parent' : 'template',
      }
      plan.control=request.control??(start?prior?.control:proposeControl(prior?.control,proposal))??proposeControl(undefined)
      assertControl(plan.control)
      if(!start)plan.interview=buildInterview(plan,prior,suggestion,request.decision)
      if (plan.files?.length && (plan.steps.at(-1)?.kind ?? plan.steps.at(-1)?.id) !== 'review') throw new Error('File evidence needs a final review step.')
      const roster = hash(plan.steps.map(s => options.roles[s.role.value]))
      const authority = this.authority(parent, cwd)
      if (!parent) plan.issues.push('Activate this conversation by sending a message, then refresh Auto.')
      if (start && (saved!.roster !== roster || authority !== saved!.authority)) throw new PlanConflict('Roster, preset or permissions changed. Refresh Auto and review before starting.')
      const pins: Pins = {}
      for (const step of plan.steps) {
        const role = options.roles[step.role.value]
        if (!role) continue
        for (const field of ['skill','helper1','helper2'] as const) {
          const choice = step[field]
          if (!choice.value) continue
          const key = step.id + '.' + field
          const previous = prior?.steps.find(s => s.id === step.id)?.[field]
          const old = prior && saved?.pins[key]
          const keep = start || (choice.mode !== 'auto' && previous?.value === choice.value)
          if (keep && old) pins[key] = old
          const ref = catalogForRole(options, role.id).find(x => x.name === choice.value)
          if (!ref) { plan.issues.push('Unavailable skill · ' + choice.value); continue }
          try {
            if (choice.mode === 'auto' && field === 'skill' && role.skill?.name === ref.name && role.skill.origin !== ref.origin)
              throw new Error('The Roster skill source changed. Reselect it in Roster.')
            const pin = await this.service.chefPin(id, role, { name: ref.name, origin: ref.origin })
            if (keep && (!old || old.origin !== pin.origin || !old.digest || old.digest !== pin.digest)) {
              throw new Error('Skill changed. Restore it or reset this choice to Auto and review the new source.')
            }
            pins[key] = pin
          } catch (err) {
            plan.issues.push(step.title + ' · ' + choice.value + ' · ' + (err instanceof Error ? err.message : 'Unable to verify this skill.'))
          }
        }
      }
      plan.issues = [...new Set(plan.issues)]
      check()
      if (this.parent(id) !== parent || this.service.resolveSessionWorkspace(id) !== cwd ||
          roster !== hash(plan.steps.map(s => this.service.duty.get().roles[s.role.value])) || this.authority(parent, cwd) !== authority) throw stale()
      if (start) {
        if (!parent || saved!.plan.issues.length || plan.issues.length)
          throw new PlanConflict(plan.issues[0] || 'Refresh Auto and resolve outstanding issues before starting.')
        if(!scopeReady(plan))throw new PlanConflict('Grill Me is enabled. Finish step 00 and confirm the current decisions in Overview before starting.')
        const result = this.service.dispatchChef({
          title: goal.length>90 ? goal.replace(/\s+/g,' ').slice(0,86).trimEnd()+'…' : goal.replace(/\s+/g, ' '), spec: goal,
          tasks: assignments(plan, options, pins), architectReview: false, endorse: true,
        }, parent)
        plan.runId = result.runId
        notices.push(...(result.warnings ?? []))
        if (result.status === 'planning' || result.status === 'awaiting-endorsement') notices.push('Endorse this run on the Board to continue.')
      }
      const record = { plan, pins, roster, proposal: suggestion, authority }
      this.save(id, record)
      if (plan.runId) {
        const file = join(this.directory, 'approved-' + plan.id + '.json')
        if (!existsSync(file)) writeFileSync(file, JSON.stringify(record), { mode: 0o600, flag: 'wx', flush: true })
      }
      return { plan, options, notices }
    } finally { this.busy.delete(id) }
  }
}

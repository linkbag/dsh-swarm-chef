import { catalogForRole } from '../src/chef/methods'
import { ModelSummary, StepModel, WorkerModel } from './ModelRoutes'
import { message, fieldText } from './messages'
import { planText, roleName, instruction } from './workflow-i18n'
import { language } from './locale'
import { RunControls, ScopeRounds, ClockLine, held, cause, runLabel, stepName, shortNote } from './RunControls'
import { scopeReady, type Control } from '../src/chef/controls'
import { workerCheck } from '../src/chef/checks'
import { SkillLine, assigned } from './AssignedSkills'
import { SkillGuide, SkillExplorer } from './SkillGuide'
import { DraftPath, predecessors } from './DraftPath'
import { PlanLayers, LayerPresets, bareLayers, stepFields as fields, type LayerEdit } from './PlanLayers'
import { FitLabel, SkillAdvice, skillContext } from './SkillFit'
import { methodFit, slots, type Slot } from './skill-choices'
import { parentMethod } from '../src/chef/methods'
import { library } from './skill-library'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ChefPlan, ChefRequest, ChefState, ChefStep, Choice, Edit, Options, Workflow } from '../src/chef/types'
import { boardStore, swarmPath, type BoardRun, type BoardTask } from './board-store'
import { reviewLabel, reviewState, waitingOnDependency } from './review-state'
import { statusT, useT, type Translate } from './locale'
import { useRequestOwner } from './use-request-owner'

const routes: Workflow[] = ['create', 'feature', 'bug', 'optimize', 'refactor', 'small', 'investigate']
type Action = ChefRequest['action'] | 'load'
type Change = (action: Action, edits?: Edit[], files?: string[], layers?: LayerEdit) => void
type Option = { value: string; label: string; disabled?: boolean }

interface OverviewProps {
  scope?: import('./board-selection').RunScope
  otherRuns?: number
  onWorkspace?: () => void
  notification?: React.ReactNode
  activity?: { total: number; sent: number; settled: number; failed: number }
  active: boolean
  sessionId?: string
  cwd: string | null
  runs: BoardRun[]
  run: BoardRun | null
  tasks: BoardTask[]
  selectedTask?: BoardTask | null
  stale: boolean
  onSelect: (runId: string, task?: BoardTask) => void
  onView: (view: 'flow' | 'board') => void
  timeAgo: (at: number, t: Translate) => string
}

function menu(field: Edit['field'], options: Options, t: Translate, plan: ChefPlan, step?: ChefStep): Option[] {
  const item = (value: string, label = value): Option => ({ value, label })
  switch (field) {
    case 'workflow': return routes.map(value => item(value, t(`chef.route.${value}`)))
    case 'role': return Object.entries(options.roles).map(([id, role]) => item(id, role.label && role.label.toLowerCase() !== id.toLowerCase() ? `${role.label} · ${id}` : language()==='zh'?roleName(id):role.label || id))
    case 'model': return [item('', [t('chef.inherit'), options.parentModel].filter(Boolean).join(' · ')), ...options.models.filter(Boolean).map(value => item(value))]
    case 'effort': return [item('', t('chef.modelDefault')), ...options.efforts.filter(Boolean).map(value => item(value,fieldText(value)))]
    default: {
      const unique = new Map<string, Option>()
      for (const { name, source } of step ? catalogForRole(options, step.role.value) : options.skills) {
        if (parentMethod(name)) continue
        const occupied = step && slots.some(slot => slot !== field && step[slot].value === name)
        const incompatible = !!plan.layers && step && field === 'skill' &&
          methodFit(name, step.kind ?? step.id, field, skillContext(plan, step, options.context)).level === 'incompatible'
        const reason = unique.has(name) ? t('chef.ambiguous', { value: name })
          : occupied ? t('adaptive.assigned', { name })
            : incompatible ? t('adaptive.conflict', { name }) : ''
        unique.set(name, reason ? { ...item(name, reason), disabled: true } : item(name, [name, source].filter(Boolean).join(' · ')))
      }
      return [item('', t(field === 'skill' ? 'chef.default' : 'chef.none')), ...unique.values()]
    }
  }
}

function FieldControl({ field, step, choice, options, change, plan }: {
  field: Edit['field']; step?: ChefStep; plan: ChefPlan; choice: Choice; options: Options; change: Change
}): JSX.Element {
  const t = useT()
  const label = t(`chef.${field}`)
  const items = menu(field, options, t, plan, step)
  const locked = choice.mode === 'locked'
  const edit = (mode: Edit['mode'], value?: string): void => change('edit', [{ field, step: step?.id, mode, value }])
  return <div className="dsh-chef-field" data-mode={choice.mode}>
    <div className="dsh-chef-edit">
      <label>
        <span>{label}</span>
        <select value={choice.value} disabled={locked} aria-label={label}
          onChange={event => edit('manual', event.target.value)}>
          {!items.some(item => item.value === choice.value) && <option value={choice.value} disabled>{t('chef.missing', { value: choice.value })}</option>}
          {items.map(item => <option key={item.value} value={item.value} disabled={item.disabled}>{item.label}</option>)}
        </select>
      </label>
      <div className="dsh-chef-modes" role="group" aria-label={t('chef.mode', { field: label })}>
        {locked ? <><span>{t('chef.locked')}</span><button onClick={() => edit('manual', choice.value)}>{t('chef.unlock')}</button></>
          : (['auto', 'manual', 'locked'] as const).map(mode =>
            <button key={mode} aria-pressed={mode === choice.mode} onClick={() => {
              if (mode !== choice.mode) edit(mode, mode === 'auto' ? undefined : choice.value)
            }}>{t(mode === 'locked' ? 'chef.lock' : `chef.${mode}`)}</button>)}
      </div>
    </div>
    {step && slots.includes(field as Slot)
      ? <SkillAdvice step={step} plan={plan} options={options} slot={field as Slot} pick={id => edit('manual', id)} />
      : choice.why && <small>{planText(choice.why)}</small>}
  </div>
}

function modeSummary(choices: Choice[], t: Translate, manualSettings = 0): string {
  const locked = choices.filter(choice => choice.mode === 'locked').length
  const manual = choices.filter(choice => choice.mode === 'manual').length + manualSettings
  return [locked > 0 && t('chef.locks', { n: locked }), manual > 0 && t('chef.overrides', { n: manual })].filter(Boolean).join(' · ') || t('chef.auto')
}

export function PlanEditor({ plan, options, change, busy, stale, browse, onEditing }: {
  plan: ChefPlan; options: Options; change: Change; busy: Action | null; stale: boolean
  browse?: (step: string) => void
  onEditing?: (editing: boolean) => void
}): JSX.Element {
  const t = useT()
  const [pendingControl, setControl] = useState<Control>()
  const rounds = useRef<HTMLDivElement>(null)
  const [answerDirty, setAnswerDirty] = useState(false)
  useEffect(() => { setControl(undefined); setAnswerDirty(false) }, [plan.revision])
  const [discard, setDiscard] = useState(false)
  const rows = useRef(new Map<string, HTMLDetailsElement>())
  const [editingAnswer, setEditingAnswer] = useState<string>()
  const answer = editingAnswer ?? plan.answer ?? ''
  const dirty = !plan.interview && !!plan.layers?.grill && !!plan.question && answer.trim() !== (plan.answer ?? '').trim()
  useEffect(() => {
    if (editingAnswer !== undefined && !dirty) setEditingAnswer(undefined)
  }, [plan.answer, plan.layers?.grill])
  const showStep = (id: string) => {
    const row = rows.current.get(id)
    if (!row) return
    row.open = true
    row.querySelector('summary')?.focus({ preventScroll: true })
    row.scrollIntoView({ block: 'start' })
  }
  const savedPaths = (plan.files ?? []).join('\n')
  const [editingPaths, setEditingPaths] = useState<string>()
  const changed = editingPaths !== undefined && editingPaths !== savedPaths
  const editing = !!pendingControl || answerDirty || dirty || changed
  useLayoutEffect(() => { onEditing?.(editing) }, [onEditing,editing])
  useEffect(() => { setEditingPaths(undefined) }, [savedPaths])
  useEffect(() => { setDiscard(false) }, [plan.revision])
  const started = !!plan.runId
  const manualSettings = Number(!!plan.layersManual) + Number(!!plan.layers?.grill && !!plan.answerManual)
  return <section className="dsh-chef-paper dsh-chef-plan" aria-busy={busy !== null}>
    <div className="dsh-chef-line">
      <span className="dsh-chef-eyebrow">{t(`chef.source.${plan.source}`)} · {t('chef.rev', { n: plan.revision })}</span>
      <span role="status" className="dsh-chef-tag">
        {busy === 'edit' || busy === 'refresh' || busy === 'layers' ? t('chef.saving') : modeSummary([plan.workflow, ...plan.steps.flatMap(step => fields.map(field => step[field]))], t, manualSettings)}
      </span>
    </div>
    {plan.goal.length > 220 ? <details className="dsh-chef-goal">
      <summary>{t('skills.brief')} · {plan.goal.slice(0, 96).trim()}…</summary>
      <p>{plan.goal}</p>
    </details> : <h3>{plan.goal}</h3>}
    {plan.rationale && <p>{planText(plan.rationale)}</p>}
    <ModelSummary plan={plan} options={options}/>
    <fieldset disabled={busy !== null || started || discard || stale}>
      <fieldset disabled={!!pendingControl || answerDirty}>
      <fieldset disabled={dirty}>
        <FieldControl field="workflow" choice={plan.workflow} options={options} change={change} plan={plan} />
        {plan.workflow.value === 'investigate' && <small className="dsh-chef-read-only">{t('adaptive.readOnly')}</small>}
      </fieldset>
      <PlanLayers plan={plan} answer={answer} editAnswer={setEditingAnswer} dirty={dirty}
        change={update => change('layers', undefined, undefined, update)} />
      </fieldset>
      {plan.layers?.grill && <div ref={rounds}>
        {plan.interview ? <fieldset disabled={!!pendingControl || changed}>
          <ScopeRounds key={plan.id+':'+plan.revision} plan={plan} dirty={setAnswerDirty}
            send={decision=>change('interview',undefined,undefined,{decision})}/>
        </fieldset> : <p>{t(started?'control.legacy':'control.upgrade')}</p>}
      </div>}
      {plan.control && <fieldset disabled={answerDirty || changed || dirty}>
        <RunControls control={plan.control} value={pendingControl} edit={setControl}
          save={()=>change('controls',undefined,undefined,{control:pendingControl})}/>
      </fieldset>}
    </fieldset>
    <fieldset disabled={!!pendingControl || answerDirty}>
    <div className="dsh-chef-line dsh-chef-step-heading">
      <span className="dsh-chef-eyebrow">{t('chef.steps')} · {plan.steps.length}</span>
      <small>{t('adaptive.navigate')}</small>
    </div>
    <DraftPath steps={plan.steps} show={showStep} />
    <fieldset disabled={busy !== null || started || discard || stale}>
      {!started && browse && <small className="dsh-chef-method-hint">{t('skills.hint')}</small>}
      {plan.steps.map((step, index) => {
        const after = predecessors(plan.steps, index)
        const fit = step.skill.value && methodFit(step.skill.value, step.kind ?? step.id, 'skill', skillContext(plan, step, options.context))
        return <details className="dsh-chef-step" key={step.id}
          ref={row => { if (row) rows.current.set(step.id, row); else rows.current.delete(step.id) }}>
        <summary>
          <span className="dsh-chef-number">{String(index + 1).padStart(2, '0')}</span>
          <span><strong>{planText(step.title)}</strong><span className="dsh-chef-role-name">{roleName(step.role.value)}</span>
            {fit && ['weak', 'incompatible'].includes(fit.level) && <FitLabel fit={fit} label={t('skills.primary')} />}
            <StepModel step={step}/>
            <SkillLine primary={step.skill.value} supporting={[step.helper1.value,step.helper2.value].filter(Boolean)} />
          </span>
          <span className="dsh-chef-step-mode">{modeSummary(fields.map(field => step[field]), t)}</span>
        </summary>
        <div className="dsh-chef-inside">
          <small>{after.length ? t('adaptive.follows', { names: after.map(id => planText(plan.steps.find(entry => entry.id === id)?.title ?? id)).join(' · ') }) : t('adaptive.root')}</small>
          <p>{instruction(step.instructions)}</p>
          <div className="dsh-chef-expected">
            {step.check && step.check !== step.evidence && <p><strong>{t('adaptive.check')}</strong>{instruction(step.check)}</p>}
            <p><strong>{t('chef.evidence')}</strong>{planText(step.evidence)}</p>
          </div>
          {browse && !started && <button type="button" className="dsh-chef-btn" onClick={() => browse(step.id)}>{t('skills.explore',{role:roleName(step.role.value)})} →</button>}
          {fields.map(field => <FieldControl key={field} field={field} step={step} plan={plan} choice={step[field]} options={options} change={change} />)}
        </div>
        </details>
      })}
    </fieldset>
    {(!started || savedPaths) && <details className="dsh-chef-frozen dsh-chef-proof">
      <summary>{t('chef.files')} · {plan.files?.length ?? 0}</summary>
      <p>{t('chef.fileHint')}</p>
      {started ? <pre>{savedPaths}</pre> : <>
        <textarea value={editingPaths ?? savedPaths} rows={2} disabled={!!busy || stale || discard}
          aria-label={t('chef.files')} placeholder="src/export.ts" maxLength={4104}
          onChange={e => setEditingPaths(e.target.value)}/>
        {changed && <div className="dsh-chef-buttons">
          <button className="dsh-chef-btn" disabled={!!busy} onClick={() => setEditingPaths(undefined)}>{t('chef.cancel')}</button>
          <button className="dsh-chef-btn" disabled={!!busy || stale} onClick={() => change('evidence', undefined,
            editingPaths.split(/\r?\n/).map(s => s.trim()).filter(Boolean))}>{t('chef.saveFiles')}</button>
        </div>}
      </>}
    </details>}
    </fieldset>
    {!started && <>
      <small>{t('chef.rules')}</small>
      {plan.issues.length > 0 && <div role="alert" className="dsh-chef-notice">
        <strong>{t('chef.required')}</strong>
        <ul>{plan.issues.map((issue, index) => <li key={index}>{message(issue)}</li>)}</ul>
      </div>}
      <div className="dsh-chef-line dsh-chef-footer">
        {discard ? <>
          <strong>{t('chef.confirm')}</strong>
          <div className="dsh-chef-buttons">
            <button className="dsh-chef-btn" disabled={!!busy} onClick={() => setDiscard(false)}>{t('chef.cancel')}</button>
            <button className="dsh-chef-btn danger" disabled={!!busy || stale} onClick={() => change('discard')}>{t('chef.discard')}</button>
          </div>
        </> : <>
          <button className="dsh-chef-btn ghost" disabled={!!busy || stale} onClick={() => setDiscard(true)}>{t('chef.discard')}</button>
          <div className="dsh-chef-buttons">
            <button className="dsh-chef-btn" disabled={!!busy || stale || dirty || answerDirty || !!pendingControl} onClick={() => change('refresh')}>{t('chef.refresh')}</button>
            {!scopeReady(plan) && !!plan.interview && <button className="dsh-chef-btn" onClick={()=>rounds.current?.scrollIntoView({block:'center'})}>{t('control.required')} ↑</button>}
            <button className="dsh-chef-btn primary" disabled={!!busy || stale || changed || dirty || !!pendingControl || answerDirty || !scopeReady(plan) || plan.issues.length > 0} onClick={() => change('start')}>
              {busy === 'start' ? t('chef.starting') : t(plan.control?.mode==='autonomous'?'control.authorize':'chef.start')}
            </button>
          </div>
        </>}
      </div>
    </>}
  </section>
}

function isHuman(task: BoardTask): boolean { return reviewState(task) === 'human-pending' }
function needsHelp(task: BoardTask): boolean {
  if (waitingOnDependency(task)) return false
  return isHuman(task) || task.status === 'failed' || task.status === 'blocked' || task.acceptanceState === 'held'
}
function isActive(task: BoardTask): boolean { return ['running', 'dispatching', 'reviewing'].includes(task.status) && !needsHelp(task) }
function isDone(task: BoardTask): boolean {
  return task.status === 'completed' && (task.acceptanceState === 'accepted' || (!task.attemptRevoked && task.acceptanceState === undefined))
}

// Preserve the host's task order. Older runs report completion only. Never
// turn a skipped, unavailable or failed review into an approval.
function RunProgress({ activity, notification, run, runs, tasks, selectedTask, onSelect, onView, timeAgo }: Pick<OverviewProps, 'activity' | 'notification' | 'runs' | 'tasks' | 'selectedTask' | 'onSelect' | 'onView' | 'timeAgo'> & { run: BoardRun }): JSX.Element {
  const t = useT()
  const byId = new Map(tasks.map(task => [task.id, task]))
  const order = new Map(run.taskIds?.map((id, index) => [id, index]))
  const ordered = [...tasks].sort((a, b) => (order.get(a.id) ?? Infinity) - (order.get(b.id) ?? Infinity))
  const controls=ordered.find(task=>task.chef?.control)?.chef?.control
  const activeLimit=tasks.find(task=>task.status==='running' && task.runDeadlineAt)?.runDeadlineAt
  const accepted = tasks.filter(isDone).length
  const active = tasks.filter(isActive).length
  const waiting = tasks.filter(task => ['pending', 'retrying'].includes(task.status) || isHuman(task) || waitingOnDependency(task)).length
  const problems = tasks.filter(task => !isHuman(task) && needsHelp(task)).length
  const count = t(tasks.every(task => task.acceptanceState !== undefined) ? 'chef.accepted' : 'chef.done', { n: accepted, total: tasks.length })
  return <section className="dsh-chef-paper dsh-chef-progress">
    <div className="dsh-chef-line">
      <span className="dsh-chef-eyebrow">{t('chef.run')}</span>
      <small>{t('field.updated')} {timeAgo(run.updatedAt ?? run.createdAt, t)}</small>
    </div>
    <div className="dsh-chef-line dsh-chef-title">
      {runs.length > 1 ? <select aria-label={t('chef.run')} value={run.id} onChange={event => onSelect(event.target.value)}>
        {runs.map(r => <option key={r.id} value={r.id}>{r.title} · {runLabel(r,tasks,t)}</option>)}
      </select> : <h3>{run.title}</h3>}
      <span className="dsh-chef-tag">{runLabel(run,tasks,t)}</span>
    </div>
    {run.dispatch?.cwd && <small>{run.dispatch.cwd}</small>}
    {controls && <small>{t('control.'+controls.mode)} · {activeLimit?t('control.remaining',{n:Math.max(0,Math.ceil((activeLimit-Date.now())/60000))}):t('control.total',{n:controls.runMinutes})}
      {controls.project && ' · '+t('control.project')+' · '+controls.project}</small>}
    {notification}
    {run.pauseReason && <p className="dsh-chef-notice">{run.pauseReason}</p>}
    {tasks.length === 0 ? <p>{t('flow.noTasks')}</p> : <>
      <div className="dsh-chef-line dsh-chef-counts" role="status">
        <strong>{count}</strong>
        <small>{t('chef.active', { n: active })} · {t('chef.waiting', { n: waiting })}{problems > 0 && ' · ' + t('chef.problems', { n: problems })}</small>
      </div>
      <div className="dsh-chef-meter" aria-hidden="true">
        {ordered.map(task => <span key={task.id} data-state={needsHelp(task) || (task.chef?.check && isDone(task) && workerCheck(task.summary).status !== 'reported') ? 'attention' : isDone(task) ? 'done' : isActive(task) ? 'active' : ''} />)}
      </div>
      {active > 0 && activity && activity.total > 0 && <small className="dsh-chef-model-activity">
        {t('skills.activity', {total:activity.total, sent:activity.sent})}{activity.failed > 0 && ' · '+t('skills.failures',{n:activity.failed})}
      </small>}
      <div className="dsh-chef-line">
        <div><span className="dsh-chef-eyebrow">{t('chef.recent')}</span>
          {ordered.some(task=>!!task.chef) && <small>{t('skills.snapshot')}</small>}</div>
        <button className="dsh-chef-btn ghost" onClick={() => onView('flow')}>{t('chef.flow')} ↗</button>
      </div>
      {ordered.map((task, index) => {
        const dependencies = (task.blockedBy ?? []).filter(id => !byId.has(id) || !isDone(byId.get(id)!))
        const showReview = ['exhausted', 'unavailable', 'invalidated', 'skipped', 'approved', 'changes-requested'].includes(reviewState(task))
        const proof = task.chef?.check && isDone(task) ? workerCheck(task.summary).status : undefined
        const state = proof ? t('proof.'+proof) : waitingOnDependency(task) ? t('phase.waiting') : isHuman(task) ? t('chef.human') : task.acceptanceState === 'held' ? t('chef.held') : statusT(task.status)
        return <button key={task.id} className="dsh-chef-task-row" aria-expanded={selectedTask?.id === task.id}
          data-state={needsHelp(task) || (proof && proof !== 'reported') ? 'attention' : isActive(task) ? 'active' : ''} onClick={() => onSelect(run.id, task)}>
          <span className="dsh-chef-number">{String(index + 1).padStart(2, '0')}</span>
          <span><strong>{planText(task.subject)}</strong><small>{roleName(task.role)}
            {task.interruption && task.status === 'failed' && ' · ' + t('chef.connectionLost')}
            {showReview && ` · ${reviewLabel(task, t)}`}
            {dependencies.length > 0 && ` · ${t('chef.blocker', { names: dependencies.map(id=>byId.has(id)?stepName(byId.get(id)!,run.taskIds):id).join(', ') })}`}
          </small>
          {task.chef && <WorkerModel agent={task.agent}/>}
          {task.chef && <SkillLine {...assigned(task)} />}
          <ClockLine task={task}/>
          {held(task) && <small className="dsh-chef-quiet">{cause(task,t)}</small>}
          {isActive(task) && task.nudgedAt && (!task.lastNoteAt || task.lastNoteAt < task.nudgedAt) && <small className="dsh-chef-quiet">{t('skills.quiet')}</small>}
          {isActive(task) && task.checkpoint && <small className="dsh-chef-checkpoint-line">
            {t('chef.checkpoint')} · {shortNote(task.checkpoint)}
          </small>}
          </span>
          <span className="dsh-chef-step-mode">{state}</span>
        </button>
      })}
    </>}
    <div className="dsh-chef-footer">
      <button className="dsh-chef-btn" onClick={() => onView('board')}>{t(run.report ? 'chef.report' : 'chef.board')} ↗</button>
    </div>
  </section>
}

export function TaskEvidence({ task }: { task: BoardTask }): JSX.Element {
  const t = useT()
  const outcomes = task.evidenceOutcomes ?? []
  return <div className="dsh-chef-evidence">
    <h4>{t('field.evidenceOutcomes')}</h4>
    {outcomes.length === 0 && <p>{t('chef.checks')}</p>}
    {outcomes.map((outcome, index) => {
      const result = outcome.timedOut === true ? t('chef.timeout')
        : typeof outcome.spawnError === 'string' ? outcome.spawnError
          : typeof outcome.exitCode === 'number' ? t('chef.exit', { code: outcome.exitCode })
            : typeof outcome.status === 'string' ? fieldText(outcome.status) : t('chef.unknown')
      return <p key={index}>
        <code>{String(outcome.command ?? outcome.path ?? index + 1)}</code>
        <strong>{result}</strong>
      </p>
    })}
    {!!task.evidence?.files?.length && <>
      <p>{t('chef.files')}</p><pre>{task.evidence.files.join('\n')}</pre>
      {task.artifactDigest && <p>{t('chef.candidate')} <code>{task.artifactDigest}</code></p>}
    </>}
    {task.attemptId && <p>{t('chef.attempt')} <code>{task.attemptId}</code></p>}
    {outcomes.length > 0 && <details>
      <summary>{t('chef.raw')}</summary>
      <pre className="dsh-chef-brief">{JSON.stringify(outcomes, null, 2)}</pre>
    </details>}
  </div>
}

// A single, session-keyed editor stays mounted while changing views. Chat can
// change a plan independently, so reopen the confirmed revision on return.
// Board updates continue to come from the shared store. No per-run polling.
export function ChefOverview(props: OverviewProps): JSX.Element | null {
  const { sessionId, cwd, active, run, runs, tasks, onSelect, stale } = props
  const t = useT()
  const owner = useRequestOwner()
  const inFlight = useRef(false)
  const alert = useRef<HTMLDivElement>(null)
  const overview = useRef<HTMLElement>(null)
  const [pending, setPending] = useState<string>()
  const [state, setState] = useState<ChefState>()
  const [goal, setGoal] = useState('')
  const [bare, setBare] = useState(false)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState<Action | null>(null)
  const [error, setError] = useState('')
  const [outdated, setOutdated] = useState(false)
  const [incoming, setIncoming] = useState(false)
  const [editing, setEditing] = useState(false)
  const editingRef = useRef(false)
  const [reset, setReset] = useState(0)
  const onEditing = useCallback((next:boolean) => {
    editingRef.current = next
    setEditing(next)
  }, [])
  const [exploring,setExploring] = useState<string | null>(null)
  const plan = state?.plan
  const draft = plan && !plan.runId ? plan : null
  const workspace = draft?.cwd ?? cwd
  // A different run may be selected when browsing the broader workspace.
  // Do not label that run with this chat's frozen assignments.
  const libraryPlan = draft ?? (plan?.runId === run?.id ? plan : null)
  const focusedStep = !draft && libraryPlan && props.selectedTask?.runId === run?.id ? props.selectedTask?.id : undefined

  const request = useCallback(async (body?: ChefRequest, discardLocal = false) => {
    if (!sessionId || inFlight.current) return
    inFlight.current = true
    const token = owner.begin()
    setBusy(body?.action ?? 'load')
    setError('')
    let mustReload = true
    try {
      const response = await fetch(swarmPath('plan') + (body ? '' : '?sessionId=' + encodeURIComponent(sessionId)), {
        signal: token.signal, cache: 'no-store',
        ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
      })
      const next = await response.json() as ChefState & { error?: string }
      if (!token.owns()) return
      if (!response.ok) {
        mustReload = !body || response.status === 409 || response.status >= 500
        throw new Error(next?.error ?? `HTTP ${response.status}`)
      }
      if (!next?.options || !Array.isArray(next.notices) ||
        (next.plan !== null && (next.plan?.sessionId !== sessionId || !Array.isArray(next.plan.steps)))) {
        throw new Error(t('chef.invalid'))
      }
      // An input can be edited while a background read is in flight.
      if (!body && !discardLocal && editingRef.current) { setIncoming(true); return }
      if (discardLocal || body) {
        onEditing(false)
        setIncoming(false)
        if (discardLocal) setReset(n=>n+1)
      }
      setState(next)
      setOutdated(false)
      if (body?.action === 'create') { setGoal(''); setOpen(false); setBare(false) }
      if (body?.action === 'discard') setOpen(true)
      if (body?.action === 'start' && next.plan?.runId) {
        setPending(next.plan.runId)
        boardStore().refresh()
      }
    } catch (err) {
      if (token.owns()) {
        setError(err instanceof Error ? err.message : String(err))
        setOutdated(mustReload)
      }
    } finally {
      if (token.owns()) {
        inFlight.current = false
        setBusy(null)
      }
    }
  }, [owner, sessionId, t, onEditing])

  useEffect(() => {
    if (active && !editingRef.current) void request()
  }, [active, request])
  useEffect(() => {
    if (sessionId) return boardStore().onProposal(id => {
      if (id === sessionId) setIncoming(true)
    })
  }, [active, sessionId])
  useEffect(() => {
    if (!incoming || !active || editing || busy || inFlight.current) return
    setIncoming(false)
    void request()
  }, [incoming, active, editing, busy, request])
  useEffect(() => () => { inFlight.current = false }, [])
  useEffect(() => {
    if (error) alert.current?.scrollIntoView({ block: 'nearest' })
  }, [error])
  useEffect(() => {
    if (overview.current) overview.current.scrollTop = 0
  }, [plan?.id, plan?.runId])
  useEffect(() => {
    if (active && pending && runs.some(candidate => candidate.id === pending)) {
      onSelect(pending)
      setPending(undefined)
    }
  }, [active, pending, runs, onSelect])

  if (!active && !draft) return null
  const change: Change = (action, edits, files, layerEdit) => {
    if (action === 'load') {
      boardStore().refresh()
      void request(undefined, editing)
    } else if (sessionId && !outdated) {
      void request({
        action, sessionId, edits, files, goal: action === 'create' ? goal.trim() : undefined,
        ...(action === 'create' && bare ? { layers: bareLayers } : layerEdit),
        id: plan?.id, revision: plan?.revision,
      })
    }
  }
  const visible = new Map(runs.map(r => [r.id, r]))
  const attention = tasks.filter(task => visible.has(task.runId) && needsHelp(task))
    .sort((a, b) => Number(isHuman(b)) - Number(isHuman(a)) || a.updatedAt - b.updatedAt)
  const problems = attention.filter(task => !isHuman(task))
  const compose = !draft && (open || !run)
  return <main className="dsh-chef-overview" ref={overview}>
    <div className="dsh-chef-stack">
      <div className="dsh-chef-line dsh-chef-context">
        <span title={workspace ?? undefined}><strong>{t('chef.project')}</strong>{workspace && ` · ${workspace}`}</span>
        <div className="dsh-chef-buttons">
          {state && <button type="button" className="dsh-chef-btn dsh-chef-library" onClick={() => setExploring(focusedStep ?? '')}
            aria-haspopup="dialog">{t('skills.title')} · {library.length}</button>}
          {!!props.otherRuns && <button className="dsh-chef-btn ghost" onClick={props.onWorkspace}>{t('scope.others', {n: props.otherRuns})} ↗</button>}
          {draft && <small title={new Date(draft.updatedAt).toLocaleString(language())}>{t('chef.edited', { time: props.timeAgo(draft.updatedAt, t) })}</small>}
          <button className="dsh-chef-btn ghost" disabled={!!busy} title={t('chef.reloadHint')} onClick={() => change('load')}>↻ {t(editing?'chef.discardReload':'chef.reload')}</button>
          {!!run && !draft && state && <button className="dsh-chef-btn" disabled={!!busy} onClick={() => setOpen(!open)}>{open ? t('chef.cancel') : '+ ' + t('chef.new')}</button>}
        </div>
      </div>
      {incoming && editing && <div className="dsh-chef-notice" role="status">{t('chef.incomingEdit')}</div>}
      {error && <div ref={alert} className="dsh-chef-notice" role="alert">{message(error)}{outdated && state && <p>{t('chef.changed')}</p>}</div>}
      {stale && <div className="dsh-chef-notice" role="status">{t('chef.stale')}</div>}
      {problems.length > 0 && <section className="dsh-chef-notice">
        <strong>{t('chef.attention')} · {problems.length}</strong>
        <div className="dsh-chef-inbox">
          {problems.map(task => <button key={task.runId + '/' + task.id} onClick={() => onSelect(task.runId, task)}>
            <span>{visible.get(task.runId)?.title} · {planText(task.subject)}{held(task)? " · "+cause(task,t):""}</span>
            <strong>{t(held(task) || task.interruption && task.status === 'failed' ? 'chef.openRecovery' : isHuman(task) ? 'chef.human' : 'chef.blocked')} →</strong>
          </button>)}
        </div>
      </section>}
      {pending && !visible.has(pending) && <div role="status">{t('chef.started', { id: pending })}</div>}
      {state?.notices.map((notice, i) => <div role="status" className="dsh-chef-notice" key={i}>{message(notice)}</div>)}
      {!sessionId ? <p>{t('chef.empty')}</p> : !state && !error ? <p role="status">{t('chef.loading')}</p> : null}
      {state && compose && <section className="dsh-chef-paper dsh-chef-compose">
        {!run && props.scope === 'chat' && <div className="dsh-chef-chat-hint">{t('scope.empty')}</div>}
        <h3>{t('chef.goal')}</h3>
        <p>{t('chef.guide')}</p>
        <fieldset disabled={!!busy}>
          <div className="dsh-chef-line">
            <LayerPresets bare={bare} recommended={!bare} onSelect={setBare} />
            <small>{t(bare ? 'adaptive.bareHint' : 'adaptive.recommendedHint')}</small>
          </div>
        </fieldset>
        <textarea rows={3} aria-label={t('chef.goal')} placeholder={t('chef.placeholder')} value={goal}
          disabled={busy === 'create'} onChange={event => { setGoal(event.target.value); setOpen(true) }} maxLength={4096} />
        <div className="dsh-chef-line">
          <div className="dsh-chef-buttons">
            {!goal ? <>
              <small>{t('chef.example')}</small>
              {['create', 'bug', 'optimize'].map(route =>
                <button key={route} className="dsh-chef-btn ghost" onClick={() => { setGoal(t(`chef.example.${route}`)); setOpen(true) }}>{t(`chef.route.${route}`)}</button>)}
            </> : <small>{goal.length} / 4096</small>}
          </div>
          <button className="dsh-chef-btn primary" disabled={!goal.trim() || !!busy || outdated} onClick={() => change('create')}>
            {t(busy === 'create' ? 'chef.drafting' : 'chef.draft')} →
          </button>
        </div>
        <small>{t('chef.prompt')}</small>
      </section>}
      {draft && goal && <details><summary>{t('chef.retained')}</summary><p>{goal}</p></details>}
      {draft && state && <PlanEditor browse={setExploring} onEditing={onEditing} key={'draft:' + draft.id + ':' + reset} plan={draft} options={state.options} change={change} busy={busy} stale={outdated || stale} />}
      {plan?.runId && plan.runId===run?.id && plan.layers?.grill && <details className="dsh-chef-frozen">
        <summary>00 · {t('control.grill')} · {t(scopeReady(plan)?'control.confirmed':'control.legacy')}</summary>
        {plan.interview?.confirmedAt && <ScopeRounds plan={plan} send={()=>{}}/>}
      </details>}
      {run && (!draft || !!props.selectedTask || ['running','paused','planning','awaiting-endorsement'].includes(run.status)) && <RunProgress {...props} run={run} tasks={tasks.filter(task => task.runId === run.id)} />}
      {state && plan?.runId && run?.id === plan.runId && <details className="dsh-chef-frozen">
        <summary>{t('chef.approved')} · {t('chef.rev', { n: plan.revision })}</summary>
        <PlanEditor plan={plan} options={state.options} change={change} busy={busy} stale />
      </details>}
    {state && <SkillGuide skills={state.options.skills} updatesOnly />}
    {active && state && exploring !== null && <SkillExplorer key={'explorer:' + (libraryPlan?.id ?? 'browse')} skills={state.options.skills} skillsByRole={state.options.skillsByRole} plan={libraryPlan}
      initialStep={exploring || undefined} context={state.options.context} disabled={!!busy || outdated || stale} message={error || (busy ? t('chef.saving') : stale || outdated ? t('chef.stale') : '')}
      edit={draft && !editing ? edit => change('edit',[edit]) : undefined} close={() => setExploring(null)} />}
    </div>
  </main>
}

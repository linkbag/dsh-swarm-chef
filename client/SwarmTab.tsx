import { message, fieldText } from './messages'
import { planText, roleName, brief } from './workflow-i18n'
import { LanguagePicker } from './LanguagePicker'
import { language } from './locale'
import { ClockLine, held, cause, runLabel, stepName } from './RunControls'
import { CheckResults } from './CheckResults'
import { assigned, SkillLine, TaskSkills } from './AssignedSkills'
import { ReportPanel } from './ReportPanel'
import { ReportText } from './ReportText'
import { ApprovalBar, approvalQueue, ReviewDock, NoticeStatus } from './Decisions'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { boardStore, swarmPath, type BoardActionBody, type Board, type BoardRun, type BoardRunState, type BoardSyncState, type BoardTask } from './board-store'
import { ChefOverview, TaskEvidence } from './ChefOverview'
import { DutyTableEditor } from './DutyTableEditor'
import { FlowChart } from './FlowChart'
import { RuntimeSettings } from './RuntimeSettings'
import { statusT, useT, t as translate } from './locale'
import { isCurationAction, isHostStale, isUnknownActionError } from './version'
import { formatWriteScope } from './write-scope'
import { resolveBoardSelection, selectionAfterSuccessfulAction, toggleTask, visibleRuns, type RunScope, type TaskKey, type WorkspaceState } from './board-selection'
import { agentIdentity, reviewLabel, reviewState, waitingOnDependency } from './review-state'
import { useRequestOwner } from './use-request-owner'

type View = 'overview' | 'board' | 'flow' | 'roster'
type T = (key: string, vars?: Record<string, string | number>) => string

const STATUS_COLUMNS: Array<{ key: string; labelKey: string; statuses: string[] }> = [
  { key: 'queued', labelKey: 'col.queued', statuses: ['pending', 'retrying'] },
  { key: 'running', labelKey: 'col.running', statuses: ['dispatching', 'running', 'reviewing'] },
  { key: 'done', labelKey: 'col.done', statuses: ['completed'] },
  { key: 'attention', labelKey: 'col.attention', statuses: ['failed', 'blocked'] },
]

function statusColor(status: string): string {
  switch (status) {
    case 'completed': return 'var(--dsh-chef-ok, rgb(46, 160, 67))'
    case 'running': case 'dispatching': return 'var(--dsh-chef-info, rgb(56, 139, 253))'
    case 'reviewing': return 'rgb(210, 153, 34)'
    case 'paused': return 'rgb(227, 148, 36)'
    case 'retrying': case 'pending': return 'var(--dsh-chef-dim, rgba(125, 125, 125, 0.9))'
    default: return 'var(--dsh-chef-warn, rgb(219, 88, 96))'
  }
}

function timeAgo(at: number, t: T): string {
  // Clock skew (manual time changes, TZ shifts) can make timestamps land in
  // the "future" — clamp so nothing reads as a negative age.
  const seconds = Math.max(0, Math.round((Date.now() - at) / 1000))
  if (seconds < 60) return t('time.seconds', { n: seconds })
  if (seconds < 3600) return t('time.minutes', { n: Math.round(seconds / 60) })
  if (seconds < 86400) return t('time.hours', { n: Math.round(seconds / 3600) })
  return t('time.days', { n: Math.round(seconds / 86400) })
}

// The optional initial* props are a TEST SEAM for renderToStaticMarkup: the board,
// the tab and the selected task are otherwise only reachable through effects or a
// click, which a DOM-less render cannot produce. Production passes none of them.
export function SwarmTab({ sessionId, initialBoard, initialView, initialSelectedTask, initialError, initialActionError, initialSync }: {
  sessionId?: string
  initialBoard?: Board
  initialView?: View
  initialSelectedTask?: BoardTask
  initialError?: string
  initialActionError?: string
  initialSync?: BoardSyncState
} = {}): JSX.Element {
  const t = useT()
  const [board, setBoard] = useState<Board | null>(initialBoard ?? null)
  const [error, setError] = useState<string | null>(initialError ?? null)
  const [sync, setSync] = useState<BoardSyncState>(initialSync ?? (initialBoard === undefined ? 'connecting' : 'snapshot'))
  const [selectedRunId, setSelectedRunId] = useState<string | null>(initialSelectedTask?.runId ?? null)
  const [selectedTaskKey, setSelectedTaskKey] = useState<TaskKey | null>(initialSelectedTask === undefined ? null : { runId: initialSelectedTask.runId, id: initialSelectedTask.id })
  const workspaceOwner = useRequestOwner()
  const actionOwner = useRequestOwner()
  const [view, setView] = useState<View>(initialView ?? (sessionId ? 'overview' : 'board'))
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(initialActionError ?? null)

  // A8: soft run management — a ⋯ menu per row (also on right-click), inline
  // rename, a two-step Remove from board, and a stronger two-step Delete
  // permanently. Every one of them travels the existing board action path as a
  // single append-only event, so no new request or connection is involved.
  const [menuRunId, setMenuRunId] = useState<string | null>(null)
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null)
  // A separate confirm for the permanent action: arming Remove must never arm it.
  const [confirmPurgeId, setConfirmPurgeId] = useState<string | null>(null)
  const [renamingRunId, setRenamingRunId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [showRemoved, setShowRemoved] = useState(false)

  // A broader view is an explicit choice in this conversation, never a global preference.
  const [filter, setFilter] = useState<{ sessionId?: string; scope: RunScope }>({ sessionId, scope: 'chat' })
  const scope: RunScope = !sessionId ? 'all' : filter.sessionId === sessionId ? filter.scope : 'chat'
  const [workspace, setWorkspace] = useState<WorkspaceState>({ sessionId, cwd: null, loading: !!sessionId, error: null })
  const workspaceLoading = !!sessionId && (workspace.sessionId !== sessionId || workspace.loading)
  const cwdUnresolvable = !!sessionId && !workspaceLoading && workspace.cwd === null

  const resetActions = useCallback(() => {
    actionOwner.cancel()
    setBusy(false)
    setActionError(null)
    setMenuRunId(null)
    setConfirmRemoveId(null)
    setConfirmPurgeId(null)
    setRenamingRunId(null)
  }, [actionOwner])

  const switchScope = useCallback((next: RunScope) => {
    resetActions()
    setFilter({sessionId, scope:next})
    setSelectedRunId(null)
    setSelectedTaskKey(null)
  }, [resetActions, sessionId])

  useEffect(() => {
    setFilter({sessionId, scope:'chat'})
    setSelectedRunId(null)
    setSelectedTaskKey(null)
    setMenuRunId(null)
    setConfirmRemoveId(null)
    setConfirmPurgeId(null)
    setRenamingRunId(null)
    setActionError(null)
    setBusy(false)
    actionOwner.cancel()
    const request = workspaceOwner.begin()
    setWorkspace({ sessionId, cwd: null, loading: !!sessionId, error: null })
    if (!sessionId) return () => { workspaceOwner.cancel() }
    void fetch(`${swarmPath('workspace')}?session=${encodeURIComponent(sessionId)}`, { signal: request.signal, cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        return response.json() as Promise<{ cwd?: string; unresolvable?: boolean }>
      })
      .then((info) => {
        if (!request.owns()) return
        const cwd = typeof info.cwd === 'string' && info.cwd.length > 0 ? info.cwd : null
        setWorkspace({ sessionId, cwd, loading: false, error: cwd === null ? translate('scope.unresolvableTitle') : null })
      })
      .catch((err: unknown) => {
        if (request.owns()) setWorkspace({ sessionId, cwd: null, loading: false, error: String(err instanceof Error ? err.message : err) })
      })
    return () => { workspaceOwner.cancel() }
  }, [sessionId, workspaceOwner, actionOwner])

  useEffect(() => {
    const store = boardStore()
    const release = store.retain()
    const unsubscribe = store.subscribe((next, err, state) => {
      setBoard(next)
      setError(err)
      setSync(state ?? (err === null ? 'snapshot' : 'reconnecting'))
    })
    return () => {
      unsubscribe()
      release()
    }
  }, [])

  const runs = useMemo(() => visibleRuns(board, scope, sessionId, workspace), [board, scope, sessionId, workspace])
  const { run, task: selectedTask } = useMemo(
    () => resolveBoardSelection(board, runs, selectedRunId, selectedTaskKey),
    [board, runs, selectedRunId, selectedTaskKey],
  )

  useEffect(() => { resetActions() }, [sessionId, scope, run?.id, resetActions])

  // Keys, never stored task snapshots: a live update replaces drawer contents,
  // and removed/filtered tasks cannot leave stale actions or resurrect later.
  useEffect(() => {
    const visible = (id: string | null): boolean => id !== null && runs.some((candidate) => candidate.id === id)
    if (selectedRunId !== null && !visible(selectedRunId)) setSelectedRunId(null)
    if (selectedTaskKey !== null && selectedTask === null) setSelectedTaskKey(null)
    if (menuRunId !== null && !visible(menuRunId)) setMenuRunId(null)
    if (renamingRunId !== null && !visible(renamingRunId)) setRenamingRunId(null)
    if (confirmRemoveId !== null && !visible(confirmRemoveId)) setConfirmRemoveId(null)
    if (confirmPurgeId !== null && !visible(confirmPurgeId) && !board?.removedRuns?.some((candidate) => candidate.id === confirmPurgeId)) setConfirmPurgeId(null)
  }, [runs, board, selectedRunId, selectedTaskKey, selectedTask, menuRunId, renamingRunId, confirmRemoveId, confirmPurgeId])

  const tasks = useMemo(
    () => (board !== null && run !== null ? board.tasks.filter((t) => t.runId === run.id) : []),
    [board, run],
  )

  // B1: is the RUNNING host older than this page? The browser re-reads this bundle
  // from disk on every load while the host only reloads at boot, so after an upgrade
  // the UI can offer actions the host never registered — observed as a bare
  // `unknown action "…"` with nothing happening (the 0.6.20 menu against a 0.6.17
  // host). Capabilities first, then version math, never disabled on a parse failure
  // — see client/version.ts.
  const hostVersion = board?.version ?? '?'
  const hostStale = board !== null && isHostStale(board.version, board.capabilities)
  const hostStaleTitle = t(Array.isArray(board?.capabilities) ? 'run.hostCapabilityMissing' : 'run.hostStaleTitle', { version: hostVersion })

  const runAction = useCallback(async (body: BoardActionBody) => {
    // Refuse the actions only a restarted host serves, so a stale host is never sent
    // a request it must reject. Every other action exists on every host.
    if (isCurationAction(body.action) && hostStale) {
      setActionError(hostStaleTitle)
      return
    }
    if (busy) return
    const request = actionOwner.begin()
    setBusy(true)
    setActionError(null)
    try {
      await boardStore().action(body, request.signal)
      if (!request.owns()) return
      setSelectedTaskKey((current) => selectionAfterSuccessfulAction(current, body))
    } catch (err) {
      if (!request.owns()) return
      const message = String(err instanceof Error ? err.message : err)
      // Last-resort net for any action a FUTURE release adds: a raw
      // `unknown action "…"` means the host has not registered it, which calls for a
      // restart rather than leaving the operator with an opaque string.
      setActionError(isUnknownActionError(message)
        ? translate('run.actionUnknown', { version: boardStore().get()?.version ?? '?' })
        : message)
    } finally {
      if (request.owns()) setBusy(false)
    }
  }, [hostStale, hostStaleTitle, busy, actionOwner])

  // A8: close the row menu on any outside click. The menu itself stops
  // propagation, so its own items — including the two-step confirms — never
  // close it before they act.
  useEffect(() => {
    if (menuRunId === null) return
    const close = (): void => { setMenuRunId(null); setConfirmRemoveId(null); setConfirmPurgeId(null) }
    document.addEventListener('click', close)
    return () => { document.removeEventListener('click', close) }
  }, [menuRunId])

  const startRename = useCallback((target: BoardRun) => {
    setMenuRunId(null)
    setConfirmRemoveId(null)
    setConfirmPurgeId(null)
    setRenamingRunId(target.id)
    setRenameValue(target.title)
  }, [])

  const commitRename = useCallback(() => {
    const id = renamingRunId
    setRenamingRunId(null)
    if (id === null) return
    const title = renameValue.trim()
    // An emptied field is a cancel rather than a failed request (the host rejects
    // a blank title too, so there is nothing to send).
    if (title.length === 0) return
    void runAction({ action: 'rename-run', runId: id, title })
  }, [renamingRunId, renameValue, runAction])

  // One path for all three board states: `removed` (recoverable recycle bin),
  // `visible` (restore) and `purged` (hidden from the board and the removed list).
  // The host records a single append-only event, and deletes nothing on disk
  // either way — the run stays in its view and in the log.
  const setBoardState = useCallback((runId: string, state: BoardRunState) => {
    setMenuRunId(null)
    setConfirmRemoveId(null)
    setConfirmPurgeId(null)
    void runAction({ action: 'set-run-board-state', runId, state })
  }, [runAction])

  const selectFromOverview = useCallback((runId: string, task?: BoardTask) => {
    setSelectedRunId(runId)
    setSelectedTaskKey(task ? { runId, id: task.id } : null)
  }, [])
  const stale = board === null || (sync !== 'live' && sync !== 'snapshot') || (error !== null && sync !== 'snapshot')
  const approvals = approvalQueue(runs, board?.tasks ?? [])
  const cwd = workspace.sessionId === sessionId ? workspace.cwd : null
  const reviewing = !!selectedTask && selectedTask.status === 'reviewing' &&
    (selectedTask.humanReview === true || selectedTask.reviewGate === 'human')
  const decisions = approvals.filter(entry => view === 'roster' || !entry.task || !reviewing ||
    entry.task.runId !== selectedTask?.runId || entry.task.id !== selectedTask?.id)
  const control = reviewing && selectedTask && run
    ? <ReviewDock tasks={tasks} key={JSON.stringify([sessionId,run.id,selectedTask.id,selectedTask.attemptId,selectedTask.reviewEpisode,selectedTask.artifactDigest])}
        task={selectedTask} run={run} sessionId={sessionId} cwd={cwd} send={runAction} blocked={busy || stale} />
    : null
  const ticking = board?.tasks.some(t=>t.status==='running' || t.humanReview) ?? false
  const [,tick] = useState(0)
  useEffect(()=>{
    if(!ticking)return
    const timer=setInterval(()=>tick(n=>n+1),15_000)
    return ()=>clearInterval(timer)
  },[ticking])
  const [note,setNote] = useState('')
  useEffect(()=>{setNote('')}, [selectedTask?.runId,selectedTask?.id,selectedTask?.attemptId,selectedTask?.status])
  const interrupted = selectedTask?.status === 'failed' && !!selectedTask.interruption
  const retryControl = selectedTask && !/RUN_TIME_LIMIT/.test(selectedTask.blockedReason??'') && !waitingOnDependency(selectedTask) && (selectedTask.status === 'failed' || selectedTask.status === 'blocked' || selectedTask.acceptanceState === 'held') && (
    <div className="dsh-chef-recovery">
    {selectedTask.chef&&<label>{t('control.retry')}
      <textarea maxLength={1200} rows={2} value={note} disabled={busy||stale} onChange={e=>setNote(e.target.value)} placeholder={t('control.note')}/>
    </label>}
    <button
      className="dsh-chef-btn primary"
      disabled={busy || stale}
      onClick={() => { void runAction({ action: 'retry-task', ...(note.trim()?{retryNote:note.trim()}:{}), runId: selectedTask.runId, taskId: selectedTask.id, taskObserved: { attemptId: selectedTask.attemptId, status: selectedTask.status, attemptRevoked: selectedTask.attemptRevoked } }) }}
    >
      {t(interrupted ? 'chef.retryInterrupted' : 'task.retry')}
    </button></div>
  )
  // One drawer instance for every view: the Flow canvas and the board share the
  // same selection, so re-nesting this inside the board branch is exactly the
  // defect this replaced (clicking a flow box highlighted the task but opened
  // nothing). tests/flow-drawer.test.ts pins the Flow case.
  const taskDrawer = selectedTask !== null ? (
    <ReportPanel key={selectedTask.runId + '/' + selectedTask.id} task={selectedTask} board={view === 'board'}
      close={() => setSelectedTaskKey(null)} controls={control}>
      {interrupted && <div className="dsh-chef-notice" role="status">
        <strong>{t('chef.connectionLost')} · {selectedTask.interruption}</strong>
        <p>{t('chef.recoveryHint')}</p>
        {selectedTask.agent?.model && <p className="dsh-chef-approval-route">
          {t('chef.approvedModel')} · <strong>{selectedTask.agent.model}</strong>
          {selectedTask.agent.effort && ' · ' + fieldText(selectedTask.agent.effort)}
        </p>}
      </div>}
      {held(selectedTask) && <div className="dsh-chef-notice" role="status"><strong>{t('control.paused')}</strong><p>{cause(selectedTask,t)}</p></div>}
      <ClockLine task={selectedTask}/>
      {selectedTask.lastCapture && <small>{t('control.snapshot')} · {selectedTask.lastCapture.summary}</small>}
      {selectedTask.retryNote && <p className="dsh-chef-brief">{t('control.advice')} · {selectedTask.retryNote}</p>}
      {retryControl}
      {waitingOnDependency(selectedTask) && <p className="dsh-chef-notice">{t('chef.waitForStep', { names: selectedTask.blockedBy!.map(id=>{const dep=tasks.find(t=>t.id===id);return dep?stepName(dep,run?.taskIds):id}).join(', ') })}</p>}
      {selectedTask.checkpoint && selectedTask.checkpoint !== selectedTask.lastNote && selectedTask.status !== 'completed' && <>
        <h4>{t('chef.checkpoint')}</h4><p className="dsh-chef-brief">{selectedTask.checkpoint}</p>
      </>}
      <TaskSkills task={selectedTask} />
      <CheckResults task={selectedTask} tasks={tasks} />
      {selectedTask.summary ? <>
        <h4>{t('field.finalSummary')}</h4>
        <ReportText text={selectedTask.summary} />
      </> : null}
      <details key={selectedTask.summary ? 'done' : 'active'} open={!selectedTask.summary} className="dsh-chef-disclosure">
        <summary>{t('field.brief')}</summary>
        <p className="dsh-chef-brief">{selectedTask.chef?brief(selectedTask.description):selectedTask.description}</p>
      </details>
      {(selectedTask.fileWarnings?.length ?? 0) > 0 && <div role="alert" className="dsh-chef-action-error">
        <h4>{t('field.fileWarnings')}</h4>
        <ul>{selectedTask.fileWarnings?.map((warning, index) => <li key={index}>{warning}</li>)}</ul>
      </div>}
      <TaskEvidence task={selectedTask} />
      {selectedTask.reviewFeedback !== undefined && selectedTask.reviewFeedback.length > 0 && (
        <>
          <h4>{t('field.reviewerFeedback')}</h4>
          <p className="dsh-chef-brief">{selectedTask.reviewFeedback}</p>
        </>
      )}
      {selectedTask.lastNote !== undefined && selectedTask.lastNote !== selectedTask.summary && (
        <>
          <h4>{t('field.latestNote')}</h4>
          <p className="dsh-chef-brief">{selectedTask.lastNote}</p>
        </>
      )}
      <details className="dsh-chef-disclosure">
      <summary>{t('report.metadata')} · {roleName(selectedTask.role)}</summary>
      <dl>
        <dt>{t('field.task')}</dt><dd><code>{selectedTask.id}</code></dd>
        <dt>{t('field.status')}</dt><dd style={{ color: statusColor(selectedTask.status) }}>{statusT(selectedTask.status)}{selectedTask.blockedReason !== undefined ? ` — ${message(selectedTask.blockedReason)}` : ''}</dd>
        <dt>{t('field.role')}</dt><dd><kbd>{roleName(selectedTask.role)}</kbd></dd>
        <dt>{t(selectedTask.chef ? 'chef.worker' : 'field.builder')}</dt>
        <dd>{agentIdentity(selectedTask.agent, t('field.identityUnknown'))}</dd>
        {!!selectedTask.requestRetries && <><dt>{t('chef.requestRetries')}</dt><dd>{selectedTask.requestRetries}</dd></>}
        <dt>{t('field.reviewStatus')}</dt><dd>{reviewLabel(selectedTask, t)}</dd>
        {selectedTask.executionState !== undefined && <><dt>{t('field.executionState')}</dt><dd>{fieldText(selectedTask.executionState)}</dd></>}
        {selectedTask.chef && <>
          <dt>{t('chef.skill')}</dt><dd>{selectedTask.chef.role?.skill?.name || t('chef.default')}</dd>
          {!!selectedTask.chef.helpers?.length && <><dt>{t('chef.helpersUsed')}</dt><dd>{selectedTask.chef.helpers.map(h => h.name).join(', ')}</dd></>}
          <dt>{t('chef.rev', { n: selectedTask.chef.revision })}</dt><dd><code>{selectedTask.chef.planId.slice(0, 8)}</code></dd>
        </>}
        {selectedTask.artifactState !== undefined && (!selectedTask.chef || !!selectedTask.evidence?.files?.length) && <><dt>{t('field.artifactState')}</dt><dd>{fieldText(selectedTask.artifactState)}</dd></>}
        {selectedTask.acceptanceState !== undefined && <><dt>{t('field.acceptanceState')}</dt><dd>{fieldText(selectedTask.acceptanceState)}</dd></>}
        {selectedTask.provenance !== undefined && <><dt>{t('field.provenance')}</dt><dd>{fieldText(selectedTask.provenance)}</dd></>}
        {selectedTask.blockedBy !== undefined && selectedTask.blockedBy.length > 0 && (
          <>
            <dt>{t('field.dependsOn')}</dt><dd>{selectedTask.blockedBy.map((b) => <code key={b}>{b}</code>)}</dd>
          </>
        )}
        {(selectedTask.reviewBy !== undefined || selectedTask.reviewerAgent !== undefined || selectedTask.humanReview === true || selectedTask.reviewGate === 'human') && (
          <>
            <dt>{t('field.reviewer')}</dt>
            <dd>{selectedTask.reviewBy && <kbd>{selectedTask.reviewBy}</kbd>}{' '}{agentIdentity(selectedTask.reviewerAgent, selectedTask.humanReview === true || selectedTask.reviewGate === 'human' ? t('field.human') : t('field.identityUnknown'))}{(selectedTask.reviews ?? 0) > 0 ? ` ${t('field.rounds', { count: selectedTask.reviews ?? 0, plural: (selectedTask.reviews ?? 0) === 1 ? '' : 's' })}` : ''}</dd>
          </>
        )}
        {Array.isArray(selectedTask.writes) && selectedTask.writes.length > 0 && (
          <>
            <dt>{t('field.writeScope')}</dt>
            <dd>
              {formatWriteScope(selectedTask.writes).map((label, i) => (
                // Formatting lives in client/write-scope.ts (pure, unit-tested):
                // a config-authored scope can be an object, and a malformed
                // payload must never print "[object Object]" or throw.
                <code key={i}>{label}</code>
              ))}
            </dd>
          </>
        )}
        <dt>{t('field.attempts')}</dt><dd>{selectedTask.attempts}</dd>
        <dt>{t('field.updated')}</dt><dd>{timeAgo(selectedTask.updatedAt, t)}</dd>
      </dl>
      </details>
    </ReportPanel>
  ) : null
  return (
    <div className="dsh-chef-tab" lang={language()}>
      <header className="dsh-chef-header">
        <h2>
          <svg viewBox="0 0 28 26" width="25" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
            <path d="M4 18a10 10 0 0 1 20 0M2 21h24M14 7V4M11 4h6" />
            <circle cx="10" cy="15" r="1.25" fill="currentColor" />
            <circle cx="18" cy="15" r="1.25" fill="currentColor" />
          </svg>
          Swarm Chef
        </h2>
        <nav className="dsh-chef-segments" aria-label={t('chef.views')}>
          {(['overview', 'board', 'flow', 'roster'] as const).map(page =>
            <button key={page} aria-current={view === page ? 'page' : undefined}
              className={view === page ? 'dsh-chef-segment active' : 'dsh-chef-segment'}
              onClick={() => setView(page)}>{t('tab.' + page)}</button>)}
        </nav>
        <LanguagePicker compact />
        {sessionId && <select className="dsh-chef-scope" value={scope === 'workspace' && cwdUnresolvable ? 'all' : scope} aria-label={t('scope.title')}
          title={scope === 'chat' ? t('scope.hint') : workspaceLoading ? t('scope.resolving') : cwdUnresolvable ? t('scope.unresolvableTitle') : t('scope.title')}
          onChange={event => switchScope(event.target.value as RunScope)}>
          <option value="chat">{t('scope.chat')}</option>
          <option value="workspace" disabled={cwdUnresolvable || workspaceLoading}>{t('scope.workspace')}</option>
          <option value="all">{t('scope.all')}</option>
        </select>}
        <span role="status" className={error !== null || sync !== 'live' ? 'dsh-chef-pill warn' : 'dsh-chef-pill'}
          title={error ?? (board ? t('pill.info', { version: board.version, seq: board.seq, count: runs.length, plural: runs.length === 1 ? '' : 's' }) : undefined)}>
          {t(`sync.${sync}`)}
        </span>
      </header>
      <ApprovalBar pending={decisions} onOpen={(destination, step) => {
        if (!step || view === 'roster') setView(step ? 'overview' : 'board')
        selectFromOverview(destination.id, step)
      }} />
      {error !== null && <p role="alert" className="dsh-chef-action-error">{t('board.refreshError', { error:message(error) })}{' '}<button className="dsh-chef-btn ghost" onClick={() => { boardStore().refresh() }}>{t('board.refresh')}</button></p>}
      {actionError !== null && <p role="alert" className="dsh-chef-action-error">{message(actionError)}</p>}
      {workspace.error !== null && workspace.sessionId === sessionId && scope === 'workspace' && <p role="alert" className="dsh-chef-action-error">{t('scope.fallback', { error: workspace.error })}</p>}

      <div hidden={view !== 'overview'} className="dsh-chef-overview-body">
        <ChefOverview key={sessionId ?? ''} active={view === 'overview'} sessionId={sessionId}
          scope={scope} otherRuns={scope === 'chat' && cwd ? visibleRuns(board, 'workspace', sessionId, workspace).filter(r => !runs.includes(r)).length : 0}
          onWorkspace={() => switchScope('workspace')}
          cwd={workspace.sessionId === sessionId ? workspace.cwd : null}
          stale={stale && (board !== null || error !== null)} run={run} runs={runs} tasks={board?.tasks ?? []}
          activity={board?.accounting?.find(a=>a.runId===run?.id)?.counts}
          notification={run && <NoticeStatus run={run} sessionId={sessionId} cwd={cwd} send={runAction} blocked={busy || stale} />}
          selectedTask={selectedTask} onSelect={selectFromOverview} onView={setView} timeAgo={timeAgo} />
        {view === 'overview' && taskDrawer}
      </div>
      {view === 'overview' ? null : view === 'roster' ? (
        <>
          {cwdUnresolvable && sessionId !== undefined && (
            <p className="dsh-chef-dim" style={{ padding: '8px 16px 0' }}>
              {t('roster.unresolvable')}
            </p>
          )}
          <DutyTableEditor board={board} onSaved={() => {}} />
          <RuntimeSettings board={board} />
        </>
      ) : scope === 'workspace' && workspaceLoading ? (
        <div className="dsh-chef-placeholder"><p>{t('scope.resolving')}</p></div>
      ) : view === 'flow' ? (
        // The canvas sits in the same two-column body the board uses, so the task
        // drawer has a real column: the canvas shrinks/scrolls inside <main> instead of
        // being clipped by it. Same selection state as the board cards.
        <div className="dsh-chef-body dsh-chef-flow-body">
          <main className="dsh-chef-main dsh-chef-flow-main">
            {run === null ? (
              <div className="dsh-chef-placeholder"><p>{t('flow.noRun')}</p></div>
            ) : tasks.length === 0 ? (
              // An empty flow rendered as a legend with no nodes — indistinguishable from
              // a broken canvas. Say so, the way the Board already does for an empty run.
              <div className="dsh-chef-placeholder"><p>{t('flow.noTasks')}</p></div>
            ) : (
              <FlowChart
                run={run}
                tasks={tasks}
                selectedTaskId={selectedTask?.id ?? null}
                onSelectTask={(task) => { setSelectedTaskKey((current) => toggleTask(current, task)) }}
              />
            )}
          </main>
          {taskDrawer}
        </div>
      ) : board === null && error === null ? (
        <div className="dsh-chef-placeholder"><p>{t('board.connecting')}</p></div>
      ) : board === null ? (
        <div className="dsh-chef-placeholder"><p>{t('board.unavailable')}</p></div>
      ) : runs.length === 0 && !board?.removedRuns?.length ? (
        <div className="dsh-chef-placeholder">
          <p>{t('board.emptyTitle')}</p>
          <p className="dsh-chef-dim">{t('board.emptyHint')}</p>
        </div>
      ) : (
        <div className="dsh-chef-body">
          <aside className="dsh-chef-runs">
            {hostStale && (
              <p className="dsh-chef-run-notice" title={hostStaleTitle}>
                {Array.isArray(board?.capabilities) ? hostStaleTitle : t('run.hostStaleNotice', { version: hostVersion })}
              </p>
            )}
            {(board?.removedRuns?.length ?? 0) > 0 && (
              <div className="dsh-chef-removed-head">
                <button className="dsh-chef-removed-toggle" onClick={() => { setShowRemoved(!showRemoved) }}>
                  {t('run.removedCount', { count: board?.removedRuns?.length ?? 0 })}
                </button>
              </div>
            )}
            {showRemoved && (board?.removedRuns ?? []).map((r) => (
              <div key={r.id} className="dsh-chef-run removed">
                <span className="dsh-chef-run-dot" style={{ background: statusColor(r.status) }} />
                <span className="dsh-chef-run-title">{r.title}</span>
                <span className="dsh-chef-run-meta">{statusT(r.status)} · {timeAgo(r.createdAt, t)}</span>
                <span className="dsh-chef-run-removed-actions">
                  <button className="dsh-chef-btn ghost dsh-chef-run-restore" disabled={hostStale} title={hostStale ? hostStaleTitle : undefined} onClick={() => { setBoardState(r.id, 'visible') }}>
                    {t('run.restore')}
                  </button>
                  <button
                    className={confirmPurgeId === r.id ? 'dsh-chef-btn ghost dsh-chef-run-purge confirm' : 'dsh-chef-btn ghost dsh-chef-run-purge'}
                    disabled={hostStale || stale || !['completed','failed','aborted'].includes(r.status)}
                    title={hostStale ? hostStaleTitle : t('run.purgeHint')}
                    onClick={() => {
                      // Same two-step as the menu, and the same stronger wording:
                      // permanent is never one stray click from a recoverable list.
                      if (confirmPurgeId !== r.id) { setConfirmPurgeId(r.id); return }
                      setBoardState(r.id, 'purged')
                    }}
                  >{confirmPurgeId === r.id ? t('run.confirmPurge') : t('run.purge')}</button>
                </span>
              </div>
            ))}
            {runs.map((r) => {
              const selected = run !== null && r.id === run.id
              const open = menuRunId === r.id
              return (
                <div
                  key={r.id}
                  role="button"
                  tabIndex={0}
                  className={selected ? 'dsh-chef-run active' : 'dsh-chef-run'}
                  onClick={() => { resetActions(); setSelectedRunId(r.id); setSelectedTaskKey(null) }}
                  onKeyDown={(event) => {
                    // Only the row itself: keys typed in the ⋯ button or the rename
                    // input must not also select the run through bubbling.
                    if (event.target !== event.currentTarget) return
                    if (event.key !== 'Enter' && event.key !== ' ') return
                    event.preventDefault()
                    resetActions()
                    setSelectedRunId(r.id)
                    setSelectedTaskKey(null)
                  }}
                  onContextMenu={(event) => {
                    event.preventDefault()
                    // A stale host cannot serve the menu's actions, so do not offer it.
                    if (hostStale) return
                    setMenuRunId(r.id)
                    setConfirmRemoveId(null)
                    setConfirmPurgeId(null)
                  }}
                >
                  <span className="dsh-chef-run-dot" style={{ background: statusColor(r.status) }} />
                  {renamingRunId === r.id ? (
                    <input
                      className="dsh-chef-run-rename"
                      value={renameValue}
                      autoFocus
                      placeholder={t('run.renamePlaceholder')}
                      onClick={(event) => { event.stopPropagation() }}
                      onChange={(event) => { setRenameValue(event.target.value) }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') { event.preventDefault(); commitRename() } else if (event.key === 'Escape') { event.preventDefault(); setRenamingRunId(null) }
                      }}
                      onBlur={() => { setRenamingRunId(null) }}
                    />
                  ) : (
                    <span className="dsh-chef-run-title">{r.title}</span>
                  )}
                  <span className="dsh-chef-run-meta">{runLabel(r,board?.tasks??[],t)} · {timeAgo(r.createdAt, t)}</span>
                  {renamingRunId !== r.id && (
                    <button
                      className="dsh-chef-run-menu-btn"
                      disabled={hostStale}
                      title={hostStale ? hostStaleTitle : t('run.menu')}
                      aria-label={t('run.menu')}
                      onClick={(event) => {
                        event.stopPropagation()
                        setMenuRunId(open ? null : r.id)
                        setConfirmRemoveId(null)
                        setConfirmPurgeId(null)
                      }}
                    >⋯</button>
                  )}
                  {open && (
                    <div className="dsh-chef-run-menu" onClick={(event) => { event.stopPropagation() }}>
                      <button className="dsh-chef-run-menu-item" onClick={() => { startRename(r) }}>{t('run.rename')}</button>
                      <button
                        className="dsh-chef-run-menu-item danger"
                        title={t('run.removeHint')}
                        onClick={() => {
                          // Two-step confirm inside the menu: one stray click must
                          // not clear a run off the board. Arming this must never
                          // arm the permanent action below.
                          if (confirmRemoveId !== r.id) { setConfirmRemoveId(r.id); setConfirmPurgeId(null); return }
                          setBoardState(r.id, 'removed')
                        }}
                      >{confirmRemoveId === r.id ? t('run.confirmRemove') : t('run.remove')}</button>
                      <button
                        disabled={stale || !['completed','failed','aborted'].includes(r.status)}
                        className={confirmPurgeId === r.id ? 'dsh-chef-run-menu-item danger strong confirm' : 'dsh-chef-run-menu-item danger strong'}
                        onClick={() => {
                          // A materially stronger confirm than Remove: its own state
                          // (never armed by Remove), and its second step spells out
                          // "permanent delete" in full.
                          if (confirmPurgeId !== r.id) { setConfirmPurgeId(r.id); setConfirmRemoveId(null); return }
                          setBoardState(r.id, 'purged')
                        }}
                      >{confirmPurgeId === r.id ? t('run.confirmPurge') : t('run.purge')}</button>
                      <p className="dsh-chef-run-menu-hint">{t('run.purgeHint')}</p>
                    </div>
                  )}
                </div>
              )
            })}
          </aside>

          {run !== null && (
            <main className="dsh-chef-main">
              <div className="dsh-chef-run-header">
                <div>
                  <h3>{run.title}</h3>
                  {run.spec && run.spec !== run.title && <p className="dsh-chef-dim">{run.spec.length > 220 ? run.spec.slice(0, 220) + '…' : run.spec}</p>}
                  <p className="dsh-chef-dim">{t('run.created', { time: timeAgo(run.createdAt, t) })}{run.completedAt !== undefined && run.createdAt !== undefined ? ` · ${t('run.finished', { time: timeAgo(run.completedAt, t) })}` : ` · ${t('run.elapsed', { time: timeAgo(run.createdAt, t) })}`}</p>
                  {(() => {
                    const cwd = run.dispatch?.cwd
                    if (cwd === undefined) return null
                    const norm = (p: string): string => p.replace(/[\\/]+$/, '').replace(/\\/g, '/').toLowerCase()
                    const siblings = (board?.runs ?? []).filter((r) =>
                      r.id !== run.id && (r.status === 'planning' || r.status === 'running' || r.status === 'paused')
                      && r.dispatch?.cwd !== undefined && norm(r.dispatch.cwd) === norm(cwd))
                    return siblings.length > 0
                      ? <p className="dsh-chef-run-banner">⚠ {t('run.others', { count: siblings.length, plural: siblings.length === 1 ? '' : 's', titles: siblings.map((s) => s.title).join(' · ') })}</p>
                      : null
                  })()}
                </div>
                <div className="dsh-chef-run-actions">
                  {(run.status === 'planning' || run.status === 'awaiting-endorsement') && (
                    <button className="dsh-chef-btn primary" disabled={busy || stale} onClick={() => { void runAction({ action: 'endorse', runId: run.id }) }}>
                      {t('run.endorse')}
                    </button>
                  )}
                  {run.status === 'running' && (
                    <button className="dsh-chef-btn" disabled={busy || stale} onClick={() => { void runAction({ action: 'pause', runId: run.id }) }}>
                      {t('run.pause')}
                    </button>
                  )}
                  {(run.status === 'paused' || run.status === 'failed') && (
                    <button className="dsh-chef-btn primary" disabled={busy || stale} title={t('run.resumeTitle')} onClick={() => { void runAction({ action: 'resume', runId: run.id }) }}>
                      {t('run.resume')}
                    </button>
                  )}
                  {(run.status === 'running' || run.status === 'planning' || run.status === 'paused') && (
                    <button className="dsh-chef-btn danger" disabled={busy || stale} onClick={() => { void runAction({ action: 'abort', runId: run.id }) }}>
                      {t('run.abort')}
                    </button>
                  )}
                </div>
              </div>
              {run.status === 'paused' && run.pauseReason !== undefined && (
                <p className="dsh-chef-run-banner">⏸ {run.pauseReason}</p>
              )}
              {run.status === 'failed' && (
                <p className="dsh-chef-run-banner">{t('run.failedBanner')}</p>
              )}

              {run.report !== undefined && (
                <details className="dsh-chef-report" open>
                  <summary>
                    {t('run.report', {
                      count: run.report.taskCount,
                      seconds: Math.round(run.report.durationMs / 1000),
                      fallbacks: run.report.stats.fallbacks,
                      plural: run.report.stats.fallbacks === 1 ? '' : 's',
                      retries: run.report.stats.retries,
                      passed: run.report.stats.reviewsPassed,
                      total: run.report.stats.reviewsPassed + run.report.stats.reviewsRejected + (run.report.stats.reviewsUnavailable ?? 0),
                    })}
                    {(run.report.stats.reviewsUnavailable ?? 0) > 0 && <>{' '}{t('run.reviewsUnavailable', { count: run.report.stats.reviewsUnavailable ?? 0 })}</>}
                  </summary>
                  <ul>
                    {run.report.tasks.map((t) => (
                      <li key={t.id}>
                        <code>{t.id}</code> <kbd>{roleName(t.role)}</kbd>
                        {t.model !== undefined && <em> {t.model}</em>}
                        {t.reviewExhausted === true && <strong title={translate('run.reviewExhausted')}> ⚠</strong>}
                        {t.summary !== undefined && <span> — {t.summary.length > 200 ? t.summary.slice(0, 200) + '…' : t.summary}</span>}
                      </li>
                    ))}
                  </ul>
                </details>
              )}

              <div className="dsh-chef-columns">
                {STATUS_COLUMNS.map((column) => {
                  const columnTasks = tasks.filter((t) => column.statuses.includes(t.status))
                  return (
                    <section key={column.key} className="dsh-chef-column">
                      <h4>{t(column.labelKey)} <span className="dsh-chef-count">{columnTasks.length}</span></h4>
                      {columnTasks.map((task) => (
                        <button
                          key={task.id}
                          className="dsh-chef-task"
                          onClick={() => { setSelectedTaskKey((current) => toggleTask(current, task)) }}
                        >
                          <span className="dsh-chef-task-status" style={{ background: statusColor(task.status) }} />
                          <span className="dsh-chef-task-subject">{planText(task.subject)}
                            {task.chef && <SkillLine {...assigned(task)} />}
                          </span>
                          <span className="dsh-chef-task-meta">
                            <kbd>{roleName(task.role)}</kbd>
                            {task.agent?.model !== undefined && <code>{task.agent.provider ?? ''}/{task.agent.model}</code>}
                            {task.attempts > 1 && <em>×{task.attempts}</em>}
                            {reviewState(task) !== 'not-requested' && (
                              <em title={reviewLabel(task, t)} aria-label={reviewLabel(task, t)}>
                                {reviewState(task) === 'approved' ? '✓✓' : ['unavailable', 'exhausted', 'skipped', 'invalidated'].includes(reviewState(task)) ? '!' : reviewState(task) === 'human-pending' ? t('chef.human') : `↻${task.reviews ?? 0}`}
                              </em>
                            )}
                            {task.nudgedAt !== undefined && (
                              <em title={translate('task.noNoteTitle')} style={{ color: 'rgb(227, 148, 36)' }}>🔕</em>
                            )}
                          </span>
                          {task.lastNote !== undefined && (() => {
                            const stale = task.lastNoteAt !== undefined && (Date.now() - task.lastNoteAt) > 10 * 60 * 1000
                            return (
                              <span
                                className={stale ? 'dsh-chef-task-note stale' : 'dsh-chef-task-note'}
                                title={stale && task.lastNoteAt !== undefined ? translate('task.noteFrom', { time: timeAgo(task.lastNoteAt, translate) }) : undefined}
                              >
                                {task.lastNote.length > 90 ? task.lastNote.slice(0, 90) + '…' : task.lastNote}
                              </span>
                            )
                          })()}
                        </button>
                      ))}
                      {columnTasks.length === 0 && <p className="dsh-chef-empty">—</p>}
                    </section>
                  )
                })}
              </div>
            </main>
          )}

          {taskDrawer}
        </div>
      )}
    </div>
  )
}

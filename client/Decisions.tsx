import { planText } from './workflow-i18n'
import { proofFor } from './CheckResults'
import { useEffect, useState } from 'react'
import { boardStore } from './board-store'
import type { FileInspection } from '../src/domain/types'
import type { BoardActionBody, BoardRun, BoardTask } from './board-store'
import { useT } from './locale'
import { reviewState } from './review-state'

export function approvalQueue(runs: BoardRun[], tasks: BoardTask[]) {
  const visible = new Map(runs.map(r => [r.id, r]))
  const pending: Array<{ run: BoardRun; task?: BoardTask }> = []
  for (const task of tasks) {
    const run = visible.get(task.runId)
    if (run && ['running', 'paused'].includes(run.status) && reviewState(task) === 'human-pending') pending.push({run, task})
  }
  for (const run of runs) {
    if (run.status === 'planning' || run.status === 'awaiting-endorsement') pending.push({run})
  }
  return pending.sort((a,b) => (a.task ?? a.run).updatedAt - (b.task ?? b.run).updatedAt)
}

type Send = (body: BoardActionBody) => void
export function ApprovalBar({ pending, onOpen }: {
  pending: ReturnType<typeof approvalQueue>; onOpen: (run: BoardRun, task?: BoardTask) => void
}) {
  const t = useT()
  const [which, setWhich] = useState(0)
  if (!pending.length) return null
  const index = which % pending.length
  const {run, task} = pending[index]
  const number = task ? run.taskIds.indexOf(task.id) + 1 : 0
  return <section className="dsh-chef-approvals" aria-label={t('review.required')}>
    <div role="status" aria-atomic="true">
      <strong><span aria-hidden="true">●</span> {t('review.required')}</strong>
      <span title={run.title}>{task && <b>{number > 0 && String(number).padStart(2, '0') + ' · '}{planText(task.subject)}</b>}
        {task && ' — '}{run.title}</span>
    </div>
    {pending.length > 1 && <button className="dsh-chef-btn ghost" aria-label={t('review.next')} onClick={() => setWhich(index + 1)}>
      {index + 1} / {pending.length} ›
    </button>}
    <button className="dsh-chef-btn primary" onClick={() => onOpen(run, task)}>
      {t(task ? 'review.open' : 'review.launch')} →
    </button>
  </section>
}

export function canNotifyHere(run: BoardRun, sessionId?: string, cwd?: string | null) {
  return !!sessionId && !!cwd && !!run.noticeTargetState && run.noticeTargetState !== 'disabled' && cwd === run.dispatch?.cwd
}
export function NoticeStatus({ run, sessionId, cwd, send, blocked }: {
  run: BoardRun; sessionId?: string; cwd?: string | null; send: Send; blocked: boolean
}) {
  const t = useT()
  const dest = run.noticeSession ?? run.dispatch?.sessionId
  const receipt = run.resultNotices?.find(n=>n.sessionId===sessionId && n.outcome===run.status)
    ?? (run.notice?.outcome === run.status ? run.notice : undefined)
  const done = run.status === 'completed'
  const active = ['running', 'paused', 'planning', 'awaiting-endorsement'].includes(run.status)
  const here = (receipt?.sessionId ?? dest) === sessionId
  const current = here && receipt && ['delivered', 'queued'].includes(receipt.state)
  const available = canNotifyHere(run, sessionId, cwd)
  const state = receipt ? (receipt.state === 'delivered' && !here ? 'elsewhere' :
      receipt.state === 'unavailable' && run.noticeTargetState === 'archived' ? 'archived' : receipt.state)
    : run.noticeTargetState === 'available' ? (here ? 'following' : 'other') : run.noticeTargetState
  const action = available && (done ? !current && run.completedAt !== undefined : active && !here)
  if (!state || (!done && !active) || (!receipt && done && state === 'following' && !action)) return null
  return <div className="dsh-chef-notifications">
    <span role="status">{t('notify.' + (done && !receipt && state === 'following' ? 'unknown' : state))}</span>
    {action && <button className="dsh-chef-btn" disabled={blocked}
      onClick={() => send({action: done ? 'notify-result' : 'follow-run', runId: run.id,
        notifySessionId: sessionId, completedAt: done ? run.completedAt : undefined})}>
      {t(done ? 'notify.send' : 'notify.follow')}
    </button>}
    {action && <small>{t(done ? 'notify.cost' : 'notify.followCost')}</small>}
  </div>
}

export function ReviewDock({ task, tasks=[], run, sessionId, cwd, send, blocked }: {
  task: BoardTask; tasks?: BoardTask[]; run: BoardRun; sessionId?: string; cwd?: string | null; send: Send; blocked: boolean
}) {
  const t = useT()
  const [editing, setEditing] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [notify, setNotify] = useState(false)
  const repair = task.chef?.kind==='review' || !!task.chef && task.id === 'review' && task.blockedBy?.includes('build')
  const [unboundOk,setUnboundOk] = useState(false)
  const [waive,setWaive] = useState(false)
  const [reason,setReason] = useState('')
  const {open,unbound,build} = proofFor(task,tasks)
  const [inspection, setInspection] = useState<FileInspection | 'error'>()
  const [checked, setChecked] = useState(false)
  const [note, setNote] = useState('')
  const [revision, setRevision] = useState(0)
  const {runId, id: taskId, attemptId, reviewEpisode, artifactDigest} = task
  const correctionOnly = task.chef?.kind === 'review' && task.artifactState === 'invalid'
  const digest = !correctionOnly && task.chef?.kind === 'review' && build?.candidate?.digest
  useEffect(() => {
    if (!digest || !attemptId || !reviewEpisode || !artifactDigest) return
    const controller = new AbortController()
    boardStore().action({action:'inspect-review', runId, taskId,
      observed:{attemptId, reviewEpisode, artifactDigest}}, controller.signal).then(result => {
        if (controller.signal.aborted) return
        const value = result.inspection as FileInspection | undefined
        setInspection(value && value.buildDigest === digest ? value : 'error')
      }, () => { if (!controller.signal.aborted) setInspection('error') })
    return () => controller.abort()
  }, [digest, runId, taskId, attemptId, reviewEpisode, artifactDigest, revision])
  function recheck() {
    setChecked(false)
    setNote('')
    setInspection(undefined)
    setRevision(n => n + 1)
  }
  const scan = inspection !== 'error' ? inspection : undefined
  const changed = scan?.status === 'changed'
  const delta = (scan?.bytes ?? 0) - (build?.candidate?.bytes ?? 0)
  const change = changed && checked && note.trim() && scan.currentDigest
    ? {buildDigest: scan.buildDigest, currentDigest: scan.currentDigest, reason: note.trim()} : undefined
  const needsDecision = correctionOnly || unbound && !unboundOk || open>0 && (!waive || !reason.trim())
    || !!digest && (scan?.buildDigest !== digest || scan.status !== 'same' && !change)
  const missing = task.attemptRevoked ||
    ((task.acceptanceState !== undefined || task.artifactDigest !== undefined || !!task.chef) &&
      (!task.attemptId || !task.reviewEpisode || !task.artifactDigest))
  const offer = canNotifyHere(run, sessionId, cwd) && (run.noticeSession ?? run.dispatch?.sessionId) !== sessionId
  const disabled = blocked || missing || !['running', 'paused'].includes(run.status)
  function decide(verdict: 'approve' | 'reject') {
    if (disabled || (verdict === 'approve' && (editing || needsDecision)) || (verdict === 'reject' && repair && !feedback.trim())) return
    send({ action: 'review', runId: task.runId, taskId: task.id, verdict,
      feedback: verdict === 'reject' && repair ? feedback.trim() : undefined,
      notifySessionId: offer && notify ? sessionId : undefined,
      observed: task.artifactDigest === undefined ? undefined : {attemptId:task.attemptId, reviewEpisode:task.reviewEpisode, artifactDigest:task.artifactDigest,
        ...(verdict==='approve' && change ? {change}:{}),
        ...(verdict==='approve' && unbound && unboundOk ? {confirmUnbound:true}:{}),
        ...(verdict==='approve' && open>0 && waive ? {confirmChecks:true,checkNote:reason.trim()}:{}),
      } })
  }
  return <section className="dsh-chef-decision" aria-label={t('review.pending')}>
    <div className="dsh-chef-decision-row">
      <strong role="status">{t('review.required')}</strong>
      <div className="dsh-chef-buttons">
        {editing ? <>
          <button className="dsh-chef-btn ghost" onClick={() => {setFeedback('');setEditing(false)}}>{t('chef.cancel')}</button>
          <button className="dsh-chef-btn primary" onClick={() => decide('reject')} disabled={disabled || !feedback.trim()}>{t('review.submit')}</button>
        </> : <>
          <button className="dsh-chef-btn" onClick={() => repair ? setEditing(true) : decide('reject')} disabled={disabled}>{t('review.reject')}</button>
          <button className="dsh-chef-btn primary" onClick={() => decide('approve')} disabled={disabled || needsDecision}>{t(changed ? 'files.accept' : 'review.approve')}</button>
        </>}
      </div>
    </div>
    {!editing && digest && !missing && <div className="dsh-chef-files">
      <div aria-live="polite">
        <b>{t('files.' + (scan?.status ?? (inspection === 'error' ? 'error' : 'loading')))}</b>
        {inspection && <button className="dsh-chef-btn ghost" disabled={blocked} onClick={recheck}>{t('files.recheck')}</button>}
      </div>
      {scan?.currentDigest && scan.status !== 'same' && <>
        <p>{t('files.delta',{before:build!.candidate!.files, after:scan.files, bytes:delta > 0 ? '+' + delta : delta})}
          {' · '}<code title={scan.buildDigest + ' → ' + scan.currentDigest}>{scan.buildDigest.slice(0,12)} → {scan.currentDigest.slice(0,12)}</code></p>
        {!!scan.recent.length && <p>{t('files.recent')} <code>{scan.recent.join(' · ')}</code></p>}
      </>}
      {changed && <>
        <p>{t('files.warning')}</p>
        <label className="dsh-chef-notify-choice"><input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/>
          {t('files.checked')}</label>
        {checked && <input className="dsh-chef-waiver" type="text" placeholder={t('files.reason')} aria-label={t('files.reason')}
          maxLength={600} value={note} onChange={e=>setNote(e.target.value)}/>}
      </>}
    </div>}
    {!editing && correctionOnly && <p role="alert">{t('files.required')}</p>}
    {!editing && !correctionOnly && open>0 && <>
      <label className="dsh-chef-notify-choice"><input type="checkbox" checked={waive} onChange={e=>setWaive(e.target.checked)}/>
        {t('proof.waive',{count:open})}</label>
      {waive && <input className="dsh-chef-waiver" type="text" placeholder={t('proof.reason')} aria-label={t('proof.reason')}
        maxLength={600} value={reason} onChange={e=>setReason(e.target.value)}/>}
    </>}
    {!editing && !correctionOnly && unbound && <label className="dsh-chef-notify-choice"><input type="checkbox" checked={unboundOk} onChange={e=>setUnboundOk(e.target.checked)}/>
      {t('proof.unbound')}</label>}
    {editing && <label className="dsh-chef-correction">{t(task.chef?.kind==='review' ? 'proof.correct':'chef.correction')}
      <textarea autoFocus value={feedback} maxLength={2000} rows={2}
        onChange={e => setFeedback(e.target.value)} placeholder={t('review.feedback')} />
    </label>}
    <p>{t(missing ? 'chef.reviewChanged' : 'chef.reviewScope')}</p>
    {offer && <label className="dsh-chef-notify-choice">
      <input type="checkbox" checked={notify} onChange={e => setNotify(e.target.checked)} />
      <span>{(run.noticeTargetState === 'archived' || run.noticeTargetState === 'offline') && t('notify.' + run.noticeTargetState) + ' '}
      {t('notify.optIn')}</span>
    </label>}
  </section>
}

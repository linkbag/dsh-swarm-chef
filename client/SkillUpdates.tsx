import { message } from './messages'
import { language } from './locale'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { LocalStatus, UpdateItem, UpdateRequest, UpdateState } from '../src/updates/types'
import { swarmPath } from './board-store'
import { useT } from './locale'
import { useRequestOwner } from './use-request-owner'

const statuses: LocalStatus[] = ['update', 'changed', 'blocked', 'unknown', 'current', 'missing', 'reference']
type ItemAction = 'update' | 'install' | 'enable' | 'disable' | 'rollback'
type Operation = ItemAction | 'schedule' | 'check'
type Submit = (request: UpdateRequest, operation: Operation) => void
type Pending = { operation: ItemAction; request: UpdateRequest }

function stamp(at: number): string {
  return new Date(at).toLocaleString(language(), { dateStyle: 'medium', timeStyle: 'short' })
}

function sourceLink(url: string): string | undefined {
  try {
    const link = new URL(url)
    if (link.protocol === 'https:' && link.origin === 'https://github.com' && !link.username && !link.password) return link.href
  } catch { /* Missing or malformed sources should not block the remaining list. */ }
}

// Every confirmation binds the exact revision and commit seen during review.
// No URL, installation path or file list can be supplied by the browser.
export function itemOperations(item: UpdateItem, revision: number): Pending[] {
  const base = { id: item.id, revision }
  const actions: Pending[] = []
  const commit = item.commit
  if (item.canApply && commit && (item.status === 'missing' || item.status === 'update')) {
    actions.push({ operation: item.status === 'missing' ? 'install' : 'update', request: { ...base, action: 'apply', expected: item.status, commit } })
  }
  if (item.auto) actions.push({ operation: 'disable', request: { ...base, action: 'auto', enabled: false } })
  else if (item.canAuto && commit) actions.push({ operation: 'enable', request: { ...base, action: 'auto', enabled: true, commit } })
  if (item.canRollback) actions.push({ operation: 'rollback', request: { ...base, action: 'rollback' } })
  return actions
}

function SkillRow({ item, revision, disabled, submit }: {
  item: UpdateItem; revision: number; disabled: boolean; submit: Submit
}): JSX.Element {
  const t = useT()
  const [pending, setPending] = useState<(Pending & { item: UpdateItem })>()
  const actions = itemOperations(item, revision)
  const source = sourceLink(item.url)
  // A fresh snapshot invalidates any open confirmation, even if only the
  // locally installed files or an active draft changed between reads.
  const confirmation = pending?.item === item && pending.request.revision === revision ? pending : null

  return <details className="dsh-chef-skill-row" data-status={item.status}
    onToggle={event => { if (!event.currentTarget.open) setPending(undefined) }}>
    <summary>
      <span><strong>{item.id}</strong><small>{item.repo}</small></span>
      <span className="dsh-chef-update-tags">
        {item.auto && <small>{t('updates.auto')}</small>}
        <span>{t('updates.status.' + item.status)}</span>
      </span>
    </summary>
    <div className="dsh-chef-skill-info">
      <div className="dsh-chef-line">
        {source && <a href={source} target="_blank" rel="noopener noreferrer">
          {t('updates.source')}{item.commit && <code title={item.commit}> · {item.commit.slice(0, 9)}</code>} ↗
        </a>}
        {item.checkedAt !== undefined && <small>{t('updates.verified')} · {stamp(item.checkedAt)}</small>}
      </div>
      {item.message && <p>{message(item.message)}</p>}
      {item.status === 'changed' && <p>{t('updates.protected')}</p>}
      {item.status === 'unknown' && !item.message && <p>{t('updates.unknown')}</p>}
      {item.changed.length > 0 && <div className="dsh-chef-file-changes">
        <strong>{t('updates.changes', { n: item.changed.length })}</strong>
        <ul>
          {item.changed.map((change, index) => {
            const kind = change[0] === '+' ? 'add' : change[0] === '-' ? 'remove' : change[0] === '~' ? 'modify' : 'file'
            return <li key={index}><span data-kind={kind}>{t('updates.' + kind)}</span>
              <code>{kind === 'file' ? change : change.slice(1).trim()}</code></li>
          })}
        </ul>
      </div>}
      {confirmation ? <div className="dsh-chef-update-confirm" onKeyDown={event => {
        if (event.key === 'Escape') { event.stopPropagation(); setPending(undefined) }
      }}>
        <p>{t('updates.confirmText.' + confirmation.operation, { id: item.id })}</p>
        <code>{t('updates.home')} / skills/{item.id}</code>
        <div className="dsh-chef-buttons">
          <button type="button" autoFocus className="dsh-chef-btn" disabled={disabled} onClick={() => setPending(undefined)}>{t('chef.cancel')}</button>
          <button type="button" className="dsh-chef-btn primary" disabled={disabled} onClick={() => {
            setPending(undefined)
            submit(confirmation.request, confirmation.operation)
          }}>{t('updates.confirm.' + confirmation.operation)}</button>
        </div>
      </div> : actions.length > 0 && <div className="dsh-chef-buttons">
        {actions.map(action => <button type="button" className="dsh-chef-btn" key={action.operation} disabled={disabled}
          onClick={() => {
            if (action.operation === 'disable') submit(action.request, action.operation)
            else setPending({ ...action, item })
          }}>{t('updates.' + action.operation)}</button>)}
      </div>}
    </div>
  </details>
}

function scheduleMode(days: number): string { return days === 7 ? 'weekly' : days === 0 ? 'off' : 'custom' }

export function UpdatePanel({ state, submit, reload, busy, error, result }: {
  state: UpdateState; submit: Submit; reload: () => void; busy?: Operation | 'load'; error?: string; result?: string
}): JSX.Element {
  const t = useT()
  const [mode, setMode] = useState(() => scheduleMode(state.intervalDays))
  const [custom, setCustom] = useState(String(state.intervalDays || 7))
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const { intervalDays, revision, items } = state
  const days = mode === 'weekly' ? 7 : mode === 'off' ? 0 : Number(custom)
  const invalid = mode === 'custom' && (!Number.isInteger(days) || days < 1 || days > 30)
  const dirty = invalid || days !== intervalDays
  const checking = busy === 'check' || state.checking
  const disabled = !!busy || checking || !!error || !items.length
  const autoCount = items.filter(item => item.auto).length
  const count = (status: string) => status === 'all' ? items.length : status === 'auto' ? autoCount : items.filter(item => item.status === status).length
  const words = query.trim().toLowerCase().split(/\s+/)
  const visible = items.filter(item => (filter === 'all' || (filter === 'auto' ? item.auto : item.status === filter)) &&
    words.every(word => (item.id + ' ' + item.repo).toLowerCase().includes(word)))
    .sort((a, b) => statuses.indexOf(a.status) - statuses.indexOf(b.status) || a.id.localeCompare(b.id))

  return <section className="dsh-chef-updates" aria-label={t('updates.title')}>
    <div className="dsh-chef-update-head">
      <div className="dsh-chef-line">
        <div className="dsh-chef-update-times">
          <div><small>{t('updates.last')}</small><strong>{state.lastCheck ? stamp(state.lastCheck) : t('updates.never')}</strong></div>
          <div><small>{t('updates.next')}</small><strong>{intervalDays === 0 ? t('updates.off') : state.nextCheck ? stamp(state.nextCheck) : t('updates.due')}</strong></div>
        </div>
        <div className="dsh-chef-buttons">
          <button type="button" className="dsh-chef-btn ghost" disabled={!!busy} onClick={reload}>{t('updates.reload')}</button>
          <button type="button" className="dsh-chef-btn primary" disabled={disabled || dirty}
            onClick={() => submit({ action: 'check', revision }, 'check')}>{t(checking ? 'updates.checking' : 'updates.check')}</button>
        </div>
      </div>
      <div className="dsh-chef-schedule">
        <label>{t('updates.schedule')}
          <select value={mode} onChange={event => setMode(event.target.value)} disabled={disabled}>
            {['weekly','custom','off'].map(value => <option key={value} value={value}>{t('updates.' + value)}</option>)}
          </select>
        </label>
        {mode === 'custom' && <label>{t('updates.days')}
          <input type="number" min={1} max={30} step={1} value={custom} disabled={disabled} aria-invalid={invalid}
            onChange={event => setCustom(event.target.value)} />
        </label>}
        {dirty && <div className="dsh-chef-buttons">
          <button type="button" className="dsh-chef-btn" disabled={disabled || invalid}
            onClick={() => submit({ action: 'schedule', revision, intervalDays: days }, 'schedule')}>{t('updates.save')}</button>
          <button type="button" className="dsh-chef-btn ghost" disabled={!!busy}
            onClick={() => { setMode(scheduleMode(intervalDays)); setCustom(String(intervalDays || 7)) }}>{t('updates.reset')}</button>
        </div>}
      </div>
      <small>{t('updates.checksHint')} {autoCount ? t(state.nextCheck ? 'updates.enabledHint' : 'updates.manualOnly', { n: autoCount }) : t('updates.automaticHint')}</small>
    </div>
    <div role="status">
      {busy ? t(busy === 'check' ? 'updates.checking' : busy === 'load' ? 'updates.loading' : 'updates.saving')
        : state.checking ? t('updates.running') : result}
    </div>
    {error && <p role="alert" className="dsh-chef-notice">{message(error)} {t('updates.retry')}</p>}
    {state.notices.map((notice, index) => <p className="dsh-chef-notice" key={index}>{message(notice)}</p>)}
    <div className="dsh-chef-update-filter">
      <input type="search" value={query} placeholder={t('updates.search')} aria-label={t('updates.search')}
        maxLength={128} onChange={event => setQuery(event.target.value)} />
      <select value={filter} aria-label={t('updates.filter')} onChange={event => setFilter(event.target.value)}>
        {['all', ...statuses, 'auto'].map(status => <option key={status} value={status}>
          {t(status === 'all' ? 'updates.all' : status === 'auto' ? 'updates.autoFilter' : 'updates.status.' + status)} · {count(status)}
        </option>)}
      </select>
    </div>
    <div className="dsh-chef-update-list">
      {items.length > 0 && !visible.length && <p>{t('updates.empty')}</p>}
      {visible.map(item => <SkillRow key={item.id} item={item} revision={revision} disabled={disabled || dirty} submit={submit} />)}
    </div>
  </section>
}

// Open on demand. The DSH host owns the timer and the last result, so no
// schedule, polling loop or extra event stream lives in the browser.
export function SkillUpdates(): JSX.Element {
  const t = useT()
  const owner = useRequestOwner()
  const running = useRef(false)
  const container = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<UpdateState>()
  const [busy, setBusy] = useState<Operation | 'load' | undefined>('load')
  const [error, setError] = useState('')
  const [outcome, setOutcome] = useState<{operation:Operation; id:string; changed:boolean}>()
  const result = outcome ? t('updates.result.' + outcome.operation, { id: outcome.id }) + (outcome.changed ? ' ' + t('updates.afterChange') : '') : ''
  const request = useCallback(async (body?: UpdateRequest, operation?: Operation) => {
    if (running.current) return
    running.current = true
    const token = owner.begin()
    setBusy(operation ?? 'load')
    setError('')
    setOutcome(undefined)
    try {
      const response = await fetch(swarmPath('updates'), {
        signal: token.signal, cache: 'no-store',
        ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
      })
      const next = await response.json() as UpdateState & { error?: string }
      if (!token.owns()) return
      if (!response.ok) throw new Error(next?.error || `HTTP ${response.status}`)
      if (!Number.isSafeInteger(next?.revision) || !Number.isInteger(next.intervalDays) ||
        !Array.isArray(next.notices) || !next.notices.every(notice => typeof notice === 'string') ||
        !Array.isArray(next.items) || !next.items.every(item =>
          typeof item?.id === 'string' && typeof item.repo === 'string' && statuses.includes(item.status) &&
          Array.isArray(item.changed) && item.changed.every(path => typeof path === 'string'))) {
        throw new Error(t('updates.invalid'))
      }
      setState(next)
      if (operation) {
        const changed = ['update', 'install', 'rollback'].includes(operation)
        setOutcome({operation, id:body?.id ?? '', changed})
      }
    } catch (err) {
      if (token.owns()) setError(err instanceof Error ? err.message : String(err))
    } finally {
      if (token.owns()) {
        running.current = false
        setBusy(undefined)
      }
    }
  }, [owner, t])
  useEffect(() => {
    let mounted = true
    queueMicrotask(() => { if (mounted) void request() })
    return () => { mounted = false; running.current = false }
  }, [request])
  const ready = !!state
  useEffect(() => {
    if (ready && container.current) container.current.scrollIntoView({ block: 'nearest' })
  }, [ready])
  if (!state) return error ? <div role="alert" className="dsh-chef-notice">{message(error)}{' '}
    <button type="button" className="dsh-chef-btn" onClick={() => void request()}>{t('updates.reload')}</button>
  </div> : <p role="status">{t('updates.loading')}</p>
  return <div ref={container}>
    <UpdatePanel key={state.intervalDays} state={state} submit={request} reload={() => void request()} busy={busy} error={error} result={result} />
  </div>
}

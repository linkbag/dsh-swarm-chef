// B1: 🐝 button in every session header — a self-contained live popover
// (active runs + latest statuses from the board), so the swarm is visible
// and one glance away even on surfaces where chat tabs do not render.
import { useEffect, useState } from 'react'
import { boardStore, type BoardSyncState } from './board-store'
import { approvalQueue } from './Decisions'
import { statusT, useT } from './locale'

interface LiveBoard {
  runs: Array<{ id: string; title: string; status: string }>
}

function statusColor(status: string): string {
  if (status === 'completed') return 'rgb(46, 160, 67)'
  if (status === 'running' || status === 'dispatching' || status === 'reviewing') return 'rgb(56, 139, 253)'
  if (status === 'paused') return 'rgb(227, 148, 36)'
  if (status === 'failed' || status === 'blocked') return 'rgb(219, 88, 96)'
  return 'rgba(125, 125, 125, 0.6)'
}

export function SwarmHeaderButton(): JSX.Element {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [count, setCount] = useState(0)
  const [runs, setRuns] = useState<LiveBoard['runs']>([])
  const [error, setError] = useState<string | null>(null)
  const [sync, setSync] = useState<BoardSyncState>('connecting')

  useEffect(() => {
    // The live popover rides the shared board stream: this widget must not open
    // a connection of its own (see the connection budget in board-store.ts).
    const store = boardStore()
    const release = store.retain()
    const unsubscribe = store.subscribe((board, failure, freshness) => {
      if (board !== null) {
        setCount(approvalQueue(board.runs, board.tasks).length)
        setRuns(board.runs.slice(0, 6))
      }
      setError(failure)
      setSync(freshness)
    })
    return () => {
      unsubscribe()
      release()
    }
  }, [])

  return (
    <div className="dsh-chef-hbtn-wrap">
      <button
        className="dsh-chef-hbtn"
        title={count ? t('review.header') : 'Swarm Chef'} aria-label={count ? 'Swarm Chef · ' + t('review.count', { n: count }) : 'Swarm Chef'} aria-expanded={open}
        onClick={() => { setOpen(!open) }}
      > <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <path d="M3 17a9 9 0 0 1 18 0M2 20h20M12 8V5M10 5h4M9 13v1m6-1v1"/>
      </svg>{count > 0 && <span className="dsh-chef-dotcount">{count}</span>}</button>
      {open && (
        <div className="dsh-chef-hpop">
          <b>{t('header.title')}</b>
          {count > 0 && <strong>{t('review.header')}</strong>}
          <p role="status" className="dsh-chef-dim">{t(`sync.${sync}`)}</p>
          {error !== null && <p role="alert" className="dsh-chef-action-error">{t('board.refreshError', { error })}</p>}
          {runs.length === 0 && <p className="dsh-chef-dim">{t('header.empty')}</p>}
          {runs.map((r) => (
            <div key={r.id} className="dsh-chef-hpop-row">
              <span className="dsh-chef-tvc-dot" style={{ background: statusColor(r.status) }} title={statusT(r.status)} />
              <span>{r.title.length > 42 ? r.title.slice(0, 42) + '…' : r.title}</span>
              <span className="dsh-chef-dim">{statusT(r.status)}</span>
            </div>
          ))}
          <p className="dsh-chef-dim">{t('header.footer')}</p>
        </div>
      )}
    </div>
  )
}

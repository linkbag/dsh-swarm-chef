import { planText } from './workflow-i18n'
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { BoardTask } from './board-store'
import { useT } from './locale'

const storageKey = 'dsh-chef-report-width'
function preference(): number | null {
  try {
    const stored = Number(localStorage.getItem(storageKey))
    return Number.isFinite(stored) && stored >= 380 && stored <= 4096 ? stored : null
  } catch { return null }
}

export function panelSize(available: number, requested: number | null, board = false) {
  const max = Math.max(380, Math.min(4096, available - (board ? 500 : 370)))
  const automatic = Math.round(Math.min(800, Math.max(510, available * .46)))
  return { width: Math.min(max, Math.max(380, requested ?? automatic)), max }
}

export function ReportPanel({ task, close, board, controls, children }: {
  task: BoardTask; close: () => void; board: boolean; controls?: ReactNode; children: ReactNode
}) {
  const t = useT()
  const id = useId()
  const root = useRef<HTMLElement>(null)
  const [available, setAvailable] = useState(1280)
  const [preferred, setPreferred] = useState(preference)
  const [expanded, setExpanded] = useState(false)
  const drag = useRef<{pointer: number; x: number; width: number; initial: number | null} | null>(null)
  const { width, max } = panelSize(available, preferred, board)
  const save = (value: number | null) => {
    setPreferred(value)
    try {
      if (value === null) localStorage.removeItem(storageKey)
      else localStorage.setItem(storageKey, String(value))
    } catch { /* Keep in-memory preference when persistence is unavailable. */ }
  }
  useEffect(() => {
    const aside = root.current
    const frame = aside?.parentElement
    if (!aside || !frame) return
    const update = () => setAvailable(frame.clientWidth)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(frame)
    const trigger = document.activeElement
    aside.focus({ preventScroll: true })
    return () => {
      observer.disconnect()
      if (trigger instanceof HTMLElement && trigger.isConnected && document.activeElement === document.body) trigger.focus()
    }
  }, [])
  const resize = (value: number) => panelSize(available, Math.round(value), board).width
  const expand = t(expanded ? 'report.restore' : 'report.expand')
  return <aside className="dsh-chef-drawer" id={id} data-expanded={expanded} ref={root} tabIndex={-1}
    style={{ '--report-width': width + 'px' } as CSSProperties}
    aria-label={t('chef.details')} onKeyDown={e => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        if (expanded) setExpanded(false)
        else close()
      }
    }}>
    {!expanded && <div role="separator" aria-label={t('report.resize')} title={t('report.resizeHint')}
      aria-controls={id} aria-orientation="vertical" aria-valuenow={width} aria-valuemin={380} aria-valuemax={max}
      tabIndex={0} className="dsh-chef-splitter"
      onKeyDown={e => {
        const step = e.shiftKey ? 80 : 24
        const value = ({ArrowLeft: width + step, ArrowRight: width - step, Home: 380, End: max} as Record<string,number>)[e.key]
        if (e.key === 'Enter') save(null)
        else if (typeof value === 'number') save(resize(value))
        else return
        e.stopPropagation()
        e.preventDefault()
      }}
      onDoubleClick={() => save(null)}
      onPointerDown={e => {
        if (e.button !== 0 || !e.isPrimary) return
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = { pointer: e.pointerId, x: e.clientX, width, initial: preferred }
      }}
      onPointerMove={e => {
        const start = drag.current
        if (start?.pointer === e.pointerId) setPreferred(resize(start.width + start.x - e.clientX))
      }}
      onPointerUp={e => {
        const start = drag.current
        if (start?.pointer !== e.pointerId) return
        drag.current = null
        save(resize(start.width + start.x - e.clientX))
      }}
      onLostPointerCapture={e => {
        if (drag.current?.pointer === e.pointerId) {
          setPreferred(drag.current.initial)
          drag.current = null
        }
      }} />}
    <header>
      <h3 title={planText(task.subject)}>{planText(task.subject)}</h3>
      <button className="dsh-chef-btn ghost dsh-chef-zoom" onClick={() => setExpanded(v => !v)} title={expand} aria-label={expand}>
        <svg viewBox="0 0 20 20" height="17" width="17" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={expanded ? 'M2 7h5V2m11 11h-5v5M7 7 2 2m11 11 5 5' : 'M2 7V2h5m11 11v5h-5M2 2l6 6m10 10-6-6'} />
        </svg>
        {expand}
      </button>
      <button className="dsh-chef-btn ghost" aria-label={t('chef.close')} onClick={close}>✕</button>
    </header>
    {controls}
    <div key={task.runId + '/' + task.id + '/' + task.attemptId} className="dsh-chef-report-scroll" role="region" aria-label={t('report.contents')} tabIndex={0}>
      <div className="dsh-chef-report-inner">{children}</div>
    </div>
  </aside>
}

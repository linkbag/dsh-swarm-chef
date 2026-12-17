import { fieldText } from './messages'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { boardStore, swarmPath, type Board, type BoardRole } from './board-store'
import type { SkillChoice } from '../src/domain/role-attachment.js'
import { fetchModelCatalog, subscribeCatalogUpdates, type ModelCatalog } from './catalog'
import { language, useT, type Translate } from './locale'
import { useRequestOwner } from './use-request-owner'
import { readRoleAttachment, RoleAttachmentField, type FileError } from './RoleAttachmentField'
import { acceptSaved, configKey, createDraft, dutyDraft, editDraft, isDirty, keepDraft, receiveLive, reloadDraft } from './settings-draft'

const EFFORTS = ['', 'minimal', 'low', 'medium', 'high', 'max'] as const
const BUILTIN_ROLES = ['architect', 'builder', 'reviewer', 'integrator']

/** Shipped English labels; a role still carrying its original label follows the UI language. */
const SHIPPED_LABELS: Readonly<Record<string, string>> = {
  architect: 'Architect',
  builder: 'Builder',
  reviewer: 'Reviewer',
  integrator: 'Integrator',
}

type DraftRole = BoardRole

/**
 * Roster header name: built-in roles that still carry their shipped English label
 * are shown in the active language (architect → 架构设计); a customized label always
 * wins, and a custom role falls back to whatever its owner named it.
 */
export function roleDisplayLabel(role: DraftRole, t: Translate): string {
  const shipped = SHIPPED_LABELS[role.id]
  if (shipped === undefined || (role.label.length > 0 && role.label !== shipped)) return role.label
  return t(`roster.role.${role.id}`)
}

function providerLabel(catalog: ModelCatalog | null, provider: string): string {
  return catalog?.providers.find((p) => p.provider === provider)?.displayName ?? provider
}

function encodeModel(provider: string, model: string): string {
  return `${provider} ${model}`
}

/** One <select> over the whole live catalog; the value encodes provider + model. */
function ModelSelect({ catalog, modelsByProvider, value, onChange, allowInherit }: {
  catalog: ModelCatalog | null
  modelsByProvider: Map<string, Array<{ id: string; name: string }>>
  value: { provider: string; model: string }
  onChange: (next: { provider: string; model: string }) => void
  allowInherit: boolean
}): JSX.Element {
  const t = useT()
  const encoded = value.provider.length > 0 && value.model.length > 0 ? encodeModel(value.provider, value.model) : ''
  return (
    <select
      className="dsh-chef-input"
      value={encoded}
      onChange={(event) => {
        if (event.target.value === '') onChange({ provider: '', model: '' })
        else {
          const separator = event.target.value.indexOf(' ')
          onChange({ provider: event.target.value.slice(0, separator), model: event.target.value.slice(separator + 1) })
        }
      }}
    >
      {allowInherit && <option value="">{t('select.inherit')}</option>}
      {encoded !== '' && !(modelsByProvider.get(value.provider) ?? []).some((model) => model.id === value.model) && (
        <option value={encoded}>{t('select.unavailable', { model: `${value.provider}/${value.model}` })}</option>
      )}
      {[...modelsByProvider.keys()].sort().map((provider) => (
        <optgroup key={provider} label={providerLabel(catalog, provider)}>
          {(modelsByProvider.get(provider) ?? []).map((model) => (
            <option key={encodeModel(provider, model.id)} value={encodeModel(provider, model.id)}>
              {model.name} ({providerLabel(catalog, provider)})
            </option>
          ))}
        </optgroup>
      ))}
      {encoded === '' && !allowInherit && <option value="">{t('select.chooseModel')}</option>}
    </select>
  )
}

export function DutyTableEditor({ board, onSaved }: { board: Board | null; onSaved: () => void }): JSX.Element {
  const t = useT()
  const [state, setState] = useState(() => createDraft(dutyDraft(board)))
  const { roles: draft, locked, lockNote } = state.value
  const dirty = isDirty(state)
  const catalogOwner = useRequestOwner()
  const saveOwner = useRequestOwner()
  const fileOwner = useRequestOwner()
  const skillOwner = useRequestOwner()
  const supportsAttachments = board?.capabilities?.includes('role-attachment') === true
  const setDraft = useCallback((update: (roles: Record<string, DraftRole>) => Record<string, DraftRole>) => {
    setState((current) => editDraft(current, { ...current.value, roles: update(current.value.roles) }))
    setSavedAt(null)
  }, [])
  const [catalog, setCatalog] = useState<ModelCatalog | null>(null)
  const [catalogError, setCatalogError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [fileError, setFileError] = useState<{ id: string; error: FileError } | null>(null)
  const [skills, setSkills] = useState(new Map<string, SkillChoice[] | null>())
  const [saveError, setSaveError] = useState<string | null>(null)
  const [savedAt, setSavedAt] = useState<{ time: number; config: string } | null>(null)
  const [newRole, setNewRole] = useState('')

  useEffect(() => {
    if (board !== null) setState((current) => receiveLive(current, dutyDraft(board)))
  }, [board])

  const refreshCatalog = useCallback(() => {
    const request = catalogOwner.begin()
    setCatalogError(null)
    void fetchModelCatalog()
      .then((next) => { if (request.owns()) setCatalog(next) })
      .catch((err: unknown) => {
        if (request.owns()) setCatalogError(String(err instanceof Error ? err.message : err))
      })
  }, [catalogOwner])

  useEffect(() => { refreshCatalog() }, [refreshCatalog])

  // Share one request per distinct preset. A blank role uses the deployment
  // default for editing. Dispatch rechecks the actual inherited preset.
  const presetKey = JSON.stringify([...new Set(Object.values(draft).map(role => role.agentPreset ?? ''))].sort())
  const refreshSkills = useCallback(() => {
    if (!supportsAttachments) return
    const request = skillOwner.begin()
    for (const preset of JSON.parse(presetKey) as string[]) {
      const query = preset ? '?' + new URLSearchParams({ preset }) : ''
      const update = (choices: SkillChoice[] | null) => {
        if (request.owns()) setSkills(previous => new Map(previous).set(preset, choices))
      }
      void fetch(swarmPath('skills') + query, { signal: request.signal, cache: 'no-store' })
        .then(async response => {
          if (!response.ok) throw new Error('Skill catalog unavailable')
          const result = await response.json()
          update(Array.isArray(result.skills) ? result.skills : null)
        })
        .catch(() => update(null))
    }
  }, [supportsAttachments, skillOwner, presetKey])
  useEffect(() => {
    if (!supportsAttachments) return
    // The preset ID is a text field. Wait for typing to pause before querying it.
    setSkills(new Map())
    const timer = window.setTimeout(refreshSkills, 200)
    return () => { window.clearTimeout(timer); skillOwner.cancel() }
  }, [refreshSkills, skillOwner, supportsAttachments])

  // Auto-update: adding an API key happens in Settings — another surface — so the
  // catalog re-fetches on a short poll and whenever this tab or the window
  // regains focus. Newly configured providers then appear without any manual
  // refresh, and removed ones drop out.
  useEffect(() => {
    const poll = window.setInterval(refreshCatalog, 30_000)
    const onFocus = (): void => {
      if (document.visibilityState === 'visible') refreshCatalog()
    }
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onFocus)
    return () => {
      window.clearInterval(poll)
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onFocus)
    }
  }, [refreshCatalog])

  // Preferred: the Host pushes catalog invalidations as events (adapters
  // re-registered, settings rewritten, credentials changed) — refresh on each
  // instead of waiting for the poll. A no-$on host keeps the poll above.
  useEffect(() => subscribeCatalogUpdates(refreshCatalog), [refreshCatalog])

  const modelsByProvider = useMemo(() => {
    const map = new Map<string, Array<{ id: string; name: string }>>()
    for (const model of catalog?.models ?? []) {
      const list = map.get(model.provider) ?? []
      list.push({ id: model.id, name: model.name })
      map.set(model.provider, list)
    }
    return map
  }, [catalog])

  const updateRole = useCallback((id: string, patch: Partial<DraftRole>) => {
    setDraft((current) => {
      const role = current[id]
      if (role === undefined) return current
      return { ...current, [id]: { ...role, ...patch } }
    })
  }, [])

  const changeAttachment = async (id: string, file: File | undefined) => {
    setFileError(null)
    if (file === undefined) {
      updateRole(id, { attachment: undefined })
      return
    }
    // Keep Save and role removal disabled until the selected file is in the draft.
    const request = fileOwner.begin()
    setBusy(true)
    try {
      const result = await readRoleAttachment(file)
      if (!request.owns()) return
      if ('error' in result) setFileError({ id, error: result.error })
      else updateRole(id, { attachment: result.attachment })
    } finally {
      if (request.owns()) setBusy(false)
    }
  }

  const addFallback = useCallback((id: string, provider: string, model: string) => {
    setDraft((current) => {
      const role = current[id]
      if (role === undefined || provider.length === 0) return current
      if (role.fallbacks.some((f) => f.provider === provider && f.model === model)) return current
      return { ...current, [id]: { ...role, fallbacks: [...role.fallbacks, { provider, model }] } }
    })
  }, [])

  const moveFallback = useCallback((id: string, index: number, delta: number) => {
    setDraft((current) => {
      const role = current[id]
      if (role === undefined) return current
      const next = [...role.fallbacks]
      const target = index + delta
      if (target < 0 || target >= next.length) return current
      const swap = next[target]
      next[target] = next[index]
      next[index] = swap
      return { ...current, [id]: { ...role, fallbacks: next } }
    })
  }, [])

  const removeFallback = useCallback((id: string, index: number) => {
    setDraft((current) => {
      const role = current[id]
      if (role === undefined) return current
      return { ...current, [id]: { ...role, fallbacks: role.fallbacks.filter((_, i) => i !== index) } }
    })
  }, [])

  const save = useCallback(async () => {
    if (busy || state.conflict || board === null) return
    const request = saveOwner.begin()
    const revision = state.revision
    const submitted = state.value
    setBusy(true)
    setSaveError(null)
    setSavedAt(null)
    try {
      const result = await boardStore().action({
        action: 'set-duty-table',
        table: {
          version: 1,
          updatedAt: Date.now(),
          roles: draft,
          override: { enabled: locked, note: lockNote.length > 0 ? lockNote : undefined, setBy: 'dashboard', at: Date.now() },
        },
      }, request.signal)
      if (!request.owns()) return
      const saved = result.table as Pick<Board, 'roles' | 'override'> | undefined
      const accepted = saved?.roles !== undefined ? dutyDraft(saved) : submitted
      setState((current) => acceptSaved(current, revision, accepted, state.latest))
      setSavedAt({ time: Date.now(), config: configKey(accepted) })
      onSaved()
    } catch (err) {
      if (request.owns()) setSaveError(String(err instanceof Error ? err.message : err))
    } finally {
      if (request.owns()) setBusy(false)
    }
  }, [busy, state, board, saveOwner, draft, locked, lockNote, onSaved])

  const addRole = useCallback(() => {
    const id = newRole.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '')
    if (id.length === 0 || draft[id] !== undefined) return
    setDraft((current) => ({
      ...current,
      [id]: { id, label: id, description: '', fallbacks: [] },
    }))
    setNewRole('')
  }, [draft, newRole])

  const deleteRole = useCallback((id: string) => {
    setDraft((current) => {
      if (BUILTIN_ROLES.includes(id)) return current
      const next = { ...current }
      delete next[id]
      return next
    })
  }, [])

  return (
    <div className="dsh-chef-roster">
      <fieldset className="dsh-chef-edit-fields" disabled={busy || board === null}>
      <div className="dsh-chef-roster-bar">
        <div>
          {catalog !== null
            ? <span className={catalogError === null ? 'dsh-chef-pill' : 'dsh-chef-pill warn'}>{t(catalogError === null ? 'roster.catalogLive' : 'roster.catalogCached', { providers: catalog.providers.length, models: catalog.models.length })}</span>
            : <span className="dsh-chef-pill warn">{catalogError ?? t('roster.loadingCatalog')}</span>}
          {' '}<button className="dsh-chef-btn ghost" onClick={() => { refreshCatalog(); refreshSkills() }}>{t('roster.refreshCatalog')}</button>
        </div>
        <div className="dsh-chef-run-actions">
          <label className="dsh-chef-lock">
            <input type="checkbox" checked={locked} onChange={(event) => {
              const value = event.target.checked
              setState((current) => editDraft(current, { ...current.value, locked: value }))
              setSavedAt(null)
            }} />
            {t('roster.overrideLock')}
          </label>
          {locked && (
            <input
              className="dsh-chef-input"
              placeholder={t('roster.lockNotePh')}
              value={lockNote}
              onChange={(event) => {
                const value = event.target.value
                setState((current) => editDraft(current, { ...current.value, lockNote: value }))
                setSavedAt(null)
              }}
            />
          )}
          <button className="dsh-chef-btn primary" disabled={busy || state.conflict || board === null || !dirty} onClick={() => { void save() }}>
            {t('roster.save')}
          </button>
        </div>
      </div>
      <p className="dsh-chef-dim">{t('routing.rosterHint')}</p>
      {catalogError !== null && catalog !== null && <p role="alert" className="dsh-chef-action-error">{t('roster.catalogStale', { error: catalogError })}</p>}
      {board !== null && !supportsAttachments && <p className="dsh-chef-dim">{t('roster.attachment.unavailable')}</p>}
      {saveError !== null && <p role="alert" className="dsh-chef-action-error">{saveError}</p>}
      {state.conflict && <p role="alert" className="dsh-chef-action-error">{t('draft.conflict')}</p>}
      {state.conflict && <div className="dsh-chef-run-actions">
        <button className="dsh-chef-btn" onClick={() => { setState(reloadDraft); setSavedAt(null) }}>{t('draft.reload')}</button>
        <button className="dsh-chef-btn" onClick={() => { setState(keepDraft); setSavedAt(null) }}>{t('draft.keep')}</button>
      </div>}
      {dirty && !state.conflict && <p className="dsh-chef-dim">{t('draft.unsaved')}</p>}
      {savedAt !== null && savedAt.config === configKey(state.value) && !dirty && !state.conflict && saveError === null && <p role="status" className="dsh-chef-dim">{t('roster.savedAt', { time: new Date(savedAt.time).toLocaleTimeString(language()) })}</p>}

      <div className="dsh-chef-role-grid">
        {Object.values(draft).map((role) => (
          <section key={role.id} className="dsh-chef-role-card">
            <header>
              <h4><kbd>{role.id}</kbd> {roleDisplayLabel(role, t)}</h4>
              {!BUILTIN_ROLES.includes(role.id) && (
                <button className="dsh-chef-btn ghost" onClick={() => { deleteRole(role.id) }}>{t('roster.remove')}</button>
              )}
            </header>
            <div className="dsh-chef-field">
              <span>{t('roster.field.model')}</span>
              <ModelSelect
                catalog={catalog} modelsByProvider={modelsByProvider} allowInherit
                value={{ provider: role.provider ?? '', model: role.model ?? '' }}
                onChange={(next) => { updateRole(role.id, { provider: next.provider.length > 0 ? next.provider : undefined, model: next.model.length > 0 ? next.model : undefined }) }}
              />
            </div>
            <div className="dsh-chef-field-row">
              <div className="dsh-chef-field">
                <span>{t('roster.field.effort')}</span>
                <select
                  className="dsh-chef-input"
                  value={role.reasoningEffort ?? ''}
                  onChange={(event) => { updateRole(role.id, { reasoningEffort: event.target.value === '' ? undefined : event.target.value }) }}
                >
                  {EFFORTS.map((effort) => (
                    <option key={effort} value={effort}>{effort === '' ? t('roster.effortInherit') : fieldText(effort)}</option>
                  ))}
                </select>
              </div>
              <div className="dsh-chef-field">
                <span>{t('roster.field.maxTokens')}</span>
                <input
                  className="dsh-chef-input" type="number" min={1024} step={1024}
                  value={role.maxTokens ?? ''}
                  placeholder={t('roster.ph.default')}
                  onChange={(event) => { updateRole(role.id, { maxTokens: event.target.value === '' ? undefined : Number(event.target.value) }) }}
                />
              </div>
            </div>
            <div className="dsh-chef-field">
              <span>{t('roster.field.fallbacks')}</span>
              {role.fallbacks.length === 0 && <p className="dsh-chef-dim">{t('roster.field.noFallbacks')}</p>}
              <ol className="dsh-chef-fallbacks">
                {role.fallbacks.map((fallback, index) => (
                  <li key={encodeModel(fallback.provider, fallback.model)}>
                    <code>{fallback.provider}/{fallback.model}</code>
                    <span className="dsh-chef-fallback-actions">
                      <button className="dsh-chef-btn ghost" disabled={index === 0} onClick={() => { moveFallback(role.id, index, -1) }}>{t('roster.up')}</button>
                      <button className="dsh-chef-btn ghost" disabled={index === role.fallbacks.length - 1} onClick={() => { moveFallback(role.id, index, 1) }}>{t('roster.down')}</button>
                      <button className="dsh-chef-btn ghost" onClick={() => { removeFallback(role.id, index) }}>{t('roster.fallbackRemove')}</button>
                    </span>
                  </li>
                ))}
              </ol>
              <ModelSelect
                catalog={catalog} modelsByProvider={modelsByProvider} allowInherit={false}
                value={{ provider: '', model: '' }}
                onChange={(next) => { addFallback(role.id, next.provider, next.model) }}
              />
            </div>
            <div className="dsh-chef-field-row">
              <div className="dsh-chef-field">
                <span>{t('roster.field.effortLadder')}</span>
                <input
                  className="dsh-chef-input" placeholder={t('roster.ph.effortLadder')}
                  value={(role.effortFallbacks ?? []).join(', ')}
                  onChange={(event) => {
                    const chain = event.target.value.split(',').map((s) => s.trim()).filter((s) => s.length > 0)
                    updateRole(role.id, { effortFallbacks: chain.length > 0 ? chain : undefined })
                  }}
                />
              </div>
              <div className="dsh-chef-field">
                <span>{t('roster.field.cap')}</span>
                <input
                  className="dsh-chef-input" type="number" min={1} step={1}
                  value={role.maxConcurrent ?? ''}
                  placeholder={t('roster.ph.globalDefault')}
                  onChange={(event) => { updateRole(role.id, { maxConcurrent: event.target.value === '' ? undefined : Number(event.target.value) }) }}
                />
              </div>
            </div>
            <div className="dsh-chef-field">
              <span>{t('roster.field.spawnTimeout')}</span>
              <input
                className="dsh-chef-input" type="number" min={0} step={300}
                value={role.spawnTimeoutSeconds ?? ''}
                placeholder={board?.runtime?.spawnTimeoutSeconds !== undefined ? String(board.runtime.spawnTimeoutSeconds) : t('roster.ph.spawnTimeout')}
                title={t('roster.spawnTimeoutHint')}
                onChange={(event) => { updateRole(role.id, { spawnTimeoutSeconds: event.target.value === '' ? undefined : Number(event.target.value) }) }}
              />
            </div>
            <div className="dsh-chef-field">
              <span>{t('roster.field.toolFilter')}</span>
              <input
                className="dsh-chef-input" placeholder={t('roster.ph.toolFilter')}
                value={(role.toolFilter?.deny ?? []).join(', ')}
                onChange={(event) => {
                  const deny = event.target.value.split(',').map((s) => s.trim()).filter((s) => s.length > 0)
                  updateRole(role.id, { toolFilter: { ...role.toolFilter, deny: deny.length > 0 ? deny : undefined } })
                }}
              />
            </div>
            <label className="dsh-chef-field">
              <span>{t('roster.field.agentPreset')}</span>
              <input className="dsh-chef-input" maxLength={128} value={role.agentPreset ?? ''}
                onChange={event => { updateRole(role.id, { agentPreset: event.target.value || undefined }) }} />
            </label>
            {supportsAttachments && (
              <RoleAttachmentField role={role} skills={skills.get(role.agentPreset ?? '')} onSkillChange={skill => updateRole(role.id, { skill })}
                error={fileError?.id === role.id ? fileError.error : undefined}
                onChange={file => { void changeAttachment(role.id, file) }} />
            )}
            <details className="dsh-chef-persona">
              <summary>{t('roster.field.persona')}</summary>
              <input
                className="dsh-chef-input" placeholder={t('roster.ph.label')}
                value={role.label}
                onChange={(event) => { updateRole(role.id, { label: event.target.value }) }}
              />
              <input
                className="dsh-chef-input" placeholder={t('roster.ph.description')}
                value={role.description}
                onChange={(event) => { updateRole(role.id, { description: event.target.value }) }}
              />
              <textarea
                className="dsh-chef-input" rows={4} placeholder={t('roster.ph.personaText')}
                value={role.persona ?? ''}
                onChange={(event) => { updateRole(role.id, { persona: event.target.value === '' ? undefined : event.target.value }) }}
              />
            </details>
          </section>
        ))}
      </div>

      <div className="dsh-chef-add-role">
        <input
          className="dsh-chef-input" placeholder={t('roster.ph.newRole')}
          value={newRole}
          onChange={(event) => { setNewRole(event.target.value) }}
        />
        <button className="dsh-chef-btn" disabled={newRole.trim().length === 0} onClick={addRole}>{t('roster.addRole')}</button>
      </div>
      </fieldset>
    </div>
  )
}

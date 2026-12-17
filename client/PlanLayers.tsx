import { planText, proposalText } from './workflow-i18n'
import type { ChefPlan, ChefRequest, ChefStep, Field, Layers, Workflow } from '../src/chef/types'
import { defaultGraph } from '../src/chef/graph'
import { useT } from './locale'

export const bareLayers: Layers = { grill: false, verify: false, visual: false }
export const stepFields: Field[] = ['role', 'skill', 'helper1', 'helper2', 'model', 'effort']
const controls = ['grill', 'verify', 'visual'] as const
export type LayerEdit = Pick<ChefRequest, 'layers' | 'answer' | 'resetGraph' | 'autoLayers' | 'control' | 'decision'>

// Warn before the host would reject a removed branch with a user override.
// The planner remains authoritative, including for custom branch identifiers.
export function protectedChecks(plan: ChefPlan, target: Layers, reset = false): ChefStep[] {
  const kept = reset ? defaultGraph(plan.workflow.value as Workflow, target) : undefined
  return plan.steps.filter(step => {
    const kind = step.kind ?? step.id
    const removed = kept ? !kept.some(node => node.id === step.id && node.kind === kind) : (kind === 'visual' && !target.visual) || (kind === 'verify' && !target.verify)
      || (kind === 'investigate' && !plan.custom && plan.workflow.value !== 'investigate' && !target.verify)
    return removed && stepFields.some(field => step[field].mode !== 'auto')
  })
}

export function LayerPresets({ recommended, bare, onSelect, bareBlocked, recommendedBlocked }: {
  recommended: boolean; bare: boolean; onSelect: (bare: boolean) => void; bareBlocked?: boolean; recommendedBlocked?: boolean
}): JSX.Element {
  const t = useT()
  return <div className="dsh-chef-presets" role="group" aria-label={t('adaptive.presets')}>
    <button type="button" aria-pressed={recommended} disabled={recommendedBlocked}
      onClick={() => { if (!recommended) onSelect(false) }}>{t('adaptive.recommended')}</button>
    <button type="button" aria-pressed={bare} disabled={bareBlocked}
      onClick={() => { if (!bare) onSelect(true) }}>{t('adaptive.bare')}</button>
  </div>
}

interface LayerProps {
  plan: ChefPlan
  change: (update: LayerEdit) => void
  answer: string
  editAnswer: (value?: string) => void
  dirty: boolean
}

export function PlanLayers({ plan, change, answer, editAnswer, dirty }: LayerProps): JSX.Element | null {
  const t = useT()
  const { layers, recommendedLayers: recommended, question } = plan
  if (!layers) return null
  const frozen = !!plan.runId
  const locked = plan.workflow.mode === 'locked'
  const protectedSteps = protectedChecks(plan, bareLayers, true)
  const recommendedBlocked = !recommended || !!protectedChecks(plan, recommended).length ||
    (locked && (layers.verify !== recommended.verify || layers.visual !== recommended.visual))
  const bare = !plan.custom && !controls.some(key => layers[key])
  const defaults = !!recommended && !plan.layersManual && controls.every(key => recommended[key] === layers[key])
  return <section className="dsh-chef-layers" aria-label={t('adaptive.layers')}>
    <fieldset disabled={dirty}>
      <div className="dsh-chef-line">
        <span className="dsh-chef-eyebrow">{t('adaptive.layers')}</span>
        {!frozen && <LayerPresets recommended={defaults} bare={bare} bareBlocked={locked || !!protectedSteps.length}
          recommendedBlocked={recommendedBlocked}
          onSelect={strip => change(strip ? { layers: bareLayers, resetGraph: true } : { layers: recommended, autoLayers: true })} />}
      </div>
      <div className="dsh-chef-layer-options">
        {controls.map(key => {
          const next = { ...layers, [key]: !layers[key] }
          const protectedChoice = !!protectedChecks(plan, next).length
          return <button type="button" key={key} role="switch" aria-checked={layers[key]}
            aria-label={t('adaptive.' + key)} disabled={frozen || protectedChoice || (locked && key !== 'grill')} onClick={() => change({ layers: next })}>
            <span aria-hidden="true" />
            <strong>{t('adaptive.' + key)}</strong>
            <small>{t('adaptive.' + key + 'Hint')}</small>
          </button>
        })}
      </div>
      {!frozen && locked && <small className="dsh-chef-layer-warning">{t('adaptive.unlock')}</small>}
      {!frozen && protectedSteps.length > 0 && <small className="dsh-chef-layer-warning">
        {t('adaptive.protected', { names: protectedSteps.map(step => planText(step.title)).join(' · ') })}
      </small>}
      {!frozen && plan.custom && <small className="dsh-chef-layer-warning">{t('adaptive.replace')}</small>}
      {!frozen && bare && <small>{t('adaptive.bareHint')}</small>}
    </fieldset>
    {layers.grill && !plan.interview && question && <div className="dsh-chef-question">
      <strong>{proposalText(question)}</strong>
      {frozen ? <p>{plan.answer && (plan.answerManual?plan.answer:proposalText(plan.answer))}</p> : <>
        <textarea aria-label={t('adaptive.answer')} maxLength={600} rows={2} value={dirty || plan.answerManual ? answer : proposalText(answer)}
          onChange={event => editAnswer(event.target.value.replace(/[\x00-\x1f\x7f]+/g, ' '))} />
        <div className="dsh-chef-line">
          <small>{dirty ? t('adaptive.unsaved') : t(plan.answerManual ? 'adaptive.yours' : 'adaptive.suggested')}</small>
          {dirty ? <div className="dsh-chef-buttons">
            <button className="dsh-chef-btn ghost" type="button" onClick={() => editAnswer(undefined)}>{t('chef.cancel')}</button>
            <button className="dsh-chef-btn" type="button" disabled={!answer.trim()}
              onClick={() => change({ layers, answer: answer.trim() })}>{t('adaptive.save')}</button>
          </div> : plan.answerManual && <button className="dsh-chef-btn ghost" type="button"
            onClick={() => change({ layers, answer: '' })}>{t('adaptive.defaultAnswer')}</button>}
        </div>
      </>}
    </div>}
  </section>
}

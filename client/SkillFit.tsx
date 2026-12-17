import { catalogForRole } from '../src/chef/methods'
import { planText } from './workflow-i18n'
import type { ChefPlan, ChefStep, Options } from '../src/chef/types'
import { methodFit, recommendMethods, slots, type Fit, type MethodContext, type Slot } from './skill-choices'
import { useT } from './locale'

export function skillContext(plan: ChefPlan, step: ChefStep, context?: readonly string[]): MethodContext {
  return { goal: plan.goal, workflow: plan.workflow.value, role: step.role.value, context }
}

export function FitLabel({ fit, label }: { fit: Fit; label?: string }): JSX.Element {
  const t = useT()
  return <span className="dsh-chef-fit" data-fit={fit.level}>{label && label + ' · '}{t('adaptive.fit.' + fit.level)}</span>
}

export function SkillAdvice({ step, plan, options, slot, pick }: {
  step: ChefStep; plan: ChefPlan; options: Options; slot: Slot; pick: (id: string) => void
}): JSX.Element | null {
  const t = useT()
  const ctx = skillContext(plan, step, options.context)
  const kind = step.kind ?? step.id
  const choice = step[slot]
  const fit = choice.value ? methodFit(choice.value, kind, slot, ctx) : undefined
  const suggestions = choice.mode === 'locked' || plan.runId ? [] : recommendMethods(kind, catalogForRole(options, step.role.value), {
    ...ctx, slot, exclude: slots.map(key => step[key].value),
  })
  return <div className="dsh-chef-advice">
    {choice.why && choice.why !== fit?.reason && <small>{planText(choice.why)}</small>}
    {fit && <small><FitLabel fit={fit} /> {planText(fit.reason)}</small>}
    {suggestions.length > 0 && <div className="dsh-chef-recommendations">
      <small>{t('adaptive.alternatives')}</small>
      {suggestions.map(suggestion =>
        <button key={suggestion.id} type="button" title={planText(suggestion.reason)}
          aria-label={t('adaptive.pick', { id: suggestion.id, slot: t('chef.' + slot) })}
          onClick={() => pick(suggestion.id)}>{suggestion.id}</button>)}
    </div>}
  </div>
}

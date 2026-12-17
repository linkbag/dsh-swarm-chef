import type { ChefPlan, ChefStep, Options } from '../src/chef/types'
import { routeSource, rosterModel, rosterEffort } from '../src/chef/routing'
import { useT } from './locale'
import { fieldText } from './messages'
import type { BoardTask } from './board-store'

/** Show the exact route before launch, including when step details are closed. */
export function StepModel({step}:{step:ChefStep}) {
  const t=useT()
  const modelSource=routeSource(step.model)
  const effortSource=routeSource(step.effort)
  return <small className="dsh-chef-step-model">
    <span>{step.model.value || t('routing.missing')}</span>
    <span>{t('routing.'+modelSource)}</span>
    <span>{t('chef.effort')} · {fieldText(step.effort.value) || t('chef.modelDefault')}
      {effortSource!==modelSource && step.effort.value && ' · '+t('routing.'+effortSource)}</span>
  </small>
}

export function ModelSummary({plan,options}:{plan:ChefPlan;options:Options}){
  const t=useT()
  const models=new Map<string,number>()
  const exceptions:string[]=[]
  plan.steps.forEach((step,i)=>{
    const model=step.model.value
    models.set(model,(models.get(model)??0)+1)
    // Approved snapshots have their own historical source. Do not compare
    // them with a potentially newer roster and suggest a false discrepancy.
    if(plan.runId)return
    const role=options.roles[step.role.value]
    const pin=rosterModel(role), effort=rosterEffort(role,model)
    if((pin && pin!==model) || (effort && effort!==step.effort.value)) exceptions.push(String(i+1).padStart(2,'0'))
  })
  return <aside className="dsh-chef-model-summary" aria-label={t('routing.title')}>
    <strong>{t(plan.runId?'routing.frozen':'routing.title')}</strong>
    {Array.from(models,([model,n])=><span key={model}>
      <bdi>{model || t('routing.missing')}</bdi><small>{t(n===1?'routing.one':'routing.many',{n})}</small>
    </span>)}
    {!plan.runId && <small>{t('routing.hint')}</small>}
    {exceptions.length>0 && <strong className="dsh-chef-model-override" role="status">
      {t('routing.different',{steps:exceptions.join(', ')})}
    </strong>}
  </aside>
}

export function WorkerModel({agent}:{agent:BoardTask['agent']}){
  const t=useT()
  if(!agent?.model)return null
  return <small className="dsh-chef-step-model">
    <span>{[agent.provider,agent.model].filter(Boolean).join('/')}</span>
    <span>{t('chef.effort')} · {agent.effort?fieldText(agent.effort):t('chef.modelDefault')}</span>
    {agent.requestedEffort && agent.requestedEffort!==agent.effort &&
      <span className="dsh-chef-model-override">{t('routing.requested',{effort:fieldText(agent.requestedEffort)})}</span>}
  </small>
}

import type { RoleConfig } from '../domain/types.js'
import type { ChefStep, Choice, Options } from './types.js'

type Role = Pick<RoleConfig,'provider'|'model'|'reasoningEffort'> | undefined
export function rosterModel(role:Role):string {
  return role?.provider?.trim() && role.model?.trim() ? role.provider+'/'+role.model : ''
}

// A role's effort belongs to its configured model. An owner who explicitly
// changes models may select a different effort, or let the new model decide.
export function rosterEffort(role:Role, model:string):string {
  const pin = rosterModel(role)
  return !pin || model===pin ? role?.reasoningEffort?.trim() || '' : ''
}

export const routeLabels = {
  roster:'Roster', parent:'Parent suggestion', chat:'Chat model', default:'Model default',
  manual:'Manual', locked:'Locked', approved:'Approved plan',
} as const
export function routeSource(choice:Choice):keyof typeof routeLabels {
  if (choice.mode!=='auto') return choice.mode
  if (choice.routeSource) return choice.routeSource
  // Pre-0.4.2 approvals predate the source field. Read their saved reasons,
  // never today's Roster, when explaining a historical selection.
  switch (choice.why) {
    case 'Model selected in Roster.':
    case 'Reasoning effort from Roster.': return 'roster'
    case 'Recommended by the parent agent.': return 'parent'
    case 'Use the current parent model.': return 'chat'
    case 'Use the selected model’s default effort.': return 'default'
    default: return 'approved'
  }
}

// Starting uses the reviewed snapshot, not a fresh recommendation. Check the
// same invariant there, including drafts saved by earlier versions of Chef.
export function routingIssues(steps:ChefStep[], options:Options):string[] {
  const result:string[]=[]
  for (const step of steps) {
    const id=step.role.value
    if (!Object.hasOwn(options.roles,id)) continue
    const role=options.roles[id]
    const model=rosterModel(role), effort=rosterEffort(role,step.model.value)
    if (step.model.mode==='auto' && model && model!==step.model.value)
      result.push(step.title+' — Auto model differs from Roster. Refresh Auto before starting.')
    if (step.effort.mode==='auto' && effort && effort!==step.effort.value)
      result.push(step.title+' — Auto effort differs from Roster. Refresh Auto before starting.')
  }
  return result
}

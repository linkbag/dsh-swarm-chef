import { sectionsZh, skillsZh } from './skill-i18n'
import { rules, methodFit, parentMethod, recommendMethods, type MethodContext } from '../src/chef/methods'
import type { ChefStep, Edit, Options } from '../src/chef/types'
import { library } from './skill-library'

export { methodFit, recommendMethods, type MethodContext, type Fit } from '../src/chef/methods'

type Entry = (typeof library)[number]
type Availability = 'ready' | 'reference' | 'parent' | 'duplicate'
export type Slot = 'skill' | 'helper1' | 'helper2'
export const slots: Slot[] = ['skill','helper1','helper2']
export function availability(id: string, options: Options['skills']): Availability {
  if (parentMethod(id)) return 'parent'
  const matches = options.filter(s => s.name === id)
  return matches.length > 1 ? 'duplicate' : matches.length === 1 ? 'ready' : 'reference'
}

// Without an explicit slot the guide should find both primary procedures and
// useful helpers. The primary and helper buttons still check their own slot.
const rank = { strong: 4, possible: 3, weak: 2, unknown: 1, incompatible: 0 }
function bestFit(id: string, step: string, ctx: MethodContext) {
  const primary = methodFit(id, step, ctx.slot, ctx)
  if (ctx.slot || primary.level === 'strong') return primary
  const helper = methodFit(id, step, 'helper1', ctx)
  return rank[helper.level] > rank[primary.level] ? helper : primary
}
export function fits(entry: Entry, step: string, ctx: MethodContext = {}): boolean {
  return rank[bestFit(entry.id, step, ctx).level] >= rank.possible
}

export function browseSkills(options: Options['skills'], step?: string, query = '', filter = 'all', section = '', ctx: MethodContext = {}) {
  const words = query.toLowerCase().trim().split(/\s+/)
  const best = step ? recommendMethods(step, options, ctx) : []
  const order = new Map(best.map(({id}, i) => [id, best.length - i]))
  return library.map(item => {
    const fit = bestFit(item.id, step ?? '', ctx)
    return { item, state: availability(item.id, options), fit, relevant: !!step && rank[fit.level] >= rank.possible }
  }).filter(({item, state, relevant}) => {
    if (section && item.section !== section) return false
    if (filter === 'step' ? !relevant : filter !== 'all' && filter !== state) return false
    const text = [item.id, item.section, item.author, item.summary, rules[item.id]?.reason, sectionsZh[item.section], ...(skillsZh[item.id]??[]), item.url.split('/').slice(3,5).join(' ')].join(' ').toLowerCase()
    return words.every(word => text.includes(word))
  }).sort((a,b) => Number(b.state === 'ready') - Number(a.state === 'ready')
    || (order.get(b.item.id) ?? 0) - (order.get(a.item.id) ?? 0)
    || (step ? rank[b.fit.level] - rank[a.fit.level] : 0))
}

export function assignment(step: ChefStep, options: Options['skills'], slot: Slot, value: string, rich = false): Edit | null {
  if (step[slot].mode === 'locked' || step[slot].value === value) return null
  if (value && (availability(value,options) !== 'ready' || slots.some(key => step[key].value === value))) return null
  if (rich && slot === 'skill' && methodFit(value, step.kind ?? step.id, slot).level === 'incompatible') return null
  return {step:step.id, field:slot, mode:'manual', value}
}

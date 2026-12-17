import { assertAllowedKeys, isPlainRecord } from '../domain/limits.js'
import type { Branch, Kind, Layers, Workflow, Recipe } from './types.js'

export const kinds: Kind[] = ['plan', 'investigate', 'build', 'verify', 'visual', 'review']
export const validId = (id: unknown): id is string => typeof id === 'string' &&
  /^[a-z][a-z0-9_-]{0,39}$/.test(id) && !['prototype','constructor'].includes(id)

export function inspectOnly(goal: string) {
  // Scope qualifiers ("without changing the UI") do not forbid the whole edit.
  return /(?:^|[.!?]\s*|\b(?:keep (?:it|this|the workspace)|remain) )read[- ]only(?:[.!:, ]*$| (?:investigation|analysis|review|audit|research)\b|[,:.])/i.test(goal) ||
    /\b(?:only (?:investigate|diagnose|audit|analy[sz]e|research|plan)|(?:investigation|investigate|diagnosis|research|analysis|audit|plan) only|no (?:code |file )?(?:writes?|edits?|changes?|implementation|fixes)|(?:do not|don't|don’t|never) (?:make (?:any )?changes|implement|fix))\b/i.test(goal) ||
    /\b(?:(?:do not|don't|don’t|never) (?:write|modify|edit|change|touch)|without (?:changing|editing|modifying|writing))(?:[.! ]*$| (?:the |any )?(?:files?|code|source(?: code)?|repo(?:sitory)?|project|workspace|anything)\b)/i.test(goal) ||
    /只(?:调查|分析|读|诊断|研究)|不要(?:修改文件|改动代码|编辑|实现)|不改代码/.test(goal)
}
export function recommended(goal: string, route: Workflow): Layers {
  return { grill:true, verify:true, visual: route !== 'small' && route !== 'investigate' &&
    /\b(?:ui|web|website|screen|game|3d|layout|animation|frontend|front-end|dashboard|button|page|canvas|visual|browser|interface design)\b|游戏|界面|网页|视觉|按钮/i.test(goal) }
}
export function validateLayers(input: unknown): asserts input is Layers {
  if (!isPlainRecord(input)) throw new Error('Select workflow layers.')
  const keys = ['grill','verify','visual']
  assertAllowedKeys(input, keys, 'Workflow layers')
  if (keys.some(k => typeof input[k] !== 'boolean')) throw new Error('Choose each layer explicitly.')
}
export const prompts: Record<Workflow, [string,string]> = {
  create: ['Which first user journey must work from a clean start?', 'Deliver the core journey through ordinary controls, including recovery from invalid input and a reload check for saved state.'],
  feature: ['What must change, and what should keep working?', 'Demonstrate the requested behavior alongside the closest existing workflow and check compatibility.'],
  bug: ['What observation would convince you the defect is fixed?', 'Reproduce the original failure, then repeat exactly that scenario after the fix and check nearby cases.'],
  optimize: ['Which workload and measurement decide whether this helps?', 'Use the same representative workload before and after, repeat the measurement and verify identical results.'],
  refactor: ['What public behavior must stay stable?', 'Preserve callers, user-visible behavior and saved data. Characterize those boundaries before editing.'],
  small: ['What should stay outside this edit?', 'Limit the change to the requested item and verify the resulting diff.'],
  investigate: ['What decision should this investigation inform?', 'Explain the most likely cause with supporting observations, remaining uncertainty and a next step. Leave files unchanged.'],
}
export const checks: Record<Workflow,string> = {
  create: 'Launch from a clean start and complete the core journey using public controls. For saved state, earn it normally and check it survives reopening.',
  feature: 'Exercise the new behavior and an existing neighboring path with real inputs. Check compatibility and persistence where applicable.',
  bug: 'Repeat the original reproduction and show the expected result and a regression check.',
  optimize: 'Compare equivalent baseline and final workloads, sample counts, timing spread and correctness.',
  refactor: 'Compare the public behavior before and after, including edge cases and persisted data.',
  small: 'Check the user-visible result and confirm the diff is limited to the requested change.',
  investigate: 'Independently check the reported diagnosis against available evidence without changing files.',
}
export const visualCheck = 'Inspect the rendered result throughout the critical interaction. Report occlusion, readability, layout and input problems with actual views, or mark unverified if unable to see it.'

// Validate the entire proposed graph, including optional branches that the owner may enable later.
// Topological order is intentional. It also gives the draft and the scheduler stable identifiers.
export function validateGraph(nodes: unknown, route: Workflow): asserts nodes is Branch[] {
  if (!Array.isArray(nodes) || nodes.length < 2 || nodes.length > 12) throw new Error('Provide 2 to 12 ordered workflow steps.')
  const ancestors = new Map<string,Set<string>>()
  let writer = ''
  let reviews = 0
  let investigation = false
  for (const item of nodes) {
    if (!isPlainRecord(item)) throw new Error('Invalid graph step.')
    assertAllowedKeys(item, ['id','kind','title','after','focus','check','choices'], 'Graph step')
    const {id,kind,after} = item
    if (!validId(id) || ancestors.has(id) || !kinds.includes(kind as Kind) ||
        (kinds.includes(id as Kind) && kind !== id)) throw new Error('Give each step a unique lowercase ID and valid kind. Reserve standard IDs for their own kinds.')
    for (const [v,max] of [[item.title,120],[item.focus ?? 'focus',600],[item.check ?? 'check',400]] as const) {
      if (typeof v !== 'string' || !v.trim() || v.length > max || /[\0-\x1f\x7f]/.test(v)) throw new Error('Give each step a short title and single-line focus or check.')
    }
    if (item.focus === null || item.check === null || (item.check && !['verify','visual','review'].includes(String(kind))))
      throw new Error('Use check only for verification, visual and final review. Use focus for other deliverables.')
    if (!Array.isArray(after) || after.length > 11 || new Set(after).size !== after.length ||
        after.some(dep => !ancestors.has(dep))) throw new Error('Dependencies must be unique earlier steps. Put roots first and remove cycles.')
    const deps = new Set<string>(after.flatMap(d => [d,...ancestors.get(d)!]))
    if (kind === 'build') {
      if (writer || route === 'investigate') throw new Error('Only one builder is allowed. Investigation plans cannot contain writers.')
      writer = id
    }
    if (kind === 'review') reviews++
    if (kind === 'investigate') investigation = true
    if (kind === 'verify' || kind === 'visual') {
      if (route !== 'investigate' && (!writer || !deps.has(writer))) throw new Error('Verification must follow the builder.')
    }
    if (kind === 'plan' || kind === 'investigate') {
      if (writer || [...deps].some(dep=>['verify','visual'].includes(nodes.find(n=>n.id===dep).kind)))
        throw new Error('Place discovery and planning before implementation and verification.')
    }
    ancestors.set(id,deps)
  }
  const last = nodes.at(-1)
  if (last.kind !== 'review' || reviews !== 1 || ancestors.get(last.id)!.size !== nodes.length - 1)
    throw new Error('Finish with one human review that joins every branch.')
  if (route === 'investigate' ? !investigation : !writer) throw new Error('Provide an investigation for read-only work or a builder for a change.')
  if (writer && nodes.some(n=>['investigate','plan'].includes(n.kind) && !ancestors.get(writer)!.has(n.id))) throw new Error('Build must wait for every discovery and planning branch.')
}

export function defaultGraph(route:Workflow, layers:Layers): Branch[] {
  const nodes: Branch[] = []
  const add = (kind:Kind,after:string[],title=kind as string) => nodes.push({id:kind,kind,after,title})
  if (route === 'investigate') add('investigate',[], 'Investigate without edits')
  else {
    if (route !== 'small') add('plan',[])
    if (layers.verify && ['bug','optimize','refactor'].includes(route)) {
      add('investigate',[],route==='bug'?'Find a minimal reproduction':route==='optimize'?'Audit the benchmark setup':'Trace callers and invariants')
    }
    add('build',nodes.map(n=>n.id))
  }
  add('review',[nodes.at(-1)!.id])
  return nodes
}

// Remove optional stages by splicing their dependencies, preserving all other ordering.
export function compose(nodes: Branch[], route:Workflow, layers:Layers): Branch[] {
  const result:Branch[] = []
  const replaced = new Map<string,string[]>()
  for (const n of nodes) {
    const after = [...new Set(n.after.flatMap(d=>replaced.get(d) ?? [d]))]
    if ((n.kind==='verify'||n.kind==='visual') && !layers[n.kind]) replaced.set(n.id,after)
    else result.push({...n,after})
  }
  const gate = result.pop()!
  const roots = route==='investigate' ? result.filter(n=>n.kind==='investigate'||n.kind==='plan') : result.filter(n=>n.kind==='build')
  for (const kind of ['verify','visual'] as const) {
    if (layers[kind] && !result.some(n=>n.kind===kind)) {
      result.push({id:kind,kind,after:roots.map(n=>n.id),title:kind==='verify'?'Verify independently':'Inspect the visual experience'})
      gate.after = [...gate.after.filter(id=>!roots.some(n=>n.id===id)),kind]
    }
  }
  result.push(gate)
  validateGraph(result,route)
  return result
}

export function checkSaved(recipe:Recipe,route:Workflow) {
  if (!recipe.layers) return
  validateLayers(recipe.layers)
  validateGraph(recipe.steps.map(s=>({id:s.id, kind:s.kind, after:s.after, title:s.title})),route)
  for (const kind of ['visual','verify'] as const)
    if (recipe.layers[kind] !== recipe.steps.some(s=>s.kind===kind)) throw new Error('Workflow layers changed. Refresh the plan.')
}

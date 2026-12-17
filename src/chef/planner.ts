import { rosterModel, rosterEffort, routingIssues } from './routing.js'
import { templates, extra } from './workflow-text.js'
import { checkProject, checkSchedule, validDecision } from './controls.js'
import { checkSaved, compose, defaultGraph, inspectOnly, kinds, prompts, recommended, validateGraph, validateLayers, validId, checks, visualCheck } from './graph.js'
import { methodFit, recommendMethods, parentMethod, catalogForRole } from './methods.js'
export { leadOnly } from './methods.js'
import { assertAllowedKeys, isPlainRecord } from '../domain/limits.js'
import { isSkillName } from '../domain/role-attachment.js'
import type { ChefStep, Choice, Edit, Field, Options, Proposal, Recipe, Workflow, Kind, ChefRequest } from './types.js'

export const workflows: Record<Workflow, string> = {
  create: 'New software', feature: 'Existing feature', bug: 'Bug fix',
  optimize: 'Performance', refactor: 'Refactor', small: 'Small edit', investigate: 'Investigate only',
}

const fields: Field[] = ['role', 'skill', 'helper1', 'helper2', 'model', 'effort']
const stages = kinds
type Stage = typeof stages[number]
const roles = { plan: 'architect', build: 'builder', review: 'reviewer', investigate:'reviewer', verify:'reviewer', visual:'reviewer' }
function routeFor(goal: string, context: string[]): Workflow {
  if (inspectOnly(goal) || /^(?:please )?(diagnose|investigate|audit)\b/i.test(goal) && !/\b(and|then) (fix|implement|patch)\b/i.test(goal)) return 'investigate'
  if (/\b(typos?|spelling|punctuation|misspell\w*|one[- ]line (edit|change)|copy edit|small edit)\b|错别字|拼写|小修改/i.test(goal)) return 'small'
  // A product name can itself mention "bug" or "performance". Give explicit
  // creation verbs priority and distinguish profiling from a user's profile.
  if (/\b(from scratch|greenfield|bootstrap|scaffold\w*|brand[- ]new|(?:create|build|design|make|start) (?:a |an )?(?:[\w-]+ ){0,3}(?:app(lication)?|project|website|site|tool|library|cli|game))\b|从零|新建项目/i.test(goal)) return 'create'
  if (/^\s*profile\b|\b(optimi[sz]\w*|performance|latency|faster|speed up|slow\w*|profiling|throughput|bottleneck\w*|memory usage)\b|性能|提速|优化|卡顿/i.test(goal)) return 'optimize'
  if (/\b(refactor\w*|restructur\w*|technical debt|simplify|consolidate|migrate|remove duplication)\b|重构|迁移|简化/i.test(goal)) return 'refactor'
  if (/\b(bugs?|fix(es|ing)?|broken|breaks|crash\w*|fail\w*|defect\w*|regression\w*|incorrect\w*|errors?|debug\w*|duplicate\w*|reproduc\w*|intermittent\w*|timed?[- ]?out|sometimes|doesn['’]t work)\b|修复|出错|崩溃|故障|报错/i.test(goal)) return 'bug'
  if (/\bnew (app(lication)?|project|site|tool|package|service|library|cli)\b/i.test(goal) || context.includes('Empty workspace')) return 'create'
  return 'feature'
}

function checkWorkflow(value: unknown): asserts value is Workflow {
  if (typeof value !== 'string' || !Object.hasOwn(workflows, value)) throw new Error('Choose a supported workflow.')
}

function checkValue(value: unknown, max = 513): asserts value is string {
  if (typeof value !== 'string' || value.length > max || /[\u0000-\u001f\u007f]/.test(value)) {
    throw new Error('Plan choices must be short, single-line text.')
  }
}

function checkProposal(proposal: Proposal) {
  if (!isPlainRecord(proposal)) throw new Error('The parent recommendation must be an object.')
  assertAllowedKeys(proposal, ['workflow', 'rationale', 'steps','graph','layers','question','answer','followUps','project','timing'], 'Parent recommendation')
  if(proposal.project!==undefined)checkProject(proposal.project)
  if(proposal.timing!==undefined)checkSchedule(proposal.timing,true)
  if(proposal.followUps!==undefined){
    if(!Array.isArray(proposal.followUps)||proposal.followUps.length<1||proposal.followUps.length>4)throw new Error('Use one to four follow-up questions.')
    proposal.followUps.forEach(validDecision)
  }
  if (proposal.workflow !== undefined) checkWorkflow(proposal.workflow)
  if (proposal.rationale !== undefined) checkValue(proposal.rationale, 1500)
  if (proposal.question !== undefined) checkValue(proposal.question,300)
  if (proposal.answer !== undefined) checkValue(proposal.answer,600)
  if (proposal.layers !== undefined) validateLayers(proposal.layers)
  if (proposal.graph !== undefined) {
    if (!Array.isArray(proposal.graph) || proposal.graph.length>12) throw new Error('Use up to 12 graph steps.')
    for (const n of proposal.graph) {
      if (!isPlainRecord(n)) throw new Error('Invalid graph step.')
      if (n.choices === undefined) continue
      if (!isPlainRecord(n.choices)) throw new Error('Invalid step choices.')
      assertAllowedKeys(n.choices, fields, 'Step choices')
      for (const v of Object.values(n.choices)) checkValue(v)
    }
  }
  if (proposal.steps === undefined) return
  if (!isPlainRecord(proposal.steps)) throw new Error('Use step IDs for parent recommendations.')
  assertAllowedKeys(proposal.steps, stages, 'Parent recommendation')
  for (const [id, choices] of Object.entries(proposal.steps)) {
    if (!isPlainRecord(choices)) throw new Error('Each step needs a set of choices.')
    assertAllowedKeys(choices, fields, id)
    for (const value of Object.values(choices)) checkValue(value)
  }
}

function indexEdits(edits: Edit[]) {
  const byField = new Map<string, Edit>()
  if (!Array.isArray(edits) || edits.length > 1 + fields.length * stages.length) throw new Error('Invalid plan edits.')
  for (const edit of edits) {
    if (!isPlainRecord(edit)) throw new Error('Invalid plan edit.')
    assertAllowedKeys(edit, ['field', 'mode', 'step', 'value'], 'Plan edit')
    const field = edit.field
    if (field === 'workflow') {
      if (edit.step !== undefined) throw new Error('A workflow change applies to the whole plan.')
      if (edit.value !== undefined) checkWorkflow(edit.value)
    } else if (!fields.includes(field) || !validId(edit.step)) {
      throw new Error('Unknown step or field in plan edit.')
    }
    if (!['auto', 'manual', 'locked'].includes(edit.mode)) throw new Error('Choose Auto, Manual or Locked.')
    if (edit.value !== undefined) checkValue(edit.value)
    const key = field === 'workflow' ? field : edit.step + '.' + field
    if (byField.has(key)) throw new Error('A plan field can only be edited once per revision.')
    byField.set(key, edit)
  }
  return byField
}

function resolveChoice(
  before: Choice | undefined, edit: Edit | undefined, suggestion: string | undefined,
  fallback: string, why: string,
): Choice {
  if (before?.mode === 'locked' && edit &&
      (edit.mode === 'auto' || (edit.value !== undefined && edit.value !== before.value))) {
    throw new Error('Unlock this field before changing it or returning it to Auto.')
  }
  if (!edit && before && before.mode !== 'auto') return { ...before }
  const value = suggestion ?? fallback
  if (edit && edit.mode !== 'auto') {
    return {
      value: edit.value ?? before?.value ?? value, mode: edit.mode,
      why: edit.mode === 'locked' ? 'Locked for this plan. Unlock to change.' : 'Your choice for this plan.',
    }
  }
  return { value, mode: 'auto', why: suggestion === undefined ? why : 'Recommended by the parent agent.' }
}

export const bare = { grill:false,verify:false,visual:false }
export function recommend(
  goal: string, options: Options, previous?: Recipe, proposal: Proposal = {}, edits: Edit[] = [], controls: Pick<ChefRequest,'layers'|'answer'|'resetGraph'|'autoLayers'> = {},
): Recipe {
  if (typeof goal !== 'string' || !goal.trim()) throw new Error('Describe the intended outcome.')
  checkProposal(proposal)
  const changes = indexEdits(edits)
  const workflow = resolveChoice(previous?.workflow, changes.get('workflow'), proposal.workflow,
    routeFor(goal, options.context), 'Suggested from the request and workspace.')
  const route = workflow.value
  checkWorkflow(route)
  if (inspectOnly(goal) && route !== 'investigate') throw new Error('This goal limits work to investigation. Remove edits from the proposed workflow.')
  const template = templates[route]
  const useParent = !proposal.workflow || proposal.workflow === route
  const graph = useParent && !controls.resetGraph ? proposal.graph : undefined
  if (graph) validateGraph(graph,route)
  const recommendedLayers = recommended(goal,route)
  if (graph?.some(n=>n.kind==='visual')) recommendedLayers.visual = true
  const answerOnly = controls.answer !== undefined && previous?.layers && controls.layers &&
    (['grill','verify','visual'] as const).every(k => previous.layers![k] === controls.layers![k])
  const layersManual = !controls.autoLayers && (!!controls.layers && !answerOnly || !!previous?.layersManual || !!previous && !previous.layers)
  const layers = controls.autoLayers ? recommendedLayers : controls.layers ?? (layersManual ? previous?.layers ?? bare : useParent && proposal.layers || recommendedLayers)
  validateLayers(layers)
  const nodes = compose(graph ?? defaultGraph(route,layers),route,layers)
  const ids = nodes.map(n=>n.id)
  const answerManual = controls.answer === undefined ? !!previous?.answerManual : !!controls.answer.trim()
  const [question,answer] = prompts[route]
  if (previous?.workflow.mode === 'locked' && workflow.mode === 'locked' && previous.layers &&
      JSON.stringify(previous.steps.map(n=>[n.id,n.kind,n.after])) !== JSON.stringify(nodes.map(n=>[n.id,n.kind,n.after])))
    throw new Error('Unlock the workflow before changing the dependency graph.')
  for (const prior of previous?.steps ?? []) {
    if (nodes.some(n=>n.id===prior.id && n.kind===(prior.kind ?? prior.id))) continue
    for (const key of fields) {
      const change = changes.get(prior.id + '.' + key)
      if (prior[key].mode === 'locked' || (prior[key].mode === 'manual' && change?.mode !== 'auto')) {
        throw new Error('This change would remove a selected planning step or another customized assignment. Unlock and reset its choices first.')
      }
    }
  }
  if (edits.some(e => e.step && !ids.includes(e.step as Stage) &&
      !(e.mode === 'auto' && previous?.steps.some(s => s.id === e.step)))) {
    throw new Error('That step is unavailable in this workflow.')
  }
  const rich = !!graph || layers.grill || layers.visual || layers.verify
  const steps = nodes.map((node): ChefStep => {
    const { id, kind, after } = node
    const step = template[kind] ?? extra[kind]!
    const before = previous?.steps.find(s => s.id === id && (s.kind ?? s.id)===kind)
    const suggestions = useParent ? node.choices ?? proposal.steps?.[id] : undefined
    const choose = (key: Field, fallback: string, why: string) =>
      resolveChoice(before?.[key], changes.get(id + '.' + key), suggestions?.[key], fallback, why)
    const role = choose('role', roles[kind], 'Default responsibility for this step.')
    const config = Object.hasOwn(options.roles, role.value) ? options.roles[role.value] : undefined
    const ctx = {role:role.value,workflow:route,goal,context:options.context}
    const catalog = catalogForRole(options, role.value)
    const installed = new Set(catalog.map(skill => skill.name))
    const method = rich && recommendMethods(kind,catalog,ctx)[0]
    const primary = method ? method.id : step.methods?.find(name => installed.has(name) && !parentMethod(name))
    const skill = choose('skill', primary ?? config?.skill?.name ?? '',
      method ? method.reason : primary ? 'Installed method for this workflow step.' : config?.skill ? 'Selected in Roster.' : 'Use the built-in instructions for this step.')
    // The owner controls the role route. Parent choices fill empty defaults
    // only. An explicit edit / lock still takes precedence in resolveChoice.
    const pinnedModel = rosterModel(config)
    const proposedModel = suggestions?.model || undefined
    const model = resolveChoice(before?.model, changes.get(id+'.model'), pinnedModel ? undefined : proposedModel,
      pinnedModel || options.parentModel, pinnedModel ? 'Model selected in Roster.' : 'Use the current parent model.')
    if (model.mode==='auto') model.routeSource = pinnedModel ? 'roster' : proposedModel ? 'parent' : 'chat'
    // Resolve inherited models into concrete selections before owner approval.
    if (!model.value && before?.model.mode !== 'locked') {
      if (!options.parentModel && model.mode === 'locked') throw new Error('Choose an available model before locking it.')
      model.value = options.parentModel
    }
    const roleEffort = rosterEffort(config,model.value)
    // Never carry an effort recommended for a rejected model onto the winning one.
    const proposedEffort = !roleEffort && (!proposedModel || proposedModel===model.value)
      && (!pinnedModel || model.value===pinnedModel) ? suggestions?.effort || undefined : undefined
    const effort = resolveChoice(before?.effort, changes.get(id+'.effort'), proposedEffort, roleEffort,
      roleEffort ? 'Reasoning effort from Roster.' : 'Use the selected model’s default effort.')
    if (effort.mode==='auto') effort.routeSource = roleEffort ? 'roster' : proposedEffort ? 'parent' : 'default'

    const helpers: string[] = []
    if (id === 'build' && ['optimize', 'feature'].includes(route) && options.context.some(c => /\b(react|next\.js)\b/i.test(c))) {
      helpers.push('vercel-react-best-practices')
    }
    if (id === 'review' && route !== 'small') {
      helpers.push('verification-before-completion')
      if (/\b(ui|web|screen|button|page|browser|form|keyboard|layout)\b|界面|按钮|网页/i.test(goal)) helpers.push('web-design-guidelines')
    }
    // Reserve stable slots. Clearing one helper must never add it back in the other slot.
    const ranked = rich ? recommendMethods(kind,catalog,{...ctx,slot:'helper1',exclude:[skill.value]}) : []
    const defaults = rich ? ranked.map(m=>m.id) : helpers.filter(name => installed.has(name) && name !== skill.value)
    const helper = (key: 'helper1' | 'helper2', name?: string) =>
      choose(key, name ?? '', name ? ranked.find(m=>m.id===name)?.reason ?? 'A relevant installed check.' : helpers.some(n=>!installed.has(n)) ? 'A suggested helper is unavailable here.' : 'No additional helper needed.')
    let helper1 = helper('helper1', defaults[0])
    let helper2 = helper('helper2', defaults[1])
    if (helper1.value && helper1.value === helper2.value) {
      if (helper1.mode === 'auto' && suggestions?.helper1 === undefined) helper1 = helper('helper1')
      else if (helper2.mode === 'auto' && suggestions?.helper2 === undefined) helper2 = helper('helper2')
    }
    const check = [kind==='verify'?checks[route]:kind==='visual'?visualCheck:'',node.check].filter(Boolean).join(' ')
    return { id, kind, after, title:graph || node.title !== kind ? node.title : step.title,
      instructions: [step.instructions,node.focus].filter(Boolean).join(' '),
      evidence: step.evidence, ...(check ? {check}:{}), role, skill, helper1, helper2, model, effort }
  })
  return { workflow, steps, layers, layersManual, recommendedLayers, custom:!!graph, answerManual,
    question: (useParent && !answerManual && proposal.question?.trim()) || (answerManual && previous?.question) || question,
    answer: (answerManual && (controls.answer?.trim() || previous?.answer)) || (useParent && proposal.answer?.trim()) || answer,
    rationale: (useParent && proposal.rationale?.trim()) || template.why }

}

export function issues(recipe: Recipe, options: Options): string[] {
  const errors = routingIssues(recipe.steps, options)
  const workflow = recipe.workflow.value
  checkWorkflow(workflow)
  const ids = workflow==='small' ? ['build','review'] : ['plan','build','review']
  if (recipe.layers) checkSaved(recipe,workflow)
  else if (recipe.steps.length !== ids.length || recipe.steps.some((step, i) => step.id !== ids[i])) {
    return ['The steps no longer match the workflow. Refresh this plan.']
  }
  for (const step of recipe.steps) {
    const report = (message: string) => errors.push(step.title + ' — ' + message)
    if (!Object.hasOwn(options.roles, step.role.value)) report('Select an available Roster role.')
    const model = step.model.value
    if (!model || !/^[^/\s]+\/\S+$/.test(model) || !options.models.includes(model)) {
      report('Select an available model or restore the parent model.')
    }
    if (step.effort.value && !options.efforts.includes(step.effort.value)) report('Select an available reasoning effort.')
    const assigned = new Set<string>()
    for (const field of ['skill','helper1','helper2'] as const) {
      const {value} = step[field]
      if (!value) continue
      if (!isSkillName(value)) report('Choose a valid skill from the catalog.')
      else if (assigned.has(value)) report('Choose ' + value + ' only once.')
      else if (parentMethod(value)) report(value + ' delegates work. Choose a single-worker method.')
      else if (catalogForRole(options, step.role.value).filter(s => s.name === value).length !== 1) report(value + ' is missing or ambiguous. Check the active preset.')
      else if (recipe.layers) {
        const fit = methodFit(value,step.kind ?? step.id,field,{workflow,role:step.role.value})
        if (fit.level==='incompatible') report(value+' is incompatible with this assignment. '+fit.reason)
      }
      assigned.add(value)
    }
  }
  return errors
}

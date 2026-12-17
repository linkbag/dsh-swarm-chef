import type { Options } from './types.js'

// Keep explicitly empty preset catalogs empty. Role IDs can be Object method names.
export function catalogForRole(options: Pick<Options, 'skills'|'skillsByRole'>, id: string) {
  const map = options.skillsByRole
  return map && Object.hasOwn(map, id) ? map[id] : options.skills
}

/** These original procedures run another dispatch or integration loop. Keep the
 * existing exclusion separate from advisory fit checks for older recipes. */
export const leadOnly: ReadonlySet<string> = new Set([
  'poteto-mode', 'arena', 'swarm', 'interrogate', 'implement-spec', 'implement', 'code-review',
  'dispatching-parallel-agents', 'subagent-driven-development',
])

export interface MethodContext {
  workflow?: string
  goal?: string
  context?: readonly string[]
  role?: string
  slot?: string
  exclude?: readonly string[]
}
export interface Fit {
  level: 'strong' | 'possible' | 'weak' | 'incompatible' | 'unknown'
  reason: string
}
type Stage = 'grill' | 'plan' | 'investigate' | 'build' | 'verify' | 'visual' | 'review'
type Topic = 'web' | 'ui' | 'react' | 'failure' | 'prototype' | 'architecture' | 'feedback' | 'docs' | 'skill' | 'instructions'
interface Rule {
  reason: string
  primary?: Stage[]
  support?: Stage[]
  // A specific conflict with the output required of this stage, not just a
  // low rank. Only the rich planner may block such a primary assignment.
  conflicts?: Stage[]
  topic?: Topic
  parent?: boolean
  manual?: boolean
}

const proof: Stage[] = ['verify', 'visual', 'review']
const after: Stage[] = ['grill', 'plan', 'investigate', 'build', 'verify', 'visual']
export const rules: Record<string, Rule> = {
  'grill-with-docs': {
    primary: ['grill'], parent: true,
    reason: 'Clarify decisions in chat and record shared terms. Requires grilling and domain-modeling.',
  },
  'grill-me': {
    primary: ['grill'], parent: true,
    reason: 'Resolve one open question at a time in chat. Requires the grilling skill.',
  },
  brainstorming: {
    primary: ['grill'], parent: true,
    reason: 'Compare designs with the owner before committing to a direction.',
  },
  triage: {
    primary: ['grill'], parent: true,
    reason: 'Clarify a report with the owner and keep tracker changes under their control.',
  },
  'to-spec': {
    support: ['grill'], parent: true,
    reason: 'Turn agreed decisions into acceptance examples. Keep publication with the owner.',
  },
  'to-tickets': {
    parent: true,
    reason: 'The parent can split a settled spec into tickets and control tracker writes.',
  },
  'setup-matt-pocock-skills': {
    parent: true,
    reason: 'Project conventions and tracker setup require a separate owner decision.',
  },
  prototype: {
    primary: ['build'], support: ['plan', 'build'], topic: 'prototype', conflicts: proof,
    reason: 'Build a disposable experiment to settle one explicit design question.',
  },
  impeccable: {
    primary: ['visual', 'build'], support: ['plan', 'build', 'visual', 'review'], topic: 'ui',
    reason: 'Check hierarchy, interaction states and visual consistency against the existing interface.',
  },
  'frontend-design': {
    primary: ['build'], support: ['plan', 'build', 'visual'], topic: 'ui', conflicts: ['verify', 'review'],
    reason: 'Implement a visual direction through layout, typography, color and interaction.',
  },
  'web-design-guidelines': {
    primary: ['visual'], support: ['build', 'verify', 'visual', 'review'], topic: 'web', conflicts: ['build'],
    reason: 'Audit web accessibility and interaction details. Check actual behavior separately.',
  },
  'vercel-react-best-practices': {
    support: ['plan', 'investigate', 'build', 'review'], topic: 'react',
    reason: 'Inspect React or Next.js data fetching, bundle cost and rendering.',
  },
  architect: {
    primary: ['plan'], support: ['investigate'], conflicts: ['build', ...proof],
    reason: 'Compare two interface designs and identify who owns state before implementation.',
  },
  'codebase-design': {
    primary: ['plan'], support: ['plan', 'investigate', 'build', 'review'],
    reason: 'Define public behavior, callers and a small testable module boundary.',
  },
  'improve-codebase-architecture': {
    primary: ['investigate', 'plan'], support: ['plan'], topic: 'architecture', conflicts: ['build', ...proof],
    reason: 'Survey existing callers and identify one boundary worth simplifying.',
  },
  'poteto-mode': { reason: 'The parent chooses the workflow and coordinates its supporting skills.' },
  'subagent-driven-development': { reason: 'The parent controls fresh implementers and their reviews.' },
  'implement-spec': { reason: 'Scheduling tickets and integrating branches require parent control.' },
  'dispatching-parallel-agents': { reason: 'Only the parent should divide work between investigators.' },
  'using-git-worktrees': {
    parent: true, reason: 'The owner and parent choose workspace isolation before workers start.',
  },
  swarm: { reason: 'The parent partitions the goal and reconciles results across agents.' },
  arena: { reason: 'Comparing multiple agent attempts belongs to the parent.' },
  handoff: {
    support: ['plan', 'review'], conflicts: after, manual: true,
    reason: 'Summarize work and unresolved decisions for a new session after evidence exists.',
  },
  'writing-plans': {
    primary: ['plan'], conflicts: ['build', ...proof], manual: true,
    reason: 'Draft file-level tasks and checks from settled requirements. Leave dispatch to the parent.',
  },
  tdd: {
    primary: ['build'], support: ['plan', 'build'], conflicts: proof,
    reason: 'Prove one public behavior with a failing test, then implement and refactor.',
  },
  implement: { reason: 'The parent must control commits and follow-up reviews.' },
  'diagnosing-bugs': {
    primary: ['investigate', 'plan'], support: ['build', 'verify'], topic: 'failure',
    reason: 'Minimize a reproducible failure or benchmark and isolate its cause.',
  },
  'systematic-debugging': {
    primary: ['investigate', 'plan'], support: ['build', 'verify'], topic: 'failure',
    reason: 'Compare working and failing paths, then test one explanation at a time.',
  },
  'create-verification-skill': {
    primary: ['build'], topic: 'skill', conflicts: proof, manual: true,
    reason: 'Author a repeatable project check. The check itself still needs to run.',
  },
  'maintain-verification-skill': {
    primary: ['build'], topic: 'skill', conflicts: proof, manual: true,
    reason: 'Repair a project verification procedure when the product changes.',
  },
  'verification-before-completion': {
    support: ['build', 'verify', 'visual', 'review'], conflicts: ['plan', 'build'],
    reason: 'Require fresh results for each claim. Supply the actual product test separately.',
  },
  'playwright-cli': {
    primary: ['verify', 'visual'], support: ['investigate', 'build', 'verify', 'visual', 'review'], topic: 'web',
    reason: 'Use an available browser CLI to exercise real controls and inspect visible state.',
  },
  'qa-only': {
    primary: ['verify'], support: ['visual', 'review'], topic: 'web', manual: true, conflicts: ['build'],
    reason: 'Explore a running web app without editing it. Requires the full gstack runtime.',
  },
  'code-review': { reason: 'The original starts separate review agents. The parent owns those assignments.' },
  interrogate: { reason: 'The parent coordinates independent attempts to disprove risky claims.' },
  review: {
    primary: ['review'], manual: true, conflicts: ['build'],
    reason: 'Inspect high-risk changes before merging. Requires the full gstack runtime.',
  },
  'code-review-and-quality': {
    primary: ['review'], support: ['review'], conflicts: ['build'],
    reason: 'Check the diff for correctness and simplicity. Separate blockers from preferences.',
  },
  'receiving-code-review': {
    support: ['investigate', 'build'], topic: 'feedback',
    reason: 'Verify each review comment against the code before deciding on a repair.',
  },
  pr: { parent: true, reason: 'Publishing a pull request requires a separate owner decision.' },
  correct: {
    support: ['investigate', 'build'], topic: 'failure', manual: true,
    reason: 'Prevent a recurring mistake with a constraint or regression check.',
  },
  retro: {
    conflicts: after, manual: true,
    reason: 'A retrospective examines friction after a run. It cannot deliver the requested change.',
  },
  'ce-compound': {
    conflicts: after, manual: true,
    reason: 'Capture an already verified lesson in a check or project note after the run.',
  },
  'skill-creator': {
    primary: ['build'], support: ['plan', 'verify'], topic: 'skill', manual: true,
    reason: 'Design and evaluate a skill against representative prompts.',
  },
  'no-prose': {
    primary: ['review'], support: ['investigate'], topic: 'instructions', manual: true,
    reason: 'Audit agent instructions against behavior and identify enforceable checks.',
  },
  unslop: {
    primary: ['build'], support: ['build', 'review'], topic: 'docs',
    reason: 'Edit human-facing prose for clarity while preserving technical meaning.',
  },
}

function triggered(topic: Topic, stage: string, ctx: MethodContext): boolean {
  const goal = ctx.goal ?? ''
  const route = ctx.workflow ?? ''
  const project = ctx.context?.join(' ') ?? ''
  // A monorepo can contain a Next app and a terminal tool. An explicit goal
  // outweighs a top-level manifest when they point to different surfaces.
  const nonWeb = /\b(cli|terminal|command[- ]line|back[- ]?end|database|sql|query|queries|react[- ]native|swiftui|android|ios)\b|命令行|终端|后端/i.test(goal)
  const surface = nonWeb ? goal : goal + ' ' + project
  const react = /\b(react(?![- ]native)|next\.?js)\b/i.test(surface)
  const web = react || /\b(vue|svelte|web(site|page)?|browser|html|css|playwright|frontend|front-end)\b|网页|网站|浏览器|前端/i.test(surface)
  switch (topic) {
    case 'web': return web
    case 'ui': return stage === 'visual' || /\b(ui|ux|interface design|screens?|buttons?|layout|dashboard|typography|visual|landing page|web(site|page)?|frontend|front-end)\b|界面|按钮|页面|布局|前端/i.test(goal)
    case 'react': return react
    case 'failure': return ['bug', 'optimize'].includes(route) || stage === 'investigate' && !route ||
      /\b(diagnos\w*|debug\w*|duplicate\w*|intermittent\w*|bugs?|fail\w*|regression|slow|latency|time[- ]?out|errors?|crash\w*|broken|bottleneck)\b|错误|诊断|排查|修复|故障|性能/i.test(goal)
    case 'prototype': return /\b(prototyp\w*|throwaway|proof of concept|spike)\b|原型/i.test(goal)
    case 'architecture': return route === 'refactor' || /\b(architecture|module|ownership|refactor\w*)\b|重构|架构/i.test(goal)
    case 'feedback': return /\b(feedback|review comments?|review notes?)\b|审查意见|评审意见/i.test(goal)
    case 'docs': return /\b(readme|docs?|documentation|prose|release notes?|copy edit)\b|文档|文案/i.test(goal)
    case 'skill': return /\b(skills?|skill\.md)\b|技能/i.test(goal)
    case 'instructions': return /\b(instructions?|agents\.md|system prompt)\b|指令|提示词/i.test(goal)
  }
}

const ruleFor = (id: string): Rule | undefined => Object.hasOwn(rules, id) ? rules[id] : undefined
export function parentMethod(id: string): boolean {
  return id==='grilling' || leadOnly.has(id) || !!ruleFor(id)?.parent
}

export const needs: Record<Stage, string> = {
  grill: 'Resolve the outstanding product question with the owner first.',
  plan: 'This step needs a scoped approach and acceptance example.',
  investigate: 'This step needs observed evidence before a change.',
  build: 'The primary method here must deliver the requested change.',
  verify: 'This step must exercise the actual product and record its behavior.',
  visual: 'This step needs evidence from the rendered interface.',
  review: 'The reviewer needs an independent check against the request.',
}

export const conditions: Record<Topic, string> = {
  web: 'Use this for a web or browser task.',
  ui: 'Use this for an interface change.',
  react: 'Use this only with React or Next.js.',
  failure: 'Use this for a defect or measurable slowdown.',
  prototype: 'Reserve this for an explicit prototype.',
  architecture: 'Use this for a design or ownership question.',
  feedback: 'Use this when responding to review feedback.',
  docs: 'Use this for documentation or other prose.',
  skill: 'Use this for a skill authoring task.',
  instructions: 'Use this for a change to agent instructions.',
}

export function methodFit(id: string, stage: string, slot = 'skill', ctx: MethodContext = {}): Fit {
  const rule = ruleFor(id)
  if (parentMethod(id) && stage !== 'grill') return { level: 'incompatible', reason: rule?.reason ?? 'Use this method in the parent conversation.' }
  if (!rule) return { level: 'unknown', reason: id ? 'Custom method. Check its instructions against the required result.' : 'Use the built-in step instructions.' }
  if (!Object.hasOwn(needs, stage)) return { level: 'unknown', reason: rule.reason }
  const primary = slot === 'skill'
  const key = stage as Stage
  const relevant = (primary ? rule.primary : rule.support)?.includes(key)
  const secondary = (primary ? rule.support : rule.primary)?.includes(key)
  if (primary && rule.conflicts?.includes(key)) {
    return { level: 'incompatible', reason: rule.reason + ' ' + needs[key] }
  }
  if (!relevant && !secondary) return { level: 'weak', reason: rule.reason + ' ' + needs[key] }
  if (rule.topic && !triggered(rule.topic, stage, ctx)) {
    return { level: ctx.goal || ctx.context?.length ? 'weak' : 'possible', reason: conditions[rule.topic] }
  }
  if (!relevant) {
    return { level: 'possible', reason: rule.reason + (primary ? ' Use as support here.' : ' Prefer this as the primary method.') }
  }
  return { level: 'strong', reason: rule.reason }
}

// Use the stage as the contract. Role and workflow break ties, so changing the
// worker's title cannot silently turn a verification step into implementation.
function priority(id: string, stage: string, ctx: MethodContext): number {
  const role = ctx.role ?? ''
  const route = ctx.workflow
  if (stage === 'grill') return id === 'triage' && route === 'bug' ? 10 : 0
  if (ctx.slot && ctx.slot !== 'skill') {
    if (id === 'verification-before-completion' && ['verify', 'review'].includes(stage)) return 8
    if (id === 'vercel-react-best-practices') return 6
    if (id === 'web-design-guidelines' && stage !== 'build') return 5
    if (id === 'playwright-cli' && stage === 'visual') return 7
    if (id === 'tdd' && stage === 'build') return 5
    return 0
  }
  if (id === 'diagnosing-bugs' || id === 'systematic-debugging') return 9
  if (id === 'improve-codebase-architecture' && route === 'refactor') return 7
  if (id === 'codebase-design' && role === 'architect') return 4
  if (id === 'prototype' || id === 'unslop') return 7
  if (id === 'tdd') return route === 'bug' || route === 'refactor' ? 8 : 3
  if (id === 'frontend-design' && (route === 'create' || role === 'designer')) return 6
  if (id === 'impeccable') return stage === 'visual' || role === 'designer' || route === 'feature' ? 5 : 1
  return 0
}

function uniqueAvailable(skills: Options['skills']) {
  const count = new Map<string, number>()
  for (const { name } of skills) count.set(name, (count.get(name) ?? 0) + 1)
  return Object.keys(rules).filter(id => count.get(id) === 1)
}

// Supporting use can be reasonable without being a default. Add an automatic
// helper only for a concrete gap, never two versions of the main procedure.
function automaticHelper(id: string, stage: string, ctx: MethodContext) {
  switch (id) {
    case 'verification-before-completion': return ['verify', 'review'].includes(stage)
    case 'web-design-guidelines': return stage === 'review' || stage === 'visual'
    case 'vercel-react-best-practices': return stage === 'build' || ctx.workflow === 'optimize' && stage === 'investigate'
    case 'playwright-cli': return ['visual', 'investigate'].includes(stage)
    case 'tdd': return stage === 'build' && !!ctx.exclude?.some(s => ['frontend-design', 'impeccable'].includes(s))
    case 'codebase-design': return ctx.workflow === 'refactor' && stage === 'build'
    case 'receiving-code-review': return stage === 'build'
    default: return false
  }
}

/** Eligible suggestions only. Returning no choices deliberately preserves the
 * template's built-in procedure. The caller owns all locks and manual choices. */
export function recommendMethods(stage: string, skills: Options['skills'], ctx: MethodContext = {}) {
  if (ctx.workflow === 'small' && stage !== 'grill') return []
  return uniqueAvailable(skills).filter(id => !rules[id].manual && !ctx.exclude?.includes(id)
    && (!ctx.slot || ctx.slot === 'skill' || automaticHelper(id, stage, ctx))
    && methodFit(id, stage, ctx.slot, ctx).level === 'strong')
    .sort((a, b) => priority(b, stage, ctx) - priority(a, stage, ctx))
    .slice(0, 3).map(id => ({ id, reason: rules[id].reason }))
}

/** Compact, host-authored metadata only. Never include third-party skill text
 * or suggest delegating tasks inside another worker. */
export function methodHints(skills: Options['skills']): string[] {
  return uniqueAvailable(skills).filter(id => !parentMethod(id) && !rules[id].manual).map(id => {
    const rule = rules[id]
    const steps = [rule.primary?.join('/'), rule.support && 'support ' + rule.support.join('/')].filter(Boolean)
    return [id, steps.join(', '), rule.reason].join(' · ')
  })
}

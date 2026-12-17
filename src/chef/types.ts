import type { SkillChoice } from '../domain/role-attachment.js'
import type { RoleConfig } from '../domain/types.js'

export type Workflow = 'create' | 'feature' | 'bug' | 'optimize' | 'refactor' | 'small' | 'investigate'
export type Field = 'role' | 'skill' | 'helper1' | 'helper2' | 'model' | 'effort'
export type Mode = 'auto' | 'manual' | 'locked'
export interface Choice {
  value: string
  mode: Mode
  why: string
  routeSource?: 'roster' | 'parent' | 'chat' | 'default'
}
export type Kind = 'plan' | 'investigate' | 'build' | 'verify' | 'visual' | 'review'
export interface Layers { grill: boolean; verify: boolean; visual: boolean }
export interface Branch {
  id: string
  kind: Kind
  title: string
  after: string[]
  focus?: string
  check?: string
  choices?: Partial<Record<Field, string>>
}
export interface ChefStep extends Record<Field, Choice> {
  id: string
  title: string
  kind?: Kind
  after?: string[]
  check?: string
  instructions: string
  evidence: string
}
export interface Recipe {
  workflow: Choice
  steps: ChefStep[]
  rationale: string
  layers?: Layers
  recommendedLayers?: Layers
  layersManual?: boolean
  custom?: boolean
  question?: string
  answer?: string
  answerManual?: boolean
}
export interface ChefPlan extends Recipe {
  control?: import('./controls.js').Control
  interview?: import('./controls.js').Interview
  id: string
  revision: number
  sessionId: string
  goal: string
  cwd: string
  updatedAt: number
  runId?: string
  source: 'parent' | 'template'
  issues: string[]
  files?: string[]
}
export interface Options {
  roles: Record<string, RoleConfig>
  skills: SkillChoice[]
  skillsByRole?: Record<string, SkillChoice[]>
  models: string[] // 'provider/model', split on first slash. Empty value = inherit
  efforts: string[]
  parentModel: string
  context: string[] // project cues
}
export interface Proposal {
  timing?: Partial<Pick<import('./controls.js').Schedule,'planMinutes'|'buildMinutes'|'reviewMinutes'>>
  followUps?: import('./controls.js').Decision[]
  project?: string
  graph?: Branch[]
  question?: string
  answer?: string
  layers?: Layers
  workflow?: Workflow
  rationale?: string
  steps?: Record<string, Partial<Record<Field, string>>>
}
export interface Edit { step?: string; field: Field | 'workflow'; mode: Mode; value?: string }
export interface ChefState { plan: ChefPlan | null; options: Options; notices: string[] }
export interface ChefRequest {
  sessionId: string
  action: 'create' | 'edit' | 'refresh' | 'start' | 'discard' | 'evidence' | 'layers' | 'controls' | 'interview'
  control?: import('./controls.js').Control
  decision?: {round:'scope'|'followUps'|'reset'; answers:string[]}
  layers?: Layers
  answer?: string
  resetGraph?: boolean
  autoLayers?: boolean
  goal?: string
  id?: string
  revision?: number
  edits?: Edit[]
  files?: string[]
}
// GET swarmPath('plan')?sessionId=... and POST swarmPath('plan') with ChefRequest.
// Responses are ChefState or {error:string} on HTTP failure. Edit value '' = built-in or none.
// To unlock send mode manual with existing value. Create requires no current draft or a started one.
// POST requires current id & revision except initial create with no existing plan.

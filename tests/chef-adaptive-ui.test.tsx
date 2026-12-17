import { renderToStaticMarkup as render } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PlanEditor } from '../client/ChefOverview.js'
import { DraftPath, draftLayout } from '../client/DraftPath.js'
import { PlanLayers, bareLayers, protectedChecks } from '../client/PlanLayers.js'
import { SkillExplorer } from '../client/SkillGuide.js'
import { EN_DICT, ZH_DICT } from '../client/locale.js'
import { recommend } from '../src/chef/planner.js'
import type { ChefPlan, Options, Proposal } from '../src/chef/types.js'
import { defaultDutyTable } from '../src/domain/duty-table.js'

const options: Options = {
  roles: defaultDutyTable().roles, efforts: ['high'], models: ['local/test'], parentModel: 'local/test',
  context: ['React'], skills: [
    'codebase-design', 'tdd', 'playwright-cli', 'verification-before-completion',
    'frontend-design', 'impeccable', 'web-design-guidelines',
  ].map(name => ({ name, origin: 'b'.repeat(64), source: 'user-dsh' })),
}
const goal = 'Add a mobile layout to export history in the browser.'
const proposal: Proposal = {
  workflow: 'feature',
  graph: [
    { id: 'inspect', kind: 'investigate', title: 'Observe a narrow screen', after: [] },
    { id: 'outline', kind: 'plan', title: 'Choose representative exports', after: [] },
    { id: 'implement', kind: 'build', title: 'Fit entries to available space', after: ['inspect', 'outline'] },
    { id: 'screen', kind: 'visual', title: 'Check tap targets', after: ['implement'], check: 'All controls remain visible at 320px.' },
    { id: 'retry', kind: 'verify', title: 'Verify a second attempt', after: ['implement'] },
    { id: 'signoff', kind: 'review', title: 'Review results', after: ['screen', 'retry'] },
  ],
}
const plan: ChefPlan = {
  ...recommend(goal, options, undefined, proposal), id: 'a', revision: 2, sessionId: 'one', cwd: '/project',
  goal, source: 'parent', updatedAt: 1, issues: [],
}
const noChange = () => {}
const editor = (value: ChefPlan) => render(<PlanEditor plan={value} options={options} busy={null} stale={false} change={noChange} />)
const layers = (value: ChefPlan, dirty = false) => render(<PlanLayers plan={value} change={noChange}
  editAnswer={noChange} answer={dirty ? 'My answer' : value.answer!} dirty={dirty} />)

describe('adaptive draft preview', () => {
  it('keeps multiple roots, fan-out and joins consistent with the actual dependencies', () => {
    const layout = draftLayout(plan.steps)
    expect(layout.nodes.map(node => node.rank)).toEqual([0, 0, 1, 2, 2, 3])
    expect(layout.edges.map(edge => [edge.from, edge.to])).toEqual([
      ['inspect', 'implement'], ['outline', 'implement'], ['implement', 'screen'],
      ['implement', 'retry'], ['screen', 'signoff'], ['retry', 'signoff'],
    ])
    const html = render(<DraftPath steps={plan.steps} show={noChange} />)
    expect(html.match(/<button/g)).toHaveLength(plan.steps.length)
    expect(html).toContain('After 4, 5')
    expect(html).not.toContain('adaptive.kind.')
    expect(editor(plan)).toContain('All controls remain visible at 320px.')
  })
  it('shows a saved scope question apart from the worker steps and requires explicit saves', () => {
    const html = layers(plan)
    expect(html.match(/role="switch" aria-checked="true"/g)).toHaveLength(3)
    expect(html).toContain('maxLength="600"')
    expect(html).toContain(plan.question!)
    expect(html).toContain(plan.answer!)
    expect(html).not.toContain('Save answer')
    const dirty = layers(plan, true)
    expect(dirty).toContain('Save answer')
    expect(dirty).toContain('<fieldset disabled="">')
    expect(dirty).toContain('Save your answer or cancel before starting.')
  })
  it('protects branch overrides and locked workflow dependencies', () => {
    const edited = { ...plan, ...recommend(goal, options, plan, proposal, [{ field: 'skill', step: 'screen', mode: 'locked' }]) }
    expect(protectedChecks(edited, bareLayers).map(step => step.id)).toEqual(['screen'])
    expect(layers(edited)).toMatch(/aria-label="Visual check" disabled=""/)
    expect(layers(edited)).toMatch(/disabled="">Bare bones/)
    expect(layers(edited)).not.toContain('aria-label="Functional check" disabled')
    const locked = { ...plan, workflow: { ...plan.workflow, mode: 'locked' as const } }
    expect(layers(locked)).toContain('aria-label="Functional check" disabled')
    expect(layers(locked)).toContain('aria-label="Visual check" disabled')
    expect(layers(locked)).toContain('Unlock the workflow')
  })
  it('keeps older linear proposals navigable without manufacturing new checks', () => {
    const oldSteps = plan.steps.filter(step => ['outline', 'implement', 'signoff'].includes(step.id))
      .map(step => ({ ...step, id: step.kind!, kind: undefined, after: undefined }))
    const old = { ...plan, layers: undefined, custom: undefined, steps: oldSteps }
    expect(draftLayout(old.steps).nodes.map(node => node.rank)).toEqual([0, 1, 2])
    expect(editor(old)).not.toContain('role="switch"')
  })
  it('keeps approved choices read-only and makes the investigation route explicit', () => {
    const readOnly = { ...plan, ...recommend('Investigation only', options, undefined, { workflow: 'investigate' }), runId: 'r' }
    const html = editor(readOnly)
    expect(html).toContain('without assigning a builder')
    expect(html).not.toContain('data-kind="build"')
    expect(html).not.toContain('Start run')
    expect(html).not.toContain('Save answer')
    expect(html).not.toContain('Bare bones')
  })
})

describe('skill fit in the stage editor and explorer', () => {
  it('uses the kind for custom branch IDs and blocks incompatible primary choices', () => {
    const targeted = render(<SkillExplorer skills={options.skills} plan={plan} initialStep="screen" edit={noChange} close={noChange} />)
    expect(targeted).toContain(EN_DICT['skills.example.visual'])
    expect(targeted).not.toContain('skills.example.screen')
    expect(targeted).toContain('Primary · Strong fit')
    const buildFirst = { ...plan, steps: [plan.steps.find(step => step.id === 'screen')!] }
    const all = render(<SkillExplorer skills={options.skills} plan={buildFirst} edit={noChange} close={noChange} />)
    expect(all).toContain('Primary · Incompatible')
    expect(all).toMatch(/disabled="">Primary unavailable/)
    expect(all).toContain('Supporting · Weak fit')
  })
  it('does not silently assign to a different step when the active branch disappears', () => {
    const html = render(<SkillExplorer skills={options.skills} plan={plan} initialStep="removed" edit={noChange} close={noChange} />)
    expect(html).toContain('Select a step to continue.')
    expect(html).not.toContain('Use as primary')
  })
  it('labels all adaptive stages and fit categories in both supported languages', () => {
    for (const key of Object.keys(EN_DICT).filter(key => key.startsWith('adaptive.'))) expect(ZH_DICT[key]).toMatch(/[\u4e00-\u9fff]/)
  })
})

import {defaults,buildInterview} from '../src/chef/controls.js'
import {runLabel,cause} from '../client/RunControls.js'
import type {BoardTask,BoardRun} from '../client/board-store.js'

it('prevents a launch from the dashboard until the interview is confirmed',()=>{
  const p={...plan,control:defaults,interview:buildInterview(plan,undefined,undefined)}
  const first=editor(p)
  expect(first).toContain('00 · Grill Me')
  expect(first).toContain('Round 1 of 2')
  expect(first).toMatch(/<button[^>]*disabled=""[^>]*>Start run<\/button>/)
  p.interview=buildInterview(p,p,undefined,{round:'scope',answers:['Try keyboard navigation.']})
  expect(editor(p)).toContain('Round 2 of 2')
  p.interview=buildInterview(p,p,undefined,{round:'followUps',answers:p.interview!.followUps.map(q=>q.answer)})
  expect(editor(p)).toContain('Confirmed by you')
  expect(editor(p)).not.toMatch(/<button[^>]*disabled=""[^>]*>Start run<\/button>/)
  expect(editor({...p,control:{...defaults,mode:'autonomous'}})).toContain('Authorize and start')
  const changed=buildInterview(p,p,{followUps:p.interview!.followUps.map(q=>({...q,answer:'New proposal'}))})
  expect(changed?.confirmedAt).toBeUndefined()
  expect(changed?.scope).toBeUndefined()
})
it('distinguishes a timed-out attempt from a review with no timer',()=>{
  const stopped={runId:'id',status:'blocked',acceptanceState:'held',blockedReason:'ATTEMPT_TIME_LIMIT',humanReview:true} as BoardTask
  const run={id:'id',status:'running'} as BoardRun
  const translate=(key:string)=>key
  expect(runLabel(run,[stopped],translate)).toBe('control.paused')
  expect(cause(stopped,translate)).toBe('control.expired')
  expect(runLabel(run,[{...stopped,status:'reviewing',acceptanceState:'pending'}],translate)).toBe('control.awaiting')
})

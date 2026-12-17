import { describe, expect, it } from 'vitest'
import { defaultDutyTable } from '../src/domain/duty-table.js'
import { issues, recommend as plan, bare } from '../src/chef/planner.js'
import type { Edit, Options, Proposal, Recipe } from '../src/chef/types.js'

// Exercise compatibility and per-field locks in the original short workflow.
// Rich graph defaults and nested choices are covered by chef-adaptive.test.ts.
function recommend(...args:Parameters<typeof plan>) { return plan(args[0],args[1],args[2],args[3],args[4],{layers:bare}) }

const goal = 'Retrying a timed-out export sometimes creates two jobs.'
function available(...skills: string[]): Options {
  return {
    roles: defaultDutyTable().roles, parentModel: 'local/general', models: ['local/general', 'remote/vendor/compact'],
    efforts: ['low', 'high'], context: ['Existing project'],
    skills: skills.map((name, index) => ({ name, source: 'user-dsh', origin: index.toString(16).padStart(64, '0') })),
  }
}

describe('Chef workflow selection', () => {
  it.each([
    ['Build a task list app from scratch', 'create', 'startup'],
    ['Create a bug tracker app', 'create', 'startup'],
    ['Add Restore to the archive', 'feature', 'regression'],
    ['Add a retry button to the user profile', 'feature', 'regression'],
    [goal, 'bug', 'baseline'],
    ['Reduce search latency', 'optimize', 'samples'],
    ['Profile the export pipeline', 'optimize', 'samples'],
    ['Refactor ownership of persisted state', 'refactor', 'migrated'],
    ['Fix a typo in the heading', 'small', 'targeted'],
  ])('%s', (request, route, proof) => {
    const options = available()
    const recipe = recommend(request, options)
    expect(recipe.workflow.value).toBe(route)
    expect(recipe.steps.map(s => s.role.value)).toEqual(route === 'small' ? ['builder', 'reviewer'] : ['architect', 'builder', 'reviewer'])
    expect(recipe.steps.at(-2)?.evidence).toContain(proof)
    expect(recipe.steps.every(s => s.title && s.instructions && s.evidence && !s.skill.value)).toBe(true)
    expect(issues(recipe, options)).toEqual([])
  })

  it.each(['create','feature'] as const)('requires public controls and independent persistence evidence for %s', workflow => {
    const steps = recommend('Build a web app with saved progress', available('tdd'), undefined, {workflow}).steps
    for (const step of steps.slice(-2)) {
      expect(step.instructions).toContain('ordinary controls')
      expect(step.instructions).toContain('reload or reopen')
      expect(step.instructions).toContain('without test hooks or injected state')
    }
    expect(steps.at(-1)?.instructions).toContain('Separate checks that used internal helpers')
  })

  it('uses project cues and explicit parent recommendations, keeping the host-defined evidence', () => {
    const options = available('diagnosing-bugs', 'systematic-debugging', 'tdd')
    options.context = ['Empty workspace']
    expect(recommend('Start a task list', options).workflow.value).toBe('create')
    const suggested = recommend('Start a task list', options, undefined, {
      workflow: 'bug', rationale: 'A failing import is already documented.',
      steps: { plan: { skill: 'systematic-debugging' }, build: { effort: 'high', model: 'remote/vendor/compact' } },
    })
    expect(suggested.steps[0].skill.value).toBe('systematic-debugging')
    expect(suggested.steps[1].skill.value).toBe('tdd')
    expect(suggested.steps[1].model.value).toBe('remote/vendor/compact')
    expect(suggested.rationale).toContain('failing import')
    expect(suggested.steps[1].evidence).toContain('baseline')
    expect(issues(suggested, options)).toEqual([])
    const replaced = recommend(goal, options, suggested, { workflow: 'bug', steps: { build: { effort: 'high' } } },
      [{ field: 'workflow', mode: 'manual', value: 'feature' }])
    expect(replaced.steps[1].effort.value).toBe('')
  })

  it('resolves model inheritance before approval and never silently follows a model switch when locked', () => {
    const options = available()
    const request = { steps: { build: { model: '' } } }
    const auto = recommend(goal, options, undefined, request)
    expect(auto.steps[1].model.value).toBe('local/general')
    const locked = recommend(goal, options, auto, request, [{ step: 'build', field: 'model', mode: 'locked', value: '' }])
    options.parentModel = 'remote/vendor/compact'
    const refreshed = recommend(goal, options, locked, request)
    expect(refreshed.steps[0].model.value).toBe('remote/vendor/compact')
    expect(refreshed.steps[1].model.value).toBe('local/general')
    options.parentModel = ''
    const empty = recommend(goal, options, undefined, request)
    expect(issues(empty, options).join(' ')).toContain('available model')
    expect(() => recommend(goal, options, empty, {}, [{ step: 'build', field: 'model', mode: 'locked' }])).toThrow(/model/)
  })

  it('honors Roster defaults without mutating them or the previous recipe', () => {
    const options = available('custom-method')
    Object.assign(options.roles.builder, {
      provider: 'remote', model: 'vendor/compact', reasoningEffort: 'high', skill: options.skills[0],
    })
    const snapshot = structuredClone(options)
    const recipe = recommend(goal, options)
    const baseline = structuredClone(recipe)
    expect(recipe.steps[1].model.value).toBe('remote/vendor/compact')
    expect(recipe.steps[1].effort.value).toBe('high')
    expect(recipe.steps[1].skill.value).toBe('custom-method')
    const adjusted = recommend(goal, options, recipe, {}, [{ step: 'build', field: 'model', mode: 'manual', value: options.parentModel }])
    expect(adjusted.steps[1].effort.value).toBe('')
    expect(options).toEqual(snapshot)
    expect(recipe).toEqual(baseline)
  })

  it('selects helpers only when relevant, without restoring a cleared slot or creating duplicates', () => {
    const options = available('verification-before-completion', 'web-design-guidelines', 'vercel-react-best-practices')
    const request = 'Add an archive button'
    options.context.push('React')
    const initial = recommend(request, options)
    expect(initial.steps[1].helper1.value).toBe('vercel-react-best-practices')
    expect(initial.steps[2].helper1.value).toBe('verification-before-completion')
    expect(initial.steps[2].helper2.value).toBe('web-design-guidelines')
    const changed = recommend(request, options, initial, {}, [
      { step: 'build', field: 'helper1', mode: 'manual', value: '' },
      { step: 'review', field: 'helper1', mode: 'manual', value: 'web-design-guidelines' },
    ])
    expect(changed.steps[1].helper1.value).toBe('')
    expect(changed.steps[1].helper2.value).toBe('')
    expect(changed.steps[2].helper2.value).toBe('')
    expect(issues(changed, options)).toEqual([])
  })
})

describe('Chef recommendations and owner decisions', () => {
  const options = available('diagnosing-bugs', 'systematic-debugging', 'tdd')
  const change = (recipe: Recipe, ...edits: Edit[]) => recommend(goal, options, recipe, undefined, edits)

  it('protects manual and locked choices across route changes and explicit reset', () => {
    const pinned = change(recommend(goal, options),
      { step: 'build', field: 'model', mode: 'locked' },
      { step: 'build', field: 'skill', mode: 'manual', value: '' })
    const proposal: Proposal = { workflow: 'feature', steps: { build: { skill: 'tdd', model: 'remote/vendor/compact' } } }
    const refreshed = recommend(goal, options, pinned, proposal)
    expect(refreshed.workflow.value).toBe('feature')
    expect(refreshed.steps[1].model).toEqual(pinned.steps[1].model)
    expect(refreshed.steps[1].skill.value).toBe('')
    for (const mode of ['auto', 'manual', 'locked'] as const) {
      expect(() => change(refreshed, { step: 'build', field: 'model', mode, value: 'remote/vendor/compact' })).toThrow(/Unlock/)
    }
    const unlocked = recommend(goal, options, refreshed, proposal, [{ step: 'build', field: 'model', mode: 'manual' }])
    expect(unlocked.steps[1].model).toMatchObject({ value: options.parentModel, mode: 'manual' })
    const reset = recommend(goal, options, unlocked, proposal, [{ step: 'build', field: 'model', mode: 'auto' }])
    expect(reset.steps[1].model.value).toBe('remote/vendor/compact')
  })

  it('keeps the workflow lock independent of field locks and blocks removal of owned fields', () => {
    const pinned = change(recommend(goal, options), { field: 'workflow', mode: 'locked' })
    expect(recommend(goal, options, pinned, { workflow: 'small' }).workflow.value).toBe('bug')
    const retained = change(pinned, { field: 'workflow', mode: 'manual' }, { step: 'plan', field: 'skill', mode: 'manual' })
    expect(() => change(retained, { field: 'workflow', mode: 'manual', value: 'small' })).toThrow(/planning step/)
    expect(change(retained, { field: 'workflow', mode: 'manual', value: 'small' },
      { step: 'plan', field: 'skill', mode: 'auto' }).steps.map(s => s.id)).toEqual(['build', 'review'])
  })

  it('retains vanished choices, checks catalog ambiguity and rejects nested dispatch', () => {
    const pinned = change(recommend(goal, options), { step: 'plan', field: 'skill', mode: 'locked' })
    const reduced = available('systematic-debugging', 'code-review', 'tdd', 'tdd')
    const refreshed = recommend(goal, reduced, pinned, { steps: { review: { skill: 'code-review' } } })
    expect(refreshed.steps[0].skill.value).toBe('diagnosing-bugs')
    const errors = issues(refreshed, reduced).join(' ')
    expect(errors).toMatch(/diagnosing-bugs is missing/)
    expect(errors).toMatch(/tdd is missing or ambiguous/)
    expect(errors).toMatch(/delegates work/)
  })

  it('blocks invalid capabilities and duplicate methods before dispatch', () => {
    const recipe = recommend(goal, options, undefined, {
      steps: { build: { role: 'constructor', effort: 'extreme', model: 'other/model', helper1: 'tdd' } },
    })
    expect(issues(recipe, options)).toHaveLength(4)
    const missingParent = { ...options, parentModel: '' }
    expect(issues(recommend(goal, missingParent), missingParent)).toHaveLength(3)
  })

  it('rejects unexpected fields, unsafe records and ambiguous owner edits', () => {
    for (const proposal of [
      { workflow: 'constructor' }, { steps: { fake: {} } }, { steps: { build: { instructions: 'rewrite' } } },
      { steps: { build: { model: { value: 'test', mode: 'locked' } } } }, { rationale: 'x'.repeat(1501) },
      JSON.parse('{"steps":{"__proto__":{}}}'), null,
    ]) expect(() => recommend(goal, options, undefined, proposal)).toThrow()
    const input = recommend(goal, options)
    const one = { step: 'review', field: 'model', mode: 'locked' } as const
    for (const edits of [
      [one, one], [{ ...one, step: 'invalid' }], [{ ...one, field: 'workflow' }],
      [{ ...one, mode: 'owner' }], [{ ...one, value: 7 }], [{ ...one, setBy: 'parent' }],
    ]) expect(() => change(input, ...edits as Edit[])).toThrow()
  })
})

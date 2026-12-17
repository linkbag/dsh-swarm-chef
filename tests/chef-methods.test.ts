import { describe, expect, it } from 'vitest'
import { library } from '../client/skill-library.js'
import { assignment, availability, browseSkills } from '../client/skill-choices.js'
import { leadOnly, methodFit, methodHints, parentMethod, recommendMethods } from '../src/chef/methods.js'
import type { ChefStep, Options } from '../src/chef/types.js'

const installed = (...ids: string[]): Options['skills'] => ids.map(name => ({ name, source: 'user-dsh', origin: 'a'.repeat(64) }))
const all = installed(...library.map(item => item.id))
const web = { goal: 'Build a new web dashboard', workflow: 'create', context: ['Next.js'] }
const ids = (choices: {id:string}[]) => choices.map(s => s.id)
const step: ChefStep = {
  id: 'write_ui', kind: 'build', title: 'Implement', instructions: 'Build', evidence: 'Tests',
  role: { value: 'builder', mode: 'auto', why: '' },
  skill: { value: 'tdd', mode: 'auto', why: '' },
  helper1: { value: '', mode: 'auto', why: '' },
  helper2: { value: '', mode: 'auto', why: '' },
  model: { value: 'local/model', mode: 'auto', why: '' },
  effort: { value: '', mode: 'auto', why: '' },
}

describe('Shared Chef method recommendations', () => {
  it('explains every hand-reviewed library skill without inferring the purpose of custom skills', () => {
    expect(library).toHaveLength(45)
    for (const entry of library) {
      const fit = methodFit(entry.id, 'build')
      expect(fit.level, entry.id).not.toBe('unknown')
      expect(fit.reason.length, entry.id).toBeGreaterThan(20)
    }
    for (const id of ['internal-regression', 'constructor', '__proto__']) expect(methodFit(id, 'plan').level).toBe('unknown')
    expect(recommendMethods('build', installed('internal-regression'))).toEqual([])
    expect(recommendMethods('review', [])).toEqual([])
  })

  it('keeps interviews, dispatch, publication and workspace control outside every worker assignment', () => {
    expect(recommendMethods('grill', installed('brainstorming'))[0].id).toBe('brainstorming')
    expect(recommendMethods('grill', all, { workflow: 'bug' })[0].id).toBe('triage')
    for (const id of [...leadOnly, 'grill-with-docs', 'brainstorming', 'using-git-worktrees', 'pr']) {
      expect(parentMethod(id)).toBe(true)
      expect(availability(id, all)).toBe('parent')
      for (const kind of ['plan', 'investigate', 'build', 'verify', 'visual', 'review']) {
        for (const slot of ['skill', 'helper1', 'helper2']) {
          expect(methodFit(id, kind, slot).level, id).toBe('incompatible')
          expect(recommendMethods(kind, installed(id), { slot })).toEqual([])
        }
      }
    }
  })

  it('offers installed alternatives, independently of registry order and with ambiguous names removed', () => {
    const skills = installed('tdd', 'tdd', 'frontend-design', 'impeccable', 'retro')
    const choices = recommendMethods('build', skills, web)
    expect(ids(choices)).toEqual(['frontend-design', 'impeccable'])
    expect(choices).toEqual(recommendMethods('build', [...skills].reverse(), web))
    expect(choices[0].reason).toMatch(/typography/)
    expect(recommendMethods('build', skills, { ...web, workflow: 'feature' })[0].id).toBe('impeccable')
    expect(recommendMethods('build', all, { ...web, workflow: 'bug' })[0].id).toBe('tdd')
    expect(recommendMethods('build', all, { workflow: 'small' })).toEqual([])
    expect(recommendMethods('build', skills, { ...web, exclude: ids(choices) })).toEqual([])
  })

  it('distinguishes independent browser proof, interface inspection and a code review', () => {
    expect(recommendMethods('verify', all, web)[0].id).toBe('playwright-cli')
    expect(recommendMethods('visual', all, web)[0].id).toBe('impeccable')
    expect(recommendMethods('review', all, web)[0].id).toBe('code-review-and-quality')
    const cli = { goal: 'Add a CLI parser', workflow: 'feature', context: ['Cargo.toml'] }
    expect(recommendMethods('verify', all, cli)).toEqual([])
    expect(methodFit('playwright-cli', 'verify', 'skill', cli)).toMatchObject({ level:'weak', reason: expect.stringMatching(/browser/) })
    expect(methodFit('verification-before-completion', 'verify', 'skill').level).toBe('possible')
    expect(methodFit('verification-before-completion', 'verify', 'helper2').level).toBe('strong')
  })

  it('honors explicit non-web targets in a mixed repository and recognizes investigation requests', () => {
    for (const goal of ['Exercise a terminal CLI', 'Generate an iOS app with React Native', '修改命令行选项']) {
      const ctx = { ...web, goal }
      expect(recommendMethods('verify', all, ctx)).toEqual([])
      expect(recommendMethods('build', all, { ...ctx, slot:'helper1' })).toEqual([])
    }
    expect(recommendMethods('investigate', all, { goal:'Diagnose duplicate imports', workflow:'investigate' })[0].id)
      .toBe('diagnosing-bugs')
  })

  it('adds helpers only to meet a concrete need, never two overlapping investigation procedures', () => {
    const failure = { workflow: 'bug', goal: 'Diagnose an intermittent failure' }
    expect(ids(recommendMethods('investigate', all, failure))).toEqual(['diagnosing-bugs', 'systematic-debugging'])
    expect(recommendMethods('investigate', all, { ...failure, slot: 'helper1', exclude: ['diagnosing-bugs'] })).toEqual([])
    expect(ids(recommendMethods('build', all, { ...web, slot: 'helper2', exclude: ['frontend-design'] })))
      .toEqual(['vercel-react-best-practices', 'tdd'])
    expect(ids(recommendMethods('build', all, { ...web, slot: 'helper2', exclude: ['tdd'], context: ['Vue'] }))).toEqual([])
    expect(ids(recommendMethods('review', all, { ...web, slot: 'helper1' })))
      .toEqual(['verification-before-completion', 'web-design-guidelines'])
    expect(recommendMethods('plan', all, { ...web, slot: 'helper1' })).toEqual([])
  })

  it('uses stage kind for custom steps, preserving legacy choices and respecting locks', () => {
    expect(methodFit('retro', 'build', 'skill')).toMatchObject({ level: 'incompatible', reason: expect.stringMatching(/retrospective/) })
    expect(assignment(step, all, 'skill', 'retro', true)).toBeNull()
    expect(assignment(step, all, 'skill', 'retro')).toEqual({ step:'write_ui', field:'skill', mode:'manual', value:'retro' })
    expect(assignment(step, all, 'helper1', 'retro', true)?.value).toBe('retro')
    expect(assignment(step, installed('local-check'), 'skill', 'local-check', true)?.value).toBe('local-check')
    expect(assignment({ ...step, skill: { ...step.skill, mode: 'locked' } }, all, 'skill', 'frontend-design', true)).toBeNull()
    expect(assignment(step, all, 'helper2', 'tdd', true)).toBeNull()
  })

  it('keeps the guide and server in agreement on primary versus supporting fit', () => {
    expect(browseSkills(all, 'build', '', 'step', '', web)[0].item.id).toBe(recommendMethods('build', all, web)[0].id)
    const guide = (slot?: string) => browseSkills(all, 'build', 'web-design-guidelines', 'step', '', { ...web, slot })
    expect(guide('skill')).toEqual([])
    expect(guide('helper1')[0].fit).toEqual(methodFit('web-design-guidelines', 'build', 'helper1', web))
    expect(guide()[0].relevant).toBe(true)
    expect(guide('helper2')[0].fit.level).toBe('strong')
    expect(browseSkills(all, 'review', 'retro', 'step')).toEqual([])
    expect(browseSkills(all, 'review', 'retro', 'all')[0].fit.level).toBe('weak')
  })

  it('keeps parent hints short and excludes metadata provided by third-party skills', () => {
    const mixed = installed('retro', 'pr', 'code-review', 'skill-creator', 'brainstorming', 'tdd', 'tdd', 'local-custom', 'playwright-cli')
    const hints = methodHints(mixed)
    expect(hints).toHaveLength(1)
    expect(hints[0]).toMatch(/playwright-cli.*verify/)
    expect(JSON.stringify(methodHints(all)).length).toBeLessThan(3000)
  })
})

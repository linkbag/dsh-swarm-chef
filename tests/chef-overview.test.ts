import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PlanEditor } from '../client/ChefOverview.js'
import { SwarmTab } from '../client/SwarmTab.js'
import type { Board, BoardTask } from '../client/board-store.js'
import { EN_DICT, ZH_DICT } from '../client/locale.js'
import { recommend } from '../src/chef/planner.js'
import type { ChefPlan, Options } from '../src/chef/types.js'
import { defaultDutyTable } from '../src/domain/duty-table.js'

const options: Options = {
  context: ['Existing project'], parentModel: 'local/test', models: ['local/test'], efforts: ['low', 'high'],
  roles: defaultDutyTable().roles,
  skills: ['diagnosing-bugs','tdd'].map(name => ({ name, source: 'user-dsh', origin: 'a'.repeat(64) })),
}
const goal = EN_DICT['chef.example.bug']!
const draft: ChefPlan = {
  ...recommend(goal, options, undefined, {}, [{ step: 'build', field: 'skill', mode: 'locked', value: 'tdd' }]),
  id: 'draft-1', revision: 3, cwd: '/project', sessionId: 'chat', updatedAt: Date.now(),
  source: 'parent', issues: [], goal,
}
const renderPlan = (plan: ChefPlan, stale = false, catalog = options) =>
  renderToStaticMarkup(createElement(PlanEditor, { plan, stale, options: catalog, change: () => {}, busy: null }))

describe('Swarm Chef planning surface', () => {
  it('lands on Overview in a conversation, keeping board, flow and roster accessible', () => {
    const html = renderToStaticMarkup(createElement<NonNullable<Parameters<typeof SwarmTab>[0]>>(SwarmTab, { sessionId: 'chat' }))
    expect(html).toMatch(/aria-current="page"[^>]*>Overview/)
    for (const tab of ['Board', 'Flow', 'Roster']) expect(html).toContain('>' + tab + '<')
  })
  it.each(['create', 'bug', 'optimize'])('routes both localized %s examples to their named workflow', route => {
    for (const dict of [EN_DICT, ZH_DICT]) {
      expect(recommend(dict['chef.example.' + route], options).workflow.value).toBe(route)
    }
  })
  it('shows the source, revision, evidence, lock and manual controls on server-provided steps', () => {
    const html = renderPlan(draft)
    expect(html).toContain('Parent proposal · Revision 3')
    expect(html).toContain(draft.steps[0].evidence)
    expect(html).toMatch(/<select [^>]*disabled=""[^>]*aria-label="Primary skill"/)
    expect(html).toContain('>Unlock<')
    expect(html).toContain('>Manual<')
    expect(html).toContain('>Refresh Auto<')
    expect(html).toContain('>Start run<')
    expect(html).not.toContain('a'.repeat(64))
  })
  it('shows missing choices and keeps unresolved, outdated and started plans from launching', () => {
    const html = renderPlan({ ...draft, issues: ['Missing source'] }, false, { ...options, skills: [] })
    expect(html).toContain('tdd · unavailable')
    expect(html).toContain('Missing source')
    expect(html).toMatch(/disabled="">Start run</)
    expect(renderPlan(draft, true)).toMatch(/disabled="">Start run</)
    const frozen = renderPlan({ ...draft, runId: 'started' })
    expect(frozen).toContain('<fieldset disabled="">')
    expect(frozen).not.toContain('Start run')
    expect(frozen).not.toContain('Discard draft')
  })
})

const task: BoardTask = {
  id: 'review', runId: 'r', subject: 'Replay the failure', description: 'Confirm the retry result.',
  status: 'reviewing', acceptanceState: 'pending', reviewGate: 'human', role: 'reviewer', attempts: 1, updatedAt: Date.now(),
  attemptId: 'a', reviewEpisode: 'episode', artifactDigest: 'digest', evidenceOutcomes: [{ command: 'pnpm test', exitCode: 1 }],
}
function overview(selected: BoardTask) {
  const board: Board = {
    service: 'chef', roles: {}, at: Date.now(), seq: 4, version: '0.1.0',
    runs: [
      { id: 'r', status: 'running', title: 'Export fix', spec: goal, taskIds: ['build', 'review'], createdAt: Date.now(), updatedAt: Date.now() },
      { id: 'older', status: 'paused', title: 'Other run', spec: '', taskIds: ['review'], createdAt: Date.now(), updatedAt: Date.now() },
    ],
    tasks: [
      { ...task, id: 'build', subject: 'Build', role: 'builder', status: 'completed', acceptanceState: 'accepted' },
      selected, { ...task, runId: 'older', subject: 'Previous blocker', status: 'blocked' },
    ],
  }
  return renderToStaticMarkup(createElement<NonNullable<Parameters<typeof SwarmTab>[0]>>(SwarmTab, { initialView: 'overview', initialBoard: board, initialSelectedTask: selected }))
}

describe('Swarm Chef live overview', () => {
  it('separates human decisions from active reviews and retains older blockers', () => {
    const html = overview(task)
    expect(html).toContain('Needs attention · 1')
    expect(html).toContain('Approval needed')
    expect(html).toContain('Previous blocker')
    expect(html).toContain('1 of 2 accepted')
    expect(html).toContain('0 active · 1 waiting')
    expect(html).toContain('Review evidence')
    expect(html).toContain('dsh-chef-drawer')
    expect(html).toContain('Exit code 1')
    expect(html).toContain('Request changes')
    const agent = overview({ ...task, reviewGate: 'agent' })
    expect(agent).toContain('1 active · 0 waiting')
    expect(agent).not.toContain('Request changes')
  })
  it('does not offer a verdict on a revoked or incomplete observation', () => {
    for (const patch of [{ reviewEpisode: undefined }, { attemptRevoked: true }, { artifactDigest: undefined }]) {
      const html = overview({ ...task, ...patch })
      expect(html).toContain('Review evidence is incomplete')
      expect(html).toMatch(/disabled="">Approve</)
      expect(html).toMatch(/disabled="">Request changes</)
    }
  })
})

it('counts a closed accepted review and does not present an empty file digest as product evidence', () => {
  const html = overview({ ...task, chef: { planId: 'local-abc', revision: 2 }, status: 'completed',
    attemptRevoked: true, reviewed: true, acceptanceState: 'accepted', artifactState: 'valid', evidenceOutcomes: [] })
  expect(html).toContain('2 of 2 accepted')
  expect(html).toContain('review approved')
  expect(html).not.toContain('attempt invalidated')
  expect(html).not.toContain('Artifact validation')
  expect(html).not.toContain('Artifact digest')
  expect(html).toContain('No automated check results recorded')
})

it('distinguishes interrupted work from rejection and prevents retrying dependent steps', () => {
  const previous: BoardTask = { ...task, chef: { planId: 'test', revision: 1 }, attemptRevoked: true,
    humanReview: false, reviewEpisode: undefined, status: 'failed', interruption: 'TRANSPORT', attempts: 2,
    checkpoint: 'progress: Completed smoke check', requestRetries: 2, agent: { label: 'worker', model: 'pinned-route', effort: 'high' } }
  const html = overview(previous)
  expect(html.match(/Retry interrupted step/g)).toHaveLength(1)
  const drawer = html.slice(html.indexOf('aria-label="Task details"'))
  expect(drawer).toMatch(/Approved model.*pinned-route.*high.*Retry interrupted step.*Confirm the retry result/s)
  expect(drawer).toContain('Model charges may apply')
  expect(html).toContain('Model connection interrupted')
  expect(html).toContain('Completed smoke check')
  expect(html).not.toContain('previous verdict')
  const blocked = overview({ ...previous, status:'blocked', interruption:undefined,
    blockedReason:'upstream task build did not complete',blockedBy:['build'] })
  expect(blocked).toContain('resumes automatically')
  expect(blocked).not.toContain('Retry task')
  expect(blocked).toContain('Needs attention · 1')
})

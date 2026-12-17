import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SkillGuide } from '../client/SkillGuide.js'
import { SwarmSettingsSection } from '../client/SwarmSettingsSection.js'
import { itemOperations, UpdatePanel } from '../client/SkillUpdates.js'
import { EN_DICT, ZH_DICT } from '../client/locale.js'
import { SkillUpdates as UpdateManager } from '../src/updates/manager.js'
import { release } from '../src/updates/release.js'
import type { LocalStatus, UpdateItem, UpdateState } from '../src/updates/types.js'

const commit = 'c'.repeat(40)
const revision = 42
const item: UpdateItem = {
  id: 'tdd', repo: 'mattpocock/skills', status: 'update', commit,
  url: 'https://github.com/mattpocock/skills/blob/' + commit + '/skills/engineering/tdd/SKILL.md',
  auto: false, canAuto: true, canApply: true, canRollback: true,
  changed: ['+ new.md', '- previous.md', '~ SKILL.md'],
}
const readOnly = { ...item, canAuto: false, canApply: false, canRollback: false }
const base: UpdateState = { revision, intervalDays: 7, checking: false, items: [item], notices: [] }
const render = (state: Partial<UpdateState> = {}, error?: string) => renderToStaticMarkup(
  createElement(UpdatePanel, { state: { ...base, ...state }, submit: () => {}, reload: () => {}, error }),
)

describe('skill updates in Swarm Chef', () => {
  it('is discoverable in both the guide and Settings without opening network controls on mount', () => {
    const guide = renderToStaticMarkup(createElement(SkillGuide, { skills: [] }))
    const settings = renderToStaticMarkup(createElement(SwarmSettingsSection))
    expect(guide).toContain('Skill guide · 45')
    expect(settings).not.toContain('Skill guide · 45')
    for (const html of [guide, settings]) {
      expect(html).toContain('aria-expanded="false">Skill updates')
      expect(html).not.toContain('Check now')
    }
  })

  it('uses the saved schedule, distinguishes disabled scheduling and leaves manual checks available', () => {
    const weekly = render()
    expect(weekly).toContain('selected="">Weekly (default)')
    expect(weekly).toContain('Never checked')
    expect(weekly).toContain('opt-in')
    const off = render({ intervalDays: 0, nextCheck: 1728000000 })
    expect(off).toContain('selected="">Off')
    expect(off).toContain('Next check</small><strong>Off')
    expect(off).toContain('class="dsh-chef-btn primary">Check now')
    const custom = render({ intervalDays: 14, lastCheck: Date.now(), nextCheck: Date.now() + 14 * 86400000 })
    expect(custom).toContain('selected="">Custom interval')
    expect(custom).toMatch(/type="number" min="1" max="30".*value="14"/)
    expect(custom).not.toContain('Never checked')
  })

  it('shows the remote revision, paths and separate actions before requesting confirmation', () => {
    const html = render()
    for (const label of ['View source', 'Added', 'new.md', 'Modified', 'SKILL.md', 'Removed', 'previous.md',
      'Update available', '>Update<', 'Restore backup', 'Enable auto-update']) expect(html).toContain(label)
    expect(html).toContain('href="' + item.url + '"')
    expect(html).toContain('rel="noopener noreferrer"')
    expect(html).not.toContain('Confirm update')
    expect(html).not.toContain('Confirm restore')
    expect(html).not.toContain('Confirm auto-update')
    expect(render({ items: [{ ...item, url: 'javascript:alert(1)' }] })).not.toContain('href=')
  })

  it('keeps the stale state readable but disables actions until reload', () => {
    for (const html of [render({}, 'Revision changed'), render({ checking: true })]) {
      expect(html).toContain('>Reload status<')
      expect(html).toContain('disabled="">Update<')
      expect(html).toContain('disabled="">Restore backup<')
      expect(html).toContain('disabled="">Enable auto-update<')
    }
    expect(render({ checking: true })).toContain('Checking GitHub')
    expect(render({}, 'Revision changed')).toContain('Revision changed')
  })

  it('renders each status and preserves local or unavailable copies', () => {
    const statuses: LocalStatus[] = ['current', 'missing', 'update', 'blocked', 'changed', 'reference', 'unknown']
    const html = render({ items: statuses.map(status => ({ ...readOnly, id: status, status })) })
    for (const status of statuses) {
      const key = 'updates.status.' + status
      expect(html).toContain('data-status="' + status + '"')
      expect(html).toContain(EN_DICT[key])
      expect(ZH_DICT[key]).toBeTruthy()
    }
    expect(html).toContain('preserves edits')
    expect(html).not.toContain('>Install<')
    expect(html).not.toContain('>Update<')
    expect(html).not.toContain('Enable auto-update')
  })
})

describe('skill confirmations', () => {
  it.each(['missing', 'update'] as const)('binds %s to the observed state, source revision and host revision only', status => {
    const operations = itemOperations({ ...readOnly, status, canApply: true }, revision)
    expect(operations).toEqual([{
      operation: status === 'missing' ? 'install' : 'update',
      request: { action: 'apply', id: item.id, commit, revision, expected: status },
    }])
  })

  it('keeps enable, disable and restore distinct and requires a pinned commit for opt-in', () => {
    const enable = { ...readOnly, status: 'current' as const, canAuto: true }
    expect(itemOperations(enable, revision)).toEqual([{
      operation: 'enable', request: { action: 'auto', id: item.id, commit, revision, enabled: true },
    }])
    expect(itemOperations({ ...item, commit: undefined, canRollback: false }, revision)).toEqual([])
    const held = { ...readOnly, status: 'changed' as const, auto: true }
    expect(itemOperations(held, revision)).toEqual([{
      operation: 'disable', request: { action: 'auto', id: item.id, revision, enabled: false },
    }])
    expect(render({ items: [held] })).toContain('Turn off auto-update')
    expect(itemOperations({ ...readOnly, canRollback: true }, revision)).toEqual([{
      operation: 'rollback', request: { action: 'rollback', id: item.id, revision },
    }])
  })
})

it('binds real manager responses to UI confirmations, automatic updates and one-step restore offline', async () => {
  const home = mkdtempSync(join(tmpdir(), 'chef-ui-'))
  const path = join(home, 'skills', 'tdd', 'SKILL.md')
  let version = 1
  const content = () => Buffer.from('---\nname: tdd\ndescription: Test fixture\n---\nEdition ' + version)
  const manager = new UpdateManager(join(home, 'state'), () => new Set(), {
    home,
    check: async () => release.map(remote => {
      if (remote.id !== 'tdd') return remote
      const bytes = content()
      const sha = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex')
      const commit = String(version).repeat(40)
      return { ...remote, commit, url: remote.url.replace(remote.commit, commit), files: [{ path: 'SKILL.md', sha, size: bytes.length }] }
    }),
    download: async () => new Map([['SKILL.md', content()]]),
  })
  const action = (state: UpdateState, name: string) => {
    const tdd = state.items.find(entry => entry.id === 'tdd')!
    return itemOperations(tdd, state.revision).find(entry => entry.operation === name)!.request
  }
  try {
    const first = await manager.mutate({ action: 'check', revision: 0 })
    const install = action(first, 'install')
    const installed = await manager.mutate(install)
    expect(readFileSync(path)).toEqual(content())
    expect(render(installed)).toContain('Enable auto-update')
    await expect(manager.mutate(install)).rejects.toThrow()
    const enabled = await manager.mutate(action(installed, 'enable'))
    version = 2
    const checked = await manager.mutate({ action: 'check', revision: enabled.revision })
    expect(readFileSync(path)).toEqual(content())
    expect(render(checked)).toContain('Restore backup')
    const restored = await manager.mutate(action(checked, 'rollback'))
    expect(readFileSync(path, 'utf8')).toContain('Edition 1')
    expect(action(restored, 'update')).toMatchObject({ expected: 'update', commit: '2'.repeat(40) })
    expect(render(restored)).not.toContain('Turn off auto-update')
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
})

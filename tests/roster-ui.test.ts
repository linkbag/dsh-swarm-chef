import { describe, expect, it, vi } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync } from 'node:fs'
import type { Board, BoardRole } from '../client/board-store.js'
import { DutyTableEditor, roleDisplayLabel } from '../client/DutyTableEditor.js'
import { readRoleAttachment, RoleAttachmentField } from '../client/RoleAttachmentField.js'
import { dutyDraft } from '../client/settings-draft.js'
import { ROLE_ATTACHMENT_MAX_BYTES } from '../src/domain/role-attachment.js'
import { EN_DICT, ZH_DICT, initLocale, t, type Translate } from '../client/locale.js'

/** The Chinese role names the operator asked for. */
const ZH_ROLE_NAMES = { architect: '架构设计', builder: '干活出工', reviewer: '测试复查', integrator: '整合收拢' } as const
const BUILTIN_ROLES = ['architect', 'builder', 'reviewer', 'integrator'] as const

const zhTranslate: Translate = (key, vars) => {
  let text = ZH_DICT[key] ?? EN_DICT[key] ?? key
  if (vars !== undefined) {
    for (const [name, value] of Object.entries(vars)) text = text.split(`{${name}}`).join(String(value))
  }
  return text
}

function role(id: string, label: string): BoardRole {
  return { id, label, description: `${label} description`, fallbacks: [] }
}

function board(roles: BoardRole[]): Board {
  return { service: 'chef', version: '0.6.33', seq: 1, at: 2, roles: Object.fromEntries(roles.map((entry) => [entry.id, entry])), runs: [], tasks: [] }
}

describe('roster role names follow the interface language', () => {
  it('ships a translated name for every built-in role in both languages', () => {
    for (const id of BUILTIN_ROLES) {
      expect(EN_DICT[`roster.role.${id}`], id).toBeDefined()
      expect(EN_DICT[`roster.role.${id}`], id).not.toBe('')
      expect(ZH_DICT[`roster.role.${id}`], id).toBe(ZH_ROLE_NAMES[id])
    }
    expect(Object.keys(EN_DICT).sort()).toEqual(Object.keys(ZH_DICT).sort())
  })

  it('localizes a shipped label but never overwrites a customized one', () => {
    expect(roleDisplayLabel(role('architect', 'Architect'), zhTranslate)).toBe('架构设计')
    expect(roleDisplayLabel(role('builder', ''), zhTranslate)).toBe('干活出工')
    expect(roleDisplayLabel(role('reviewer', '首席评审'), zhTranslate)).toBe('首席评审')
    expect(roleDisplayLabel(role('doc-writer', 'Doc writer'), zhTranslate)).toBe('Doc writer')
  })

  it('renders the localized header without rewriting the editable label', () => {
    initLocale({ register: () => () => { }, bind: () => (key: string) => ZH_DICT[key] ?? EN_DICT[key] ?? key })
    const markup = renderToStaticMarkup(createElement(DutyTableEditor, {
      board: board(BUILTIN_ROLES.map((id) => role(id, EN_DICT[`roster.role.${id}`] ?? id))),
      onSaved: () => { },
    }))
    for (const id of BUILTIN_ROLES) {
      expect(markup, id).toContain(ZH_ROLE_NAMES[id])
      expect(markup, id).toContain(`<kbd>${id}</kbd>`)
    }
    // The label input under 人设与描述 still shows the stored configuration value,
    // so saving the roster cannot silently rewrite the shipped English label.
    expect(markup).toContain('value="Architect"')
  })
})

describe('role instruction files', () => {
  it.each(['SKILL.md', 'guide.MD', '检查.markdown', 'notes.skill'])('reads %s as a UTF-8 snapshot', async name => {
    const content = '---\nname: demo\n---\n\n检查 👋\r\n'
    expect(await readRoleAttachment(new File([content], name))).toEqual({ attachment: { name, content } })
  })

  it('checks the name and size before reading and reports invalid or unreadable files', async () => {
    const read = vi.fn<() => Promise<ArrayBuffer>>().mockRejectedValue(new Error('unreadable'))
    const file = { name: 'guide.md', size: 42, arrayBuffer: read }
    expect(await readRoleAttachment({ ...file, name: 'guide.pdf' })).toEqual({ error: 'name' })
    expect(await readRoleAttachment({ ...file, size: ROLE_ATTACHMENT_MAX_BYTES + 1 })).toEqual({ error: 'size' })
    expect(read).not.toHaveBeenCalled()
    expect(await readRoleAttachment(file)).toEqual({ error: 'read' })
    for (const data of ['  ', 'a\0b', new Uint8Array([0xc3, 0x28])]) {
      expect(await readRoleAttachment(new File([data], 'guide.md'))).toEqual({ error: 'text' })
    }
  })

  it('shows the selected installed skill and preserves a missing selection until explicitly cleared', () => {
    const skill = { name: 'tdd', origin: 'a'.repeat(64) }
    const props = { role: { ...role('builder', 'Builder'), skill }, onChange: () => {}, onSkillChange: () => {} }
    const loaded = renderToStaticMarkup(createElement(RoleAttachmentField, { ...props, skills: [{ ...skill, source: 'user-dsh' }] }))
    expect(loaded).toContain(`value="${skill.origin}" selected="">tdd (user-dsh)`)
    const missing = renderToStaticMarkup(createElement(RoleAttachmentField, { ...props, skills: [] }))
    expect(missing).toContain(`value="${skill.origin}" selected="">tdd`)
    expect(missing).toContain(t('roster.skill.missing'))
  })

  it('offers one file per role and previews the saved copy as escaped text only on its own card', () => {
    const custom = { ...role('editor', 'Editor'), attachment: { name: 'notes.md', content: '<b>review</b>' } }
    const live = board([role('builder', 'Builder'), custom])
    live.capabilities = ['role-attachment']
    const draft = dutyDraft(live)
    draft.roles.editor.attachment!.content = 'changed draft'
    expect(custom.attachment.content).toBe('<b>review</b>')
    const markup = renderToStaticMarkup(createElement(DutyTableEditor, { board: live, onSaved: () => {} }))
    expect(markup.match(/type="file"/g)).toHaveLength(2)
    expect(markup).toContain('accept=".md,.markdown,.skill"')
    const [builder, editor] = markup.split('</section>')
    expect(builder).toContain(t('roster.attachment.attach'))
    expect(builder).not.toContain('notes.md')
    expect(editor).toContain('notes.md')
    expect(editor).toContain('&lt;b&gt;review&lt;/b&gt;')
    expect(editor).toContain(t('roster.attachment.replace'))
    expect(editor).toContain(t('roster.attachment.remove'))
  })

  it('keeps old hosts editable without offering an unsupported attachment', () => {
    const live = { ...board([role('builder', 'Builder')]), capabilities: ['run-curation'] }
    const markup = renderToStaticMarkup(createElement(DutyTableEditor, { board: live, onSaved: () => {} }))
    expect(markup).not.toContain('type="file"')
    expect(markup).toContain(t('roster.attachment.unavailable'))
    expect(markup).toContain(t('roster.field.persona'))
  })
})

describe('runtime tuning aligns with the role cards', () => {
  it('gives the runtime section the same inline padding as the roster', () => {
    const css = readFileSync(new URL('../client/swarm.css', import.meta.url), 'utf8')
    const roster = /\.dsh-chef-roster \{[^}]*\}/.exec(css)?.[0] ?? ''
    const runtime = /\.dsh-chef-runtime \{[^}]*\}/.exec(css)?.[0] ?? ''
    expect(roster).toContain('padding: 14px 16px')
    // 16px inline padding = the left border of the role cards in the grid above.
    expect(runtime).toContain('padding: 12px 16px 4px')
  })
})

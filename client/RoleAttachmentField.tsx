import { parentMethod } from '../src/chef/methods'
import { useRef } from 'react'
import {
  isRoleAttachmentName, isRoleAttachmentText, ROLE_ATTACHMENT_EXTENSIONS, ROLE_ATTACHMENT_MAX_BYTES,
  type RoleAttachment, type RoleSkill, type SkillChoice,
} from '../src/domain/role-attachment.js'
import type { BoardRole } from './board-store'
import { useT } from './locale'

export type FileError = 'name' | 'size' | 'text' | 'read'
type AttachmentResult = { attachment: RoleAttachment } | { error: FileError }

/** Read only the selected file. Reject oversized files before allocating a buffer. */
export async function readRoleAttachment(file: Pick<File, 'name' | 'size' | 'arrayBuffer'>): Promise<AttachmentResult> {
  if (!isRoleAttachmentName(file.name)) return { error: 'name' }
  if (file.size > ROLE_ATTACHMENT_MAX_BYTES) return { error: 'size' }
  let bytes: ArrayBuffer
  try { bytes = await file.arrayBuffer() }
  catch { return { error: 'read' } }
  try {
    const content = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    if (!isRoleAttachmentText(content)) return { error: 'text' }
    return { attachment: { name: file.name, content } }
  } catch { return { error: 'text' } }
}

export function RoleAttachmentField({ role, skills, onSkillChange, error, onChange }: {
  role: BoardRole
  skills?: SkillChoice[] | null
  onSkillChange: (skill: RoleSkill | undefined) => void
  error?: FileError
  onChange: (file: File | undefined) => void
}): JSX.Element {
  const t = useT()
  const picker = useRef<HTMLInputElement>(null)
  const limits = { size: ROLE_ATTACHMENT_MAX_BYTES / 1024, extensions: ROLE_ATTACHMENT_EXTENSIONS.join(', ') }
  const action = t(role.attachment === undefined ? 'roster.attachment.attach' : 'roster.attachment.replace')
  const names = new Map<string,number>()
  for (const skill of skills ?? []) names.set(skill.name,(names.get(skill.name) ?? 0)+1)
  if (skills) skills = skills.filter(s => !parentMethod(s.name) && names.get(s.name)===1)
  const selected = role.skill
  const missing = selected !== undefined && !skills?.some(skill => skill.origin === selected.origin && skill.name === selected.name)
  return (
    <div className="dsh-chef-field dsh-chef-attachment">
      <label className="dsh-chef-field">
        <span>{t('roster.field.skill')}</span>
        <select className="dsh-chef-input" value={selected?.origin ?? ''} aria-label={`${t('roster.field.skill')} (${role.id})`}
          disabled={!skills?.length && !selected}
          onChange={event => {
            const choice = skills?.find(item => item.origin === event.target.value)
            onSkillChange(choice && { name: choice.name, origin: choice.origin })
          }}>
          <option value="">{t(skills === undefined ? 'roster.loadingCatalog' : 'roster.skill.none')}</option>
          {missing && <option value={selected.origin}>{selected.name}</option>}
          {skills?.map(skill => <option key={skill.origin} value={skill.origin}>{skill.name} ({skill.source})</option>)}
        </select>
      </label>
      {skills === null && <div role="status">{t('roster.skill.unavailable')}</div>}
      {missing && skills && <div role="alert" className="dsh-chef-action-error">{t('roster.skill.missing')}</div>}
      <div className="dsh-chef-dim">{t('roster.skill.hint')}</div>
      <span>{t('roster.field.attachment')}</span>
      {role.attachment !== undefined && (
        <details>
          <summary><bdi>{role.attachment.name}</bdi></summary>
          <pre>{role.attachment.content}</pre>
        </details>
      )}
      <div>
        <input type="file" hidden ref={picker} accept={ROLE_ATTACHMENT_EXTENSIONS.join(',')} onChange={event => {
          const file = event.currentTarget.files?.[0]
          event.currentTarget.value = '' // Allow reselecting an edited file with the same name.
          if (file !== undefined) onChange(file)
        }} />
        <button type="button" className="dsh-chef-btn" aria-label={`${action} (${role.id})`}
          onClick={() => picker.current?.click()}>{action}</button>
        {role.attachment !== undefined && (
          <button type="button" className="dsh-chef-btn ghost" aria-label={`${t('roster.attachment.remove')} (${role.id})`}
            onClick={() => onChange(undefined)}>{t('roster.attachment.remove')}</button>
        )}
      </div>
      <div className="dsh-chef-dim">{t('roster.attachment.hint', limits)}</div>
      {role.attachment?.name.toLowerCase() === 'skill.md' && <div role="status">{t('roster.attachment.single')}</div>}
      {error !== undefined && <div role="alert" className="dsh-chef-action-error">{t(`roster.attachment.error.${error}`, limits)}</div>}
    </div>
  )
}

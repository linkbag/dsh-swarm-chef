/** A snapshot of one instruction file. Its name is for display only. */
export interface RoleAttachment {
  name: string
  content: string
}

/** A Harness skill pinned to the selected provider and resource base. */
export interface RoleSkill {
  name: string
  origin: string
  /** Approved instructions and companion resources for one run. */
  digest?: string
}

export interface SkillChoice extends RoleSkill {
  source: string
}

export function isSkillName(name: unknown): name is string {
  return typeof name === 'string' && name.length <= 128 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)
}

// Shared by the browser picker and the duty-table reader/writer.
export const ROLE_ATTACHMENT_EXTENSIONS = ['.md', '.markdown', '.skill'] as const
export const ROLE_ATTACHMENT_MAX_BYTES = 32 * 1024

export function isRoleAttachmentName(name: unknown): name is string {
  return typeof name === 'string' && name.length <= 255 && !/[/\\:\x00-\x1f\x7f]/.test(name)
    && ROLE_ATTACHMENT_EXTENSIONS.some(ext => name.toLowerCase().endsWith(ext) && name.slice(0, -ext.length).trim().length > 0)
}

export function isRoleAttachmentText(content: unknown): content is string {
  // Allow tabs and line endings, reject binary controls and unpaired surrogates.
  return typeof content === 'string' && content.length <= ROLE_ATTACHMENT_MAX_BYTES && content.trim().length > 0
    && !/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\ud800-\udfff]/u.test(content)
    && new TextEncoder().encode(content).byteLength <= ROLE_ATTACHMENT_MAX_BYTES
}

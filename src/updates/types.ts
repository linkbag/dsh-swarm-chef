// A reviewed, static mapping in sources.ts is the sole source of download locations.
export interface Source {
  id: string
  repo: string // e.g. mattpocock/skills
  path: string // full path of SKILL.md, or a reference doc
  branch: string
  referenceOnly?: boolean
}
export interface FileRef { path: string; sha: string; size: number } // relative to skill root, Git blob SHA1
export interface Remote {
  id: string
  commit: string // immutable Git revision
  files: FileRef[]
  referenceReason?: string // unsafe, documentation only, or not self-contained
  url: string // GitHub browser URL for this pinned revision
}
export type RemoteResult = Remote | { id: string; error: string }
export interface LocalInfo {
  files: FileRef[] | null // null when missing
  backup: boolean
  problem?: string // unsafe, unsupported, etc
}
export type LocalStatus = 'current' | 'update' | 'changed' | 'missing' | 'reference' | 'unknown' | 'blocked'
export interface UpdateItem {
  id: string
  repo: string
  status: LocalStatus
  url: string
  commit?: string
  auto: boolean
  canAuto: boolean
  canApply: boolean
  canRollback: boolean
  message?: string
  changed: string[] // display paths prefixed + - or ~
  checkedAt?: number
}
export interface UpdateState {
  revision: number
  intervalDays: number // default 7, 0 disables
  lastCheck?: number
  nextCheck?: number
  checking: boolean
  items: UpdateItem[]
  notices: string[]
}
export interface UpdateRequest {
  action: 'check' | 'schedule' | 'auto' | 'apply' | 'rollback'
  revision: number
  id?: string
  intervalDays?: number
  enabled?: boolean
  expected?: 'missing' | 'update'
  commit?: string // required when enabling auto or applying
}

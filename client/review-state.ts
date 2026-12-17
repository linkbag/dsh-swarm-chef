import { fieldText } from './messages'
import type { BoardTask } from './board-store'
import type { Translate } from './locale'

export type ReviewState = 'approved' | 'exhausted' | 'unavailable' | 'skipped' | 'not-requested' | 'invalidated' | 'human-pending' | 'pending' | 'changes-requested' | 'waiting'

/** reviewed means a verdict was recorded, not necessarily an approval. */
export function reviewState(task: BoardTask): ReviewState {
  // Closing a review revokes the old attempt's ability to write. The
  // recorded decision remains authoritative after that fence is set.
  if (task.status === 'completed' && task.acceptanceState === 'accepted' && task.reviewed && !task.reviewUnavailable && !task.reviewExhausted) return 'approved'
  if (task.chef && !task.reviewed && !task.reviewEpisode && !task.reviewFeedback &&
      ['failed', 'blocked', 'retrying'].includes(task.status)) {
    return task.reviewGate === 'human' || task.reviewBy ? 'waiting' : 'not-requested'
  }
  if (task.acceptanceState === 'rejected' && task.reviewFeedback) return 'changes-requested'
  if (task.attemptRevoked === true) return 'invalidated'
  if (task.reviewExhausted === true) return 'exhausted'
  if (task.reviewUnavailable === true) return 'unavailable'
  if (task.status === 'reviewing') return task.humanReview === true || task.reviewGate === 'human' ? 'human-pending' : 'pending'
  if (task.reviewed === true) return task.status === 'completed' ? 'approved' : 'changes-requested'
  if (task.reviewBy === undefined && task.reviewGate !== 'human' && task.humanReview !== true && task.reviewerAgent === undefined) return 'not-requested'
  return task.status === 'completed' ? 'skipped' : 'waiting'
}

export function reviewLabel(task: BoardTask, t: Translate): string {
  if(task.autoAccepted)return t('control.automatic')
  return t(`review.state.${reviewState(task)}`)
}

export function waitingOnDependency(task: BoardTask): boolean {
  return !!task.chef && task.status === 'blocked' && !task.humanReview &&
    !!task.blockedBy?.length && task.blockedReason?.startsWith('upstream task ') === true
}

export function agentIdentity(agent: BoardTask['agent'], fallback: string): string {
  if (agent === undefined) return fallback
  return [agent.label, agent.model === undefined ? undefined : `${agent.provider ?? ''}/${agent.model}`, agent.effort && fieldText(agent.effort)].filter(Boolean).join(' · ')
}

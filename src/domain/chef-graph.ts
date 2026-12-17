import type { Task, TaskSpec } from './types.js'

/** Pre-graph plans used the step kind as their fixed id. */
export const chefKind = (step: TaskSpec) => step.chef && (step.chef.kind ?? step.id)

/** Follow only dependency edges belonging to this run and frozen revision.
 * A human correction replays the writer and every result derived from it.
 * A read-only research plan revisits its investigations instead. */
export function repairPath(review: Task, tasks: ReadonlyMap<string, Task>): Task[] {
  const chef = review.chef
  if (!chef || chefKind(review) !== 'review') return []
  const members = [...tasks.values()].filter(t => t.runId === review.runId && t.chef?.planId === chef.planId && t.chef.revision === chef.revision)
  const index = new Map(members.map(t => [t.id, t]))
  const children = new Map<string, string[]>()
  for (const task of members) {
    for (const dep of task.blockedBy ?? []) {
      if (!children.has(dep)) children.set(dep, [])
      children.get(dep)!.push(task.id)
    }
  }
  const ancestors = new Set(review.blockedBy)
  for (const id of ancestors) for (const dep of index.get(id)?.blockedBy ?? []) ancestors.add(dep)
  const build = members.find(t => ancestors.has(t.id) && chefKind(t) === 'build')
  const roots = build ? [build] : members.filter(t => ancestors.has(t.id) && chefKind(t) === 'investigate')
  const affected = new Set(roots.map(t => t.id))
  for (const id of affected) for (const child of children.get(id) ?? []) affected.add(child)
  return members.filter(t => affected.has(t.id))
}

/** The durable repair event must still name the exact attempts that it saw. */
export function repairMatches(path: Task[], attempts: unknown): boolean {
  if (!path.length || !Array.isArray(attempts) || attempts.length !== path.length) return false
  return path.every((t, i) => t.attemptId && attempts[i]?.id === t.id && attempts[i]?.attemptId === t.attemptId)
}

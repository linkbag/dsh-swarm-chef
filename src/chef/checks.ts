import type { Task, ReviewObservation } from '../domain/types.js'

// A structured worker claim, never an independently executed test. Only the
// first line counts, so quoted reports further down cannot promote a verdict.
export function workerCheck(summary?:string) {
  const header = (summary ?? '').trim().split(/\r?\n/,1)[0]
  const line = /^CHEF_CHECK (PASS|FAIL|UNVERIFIED) \| (.{1,800})$/.exec(header)
  const detail = line?.[2].trim() ?? ''
  const pass = line?.[1] === 'PASS' && detail.length >= 12 &&
    !/^(specific observations|expected and actual|todo\b|n\/a\b)|\b(skipped|unable to|could not|not (?:tested|run|verified)|unverified|simulated|test hook|injected state)\b/i.test(detail) &&
    !(summary ?? '').split(/\r?\n/).slice(1).some(s=>/^CHEF_CHECK /.test(s.trim()))
  return {status:line?.[1] === 'FAIL' ? 'failed' : pass ? 'reported' : 'unverified', detail}
}
export function assertChefChecks(gate: Task, tasks: ReadonlyMap<string,Task>, observed?: ReviewObservation) {
  if (gate.chef?.kind !== 'review') return
  const unresolved = [...tasks.values()].filter(t=>t.runId===gate.runId && t.chef?.check &&
    workerCheck(t.summary).status!=='reported')
  if (unresolved.length && (observed?.confirmChecks!==true || typeof observed.checkNote !== 'string' ||
      !observed.checkNote.trim() || observed.checkNote.length>600)) {
    throw new Error('Required checks failed or lack evidence. Request changes or explicitly record a reason for accepting the exception.')
  }
}

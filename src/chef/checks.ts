import type { Task, ReviewObservation } from '../domain/types.js'

// A clipped report may omit a negative verdict. Use the same persisted
// boundary for live dispatch, recovered files and replay of older summaries.
export const reportLimit = 32768
export function boundedReport(text: string) {
  return text.length > reportLimit ? text.slice(0,reportLimit) + '…' : text
}

export function incompleteReport(text: string) {
  // Legacy recovered reports were clipped without a sentinel at exactly 32 KiB.
  return text.length >= reportLimit ||
    /\b(?:CHEF_CHECK (?:FAIL|UNVERIFIED)|simulated|unverified|blockers?(?=\s*[:：])|blocked by|failed to (?:run|verify)|do not (?:approve|accept)|cannot (?:approve|verify)|could not (?:run|verify)|not (?:verified|tested|run)|(?:checks?|tests?|verification) (?:failed|skipped)|manual review required)\b|存在阻塞|阻塞项[:：]|未验证|未通过|验证失败|测试失败|无法确认|不要批准|未检查|未测试|仅模拟/i.test(text)
}

// A structured worker claim, never an independently executed test. Only the
// first line counts, so quoted reports further down cannot promote a verdict.
// Version 1 is only used to interpret verdicts already persisted by v0.4.3.
export function workerCheck(summary?:string, version: 1 | 2 = 2) {
  const text = (summary ?? '').trim()
  const header = text.split(/\r?\n/,1)[0]
  if (version === 2 && text.length >= reportLimit) return {status:'unverified', detail:''}
  const line = /^CHEF_CHECK (PASS|FAIL|UNVERIFIED) \| (.{1,800})$/.exec(header)
  const detail = line?.[2].trim() ?? ''
  const pass = line?.[1] === 'PASS' && detail.length >= 12 && (version === 1 || !incompleteReport(text)) &&
    !/^(specific observations|expected and actual|todo\b|n\/a\b)|\b(skipped|unable to|could not|not (?:tested|run|verified)|unverified|simulated|test hook|injected state)\b/i.test(detail) &&
    !text.split(/\r?\n/).slice(1).some(s=>/^CHEF_CHECK /.test(s.trim()))
  return {status:line?.[1] === 'FAIL' && (version === 1 || detail) ? 'failed' : pass ? 'reported' : 'unverified', detail}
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

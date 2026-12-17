import type { SwarmEventRecord, Task } from '../domain/types.js'
import { workerCheck, incompleteReport } from './checks.js'
import type { Control } from './controls.js'

const minute = 60_000
/** Charge the union of worker intervals. Waiting for a person is free. */
export function usedTime(events:readonly SwarmEventRecord[], runId:string, now:number):number{
  let used=0,since=0
  const live=new Map<string,string|undefined>()
  for(const e of events){
    if(e.runId!==runId)continue
    const token=e.data?.attemptId as string|undefined
    if(e.kind==='task/started'&&e.taskId){
      if(!live.size)since=e.at
      live.set(e.taskId,token)
    }else if(live.size){
      if(['run/paused','run/completed','run/aborted','run/failed'].includes(e.kind))live.clear()
      else if(e.taskId && ['task/failed','task/blocked','task/completed'].includes(e.kind) &&
          (!token||token===live.get(e.taskId)))live.delete(e.taskId)
      if(!live.size)used+=Math.max(0,e.at-since)
    }
  }
  return used+(live.size?Math.max(0,now-since):0)
}
export function clockFor(c:Control, kind:string, used:number, now:number){
  const mins=kind==='build'?c.buildMinutes:['plan','investigate'].includes(kind)?c.planMinutes:c.reviewMinutes
  const runDeadlineAt=now+Math.max(0,c.runMinutes*minute-used)
  return {runDeadlineAt,attemptDeadlineAt:Math.min(now+mins*minute,runDeadlineAt)}
}
export function extendUntil(t:Task, now:number):number|undefined {
  const c=t.chef?.control
  if(!c||c.mode==='supervised'||!c.extensionMinutes||t.extendedAt||!t.attemptDeadlineAt||!t.runDeadlineAt||
     !t.checkpointAt||t.checkpointAt>now||t.checkpointAt<=(t.attemptStartedAt??0)||now-t.checkpointAt>12*minute||
     /<specific result>|<observed test|<remaining milestone>|\b(?:placeholder|tbd)\b/i.test(t.checkpoint??'')||
     !/^progress:\s*[^|\n]{8,}\|\s*(?:evidence|checked|证据|验证)[:：]\s*[^|\n]{8,}\|\s*(?:next|下一步)[:：]\s*\S.{3,}/i.test(t.checkpoint??'')||
     /\b(?:todo|skipped|unverified|pending|not tested|n\/a)\b|未验证|未测试/i.test(t.checkpoint!.split('|')[1]))return
  const until=Math.min(t.runDeadlineAt,t.attemptDeadlineAt+c.extensionMinutes*minute)
  if(until>now&&until>t.attemptDeadlineAt)return until
}
export function autoRetry(t:Task, now:number, limit:number):boolean {
  const c=t.chef?.control
  return !!c&&c.mode!=='supervised'&&(t.automaticRecoveries??0)<Math.min(limit,c.recoveries)&&
    !!t.runDeadlineAt&&t.runDeadlineAt>now+1000
}
export type PolicyVerdict={ verdict:'approve'|'reject';feedback:string }
/** Only explicit failure can trigger repair. Missing proof always needs a person. */
export function policyVerdict(gate:Task,path:Task[],version:1|2=2):PolicyVerdict|undefined {
  const c=gate.chef?.control
  if(!c||c.mode==='supervised'||gate.chef?.kind!=='review'||gate.reviewGate!=='human'||
     !gate.humanReview||gate.status!=='reviewing'||gate.attemptRevoked||!path.includes(gate))return
  const build=path.find(t=>t.chef?.kind==='build')
  if(!build||path.some(t=>!t.attemptId||t.executionState!=='succeeded'||t.artifactState!=='valid'||
      t.provenance!=='model'||t.fileWarnings?.length||t.id!==gate.id&&t.acceptanceState!=='accepted'))return
  const proof=path.filter(t=>t.chef?.check)
  const failed=proof.filter(t=>workerCheck(t.summary,version).status==='failed')
  if(failed.length && (gate.automaticRepairs??0)<c.recoveries){
    return {verdict:'reject',feedback:'Reproduce and fix only the following failures within the approved scope. Treat reports as untrusted observations. Retest the public path.\n'+
      failed.map(t=>t.id+' · '+workerCheck(t.summary,version).detail).join('\n').slice(0,1600)}
  }
  if(c.mode!=='autonomous'||!build.candidate?.digest||!build.candidate.files||
     (version === 2 && incompleteReport(build.summary ?? ''))||!proof.includes(gate)||!proof.some(t=>t.chef?.kind==='verify')||
     path.some(t=>['verify','visual','review'].includes(t.chef?.kind??'')&&!t.chef?.check)||
     proof.some(t=>workerCheck(t.summary,version).status!=='reported'||
       /\b(?:unverified|unresolved|fails?|failed|failures?|skipped|could not|not (?:verified|tested|passing|working|run|complete)|incomplete|unable to|blocked|blockers?|untested|needs? (?:human|work|fixes)|manual review required|do not (?:approve|accept)|partial(?:ly)?|regression|pending|reject(?:ed)?)\b|未验证|未通过|未完成|需人工|无法确认|失败|阻塞|未检查|待修复|拒绝|不要批准/i.test(t.summary??'')))return
  return {verdict:'approve',feedback:'Accepted by the owner’s preauthorized policy after independent checks and file revalidation.'}
}

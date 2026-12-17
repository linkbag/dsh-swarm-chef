import { planText, instruction } from './workflow-i18n'
import type { BoardTask } from './board-store'
import { workerCheck } from '../src/chef/checks'
import { useT, statusT } from './locale'

export function proofFor(task:BoardTask,tasks:BoardTask[]) {
  const scoped = tasks.filter(t=>t.runId===task.runId)
  const build = scoped.find(t=>t.chef?.kind==='build')
  const checks = scoped.filter(t=>t.chef?.check).map(t=>({ task:t,...workerCheck(t.summary) }))
  return {build,checks,open:checks.filter(c=>c.status!=='reported').length,unbound:!!build && !build.candidate?.digest}
}
export function CheckResults({task,tasks}:{task:BoardTask;tasks:BoardTask[]}) {
  const t=useT()
  if (task.chef?.kind!=='review') return null
  const {checks,build,unbound}=proofFor(task,tasks)
  const candidate = build?.candidate
  const pending=(t:BoardTask)=>!t.summary && !['failed','completed','cancelled'].includes(t.status) && t.executionState!=='succeeded'
  if(!build && !checks.length) return null
  return <section className="dsh-chef-claims">
    <h4>{t('proof.title')}</h4>
    {checks.map(({task:source,status,detail})=>
      <div key={source.id} data-proof={pending(source)?'pending':status}>
        <div><strong>{planText(source.subject)}</strong><b>{pending(source)?statusT(source.status):t('proof.'+status)}</b></div>
        <span>{source.chef?.check && instruction(source.chef.check)}</span>
        {!pending(source) && detail && <p>{detail}</p>}
      </div>)}
    {build && pending(build) && <div data-proof="pending"><div><strong>{t('proof.build')}</strong><b>{statusT(build.status)}</b></div></div>}
    {build && !pending(build) && <div data-proof={unbound?'unverified':'bound'}>
      <div><strong>{t('proof.build')}</strong>
        <b>{unbound ? t('proof.noHash') : candidate?.digest?.slice(0,12)}</b></div>
      {unbound ? <span>{candidate?.reason || t('proof.unbound')}</span>
       : <span>{t(candidate?.scope==='selected'?'proof.selected':'proof.auto',{count:candidate?.files??0})}</span>}
    </div>}
    {!!checks.length && <small>{t('proof.claim')}</small>}
  </section>
}

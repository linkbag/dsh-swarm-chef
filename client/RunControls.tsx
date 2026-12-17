import { message } from './messages'
import { planText, proposalText } from './workflow-i18n'
import { useState } from 'react'
import { defaults, ranges, timeKeys, type Control } from '../src/chef/controls'
import type { ChefPlan, ChefRequest } from '../src/chef/types'
import { useT, statusT, type Translate } from './locale'
import type { BoardRun,BoardTask } from './board-store'

export function ScopeRounds({plan,send,dirty}:{plan:ChefPlan;dirty?:(value:boolean)=>void;send:(d:NonNullable<ChefRequest['decision']>)=>void}){
  const t=useT()
  const interview=plan.interview!
  const scope=interview.scope
  const complete=!!interview.confirmedAt
  const questions=scope?interview.followUps:[{question:plan.question!,answer:plan.answer!}]
  // Store only edits. Locale switches update untouched suggestions and never overwrite user input.
  const [edits,set]=useState<Record<number,string>>({})
  const suggested=questions.map(q=>!scope&&plan.answerManual?q.answer:proposalText(q.answer))
  const answers=suggested.map((answer,i)=>edits[i]??answer)
  return <section className="dsh-chef-round" data-complete={complete}>
    <div className="dsh-chef-line"><strong>00 · {t('control.grill')}</strong>
      <span className="dsh-chef-tag">{complete?t('control.confirmed'):t('control.round',{n:scope?2:1})}</span></div>
    {scope && <div className="dsh-chef-choice"><strong>{proposalText(scope.question)}</strong><p>{scope.answer}</p></div>}
    {!complete && <small>{t(scope?'control.follow':'control.first')}</small>}
    {questions.map((q,i)=><label className="dsh-chef-choice" key={i}><strong>{proposalText(q.question)}</strong>
      {complete?<p>{q.answer}</p>:<textarea maxLength={600} rows={2} value={answers[i]} onChange={e=>{
        const value=e.currentTarget.value.replace(/[\u0000-\u001f\u007f]+/g,' ')
        const next={...edits,[i]:value}
        if(value===suggested[i])delete next[i]
        set(next)
        dirty?.(Object.keys(next).length>0)
      }}/>}</label>)}
    {!plan.runId&&<div className="dsh-chef-line">
      {!complete&&Object.keys(edits).length>0&&<button className="dsh-chef-btn ghost" type="button" onClick={()=>{set({});dirty?.(false)}}>{t('chef.cancel')}</button>}
      {scope?<button className="dsh-chef-btn ghost" type="button" onClick={()=>send({round:'reset',answers:[]})}>{t('control.reopen')}</button>:<small>{t('control.suggest')}</small>}
      {!complete&&<button type="button" className="dsh-chef-btn primary" disabled={!answers.every(a=>a.trim())}
        onClick={()=>send({round:scope?'followUps':'scope',answers})}>{t(scope?'control.confirm':'control.next')} →</button>}
    </div>}
  </section>
}

export function RunControls({control,edit,save,value}:{control:Control;edit:(value?:Control)=>void;save:()=>void;value?:Control}){
  const t=useT(), c=value??control
  const patch=(next:Partial<Control>)=>edit({...c,...next})
  const valid=timeKeys.every(k=>Number.isInteger(c[k])&&c[k]>=ranges[k][0]&&c[k]<=ranges[k][1])
  return <section className="dsh-chef-controls">
    <div className="dsh-chef-line"><strong>{t('control.autonomy')}</strong>
      <span className="dsh-chef-tag">{t('control.total',{n:c.runMinutes})}</span></div>
    <div className="dsh-chef-autonomy" role="group" aria-label={t('control.autonomy')}>
      {(['supervised','balanced','autonomous'] as const).map(mode=>
        <button type="button" key={mode} aria-pressed={c.mode===mode} onClick={()=>patch({mode})}>{t('control.'+mode)}</button>)}
    </div>
    <p>{t('control.'+c.mode+'Help')}</p>
    {c.mode!=='supervised' && <small>{t('control.guard',{n:c.recoveries,m:c.extensionMinutes})}</small>}
    <details><summary>{t('control.budgets')} · {c.planMinutes} / {c.buildMinutes} / {c.reviewMinutes} {t('control.min')}</summary>
      <small>{t('control.locks')}</small>
      <div className="dsh-chef-timers">{timeKeys.map(k=>{
        const locked=c.locked.includes(k)
        return <div key={k}><label>{t('control.'+k)}
          <input type="number" min={ranges[k][0]} max={ranges[k][1]} step="1" disabled={locked || c.mode==='supervised' && (k==='recoveries' || k==='extensionMinutes')}
            value={Number.isNaN(c[k])?'':c[k]} onChange={e=>patch({[k]:e.currentTarget.valueAsNumber})}/>
        </label>
        <button type="button" className="dsh-chef-btn ghost" aria-pressed={locked} aria-label={t('control.'+k)+' · '+t(locked?'control.unlock':'control.lock')}
          onClick={()=>patch({locked:locked?c.locked.filter(x=>x!==k):[...c.locked,k]})}>{t(locked?'control.unlock':'control.lock')}</button></div>
      })}</div>
      <label>{t('control.project')}<input type="text" value={c.project} maxLength={240} placeholder={t('control.cwd')} onChange={e=>patch({project:e.target.value})}/></label>
      <small>{t('control.projectHelp')}</small>
      <button type="button" className="dsh-chef-btn ghost" onClick={()=>patch(Object.fromEntries(timeKeys.filter(k=>!c.locked.includes(k)).map(k=>[k,defaults[k]])))}>{t('control.defaults')}</button>
    </details>
    {value&&<div className="dsh-chef-line"><small>{t(valid?'control.unsaved':'control.range')}</small><div className="dsh-chef-buttons">
      <button type="button" className="dsh-chef-btn ghost" onClick={()=>edit()}>{t('chef.cancel')}</button>
      <button type="button" className="dsh-chef-btn primary" disabled={!valid} onClick={save}>{t('control.save')}</button></div></div>}
  </section>
}

export function held(t:BoardTask){return t.acceptanceState==='held'&&t.status==='blocked'}
export function cause(task:BoardTask,t:Translate){
  const reason=task.blockedReason??task.lastNote??''
  return /RUN_TIME_LIMIT/.test(reason)?t('control.runExpired'):/ATTEMPT_TIME_LIMIT/.test(reason)?t('control.expired'):message(reason)
}
export function runLabel(run:BoardRun,tasks:BoardTask[],t:Translate){
  if(run.status==='running'){
    const group=tasks.filter(task=>task.runId===run.id)
    if(!group.some(task=>['running','dispatching','retrying'].includes(task.status))){
      if(group.some(held))return t('control.paused')
      if(group.some(task=>task.status==='reviewing'&&task.humanReview))return t('control.awaiting')
    }
  }
  return statusT(run.status)
}
export const stepName=(task:BoardTask,ids?:string[])=>{
  const index=ids?.indexOf(task.id)??-1
  return (index>=0?String(index+1).padStart(2,'0')+' · ':'')+planText(task.subject)
}
export function ClockLine({task}:{task:BoardTask}){
  const t=useT()
  if(!task.attemptDeadlineAt||task.status!=='running')return null
  const mins=Math.max(0,Math.ceil((task.attemptDeadlineAt-Date.now())/60000))
  return <small className="dsh-chef-clock" data-urgent={mins<=5}>
    {t('control.clock',{n:task.attempts,m:mins})}
    {!!task.extendedAt&&' · '+t('control.extended')}
    {!!task.checkpointAt&&' · '+t('control.noteAge',{n:Math.max(0,Math.floor((Date.now()-task.checkpointAt)/60000))})}
    {!!task.requestSince&&' · '+(Date.now()-task.requestSince<60000?t('control.requestNow'):t('control.requestAge',{n:Math.floor((Date.now()-task.requestSince)/60000)}))}
  </small>
}
export function shortNote(note:string){
  const text=note.replace(/^(progress|blocker):\s*/i,'')
  if(text.length<=220)return text
  const last=text.search(/\b(?:verified|evidence|checked|next):|(?:下一步|证据)[:：]/i)
  return last>=0?(text.slice(0,Math.min(last,78))+(last>78?'… ':'')+text.slice(last,last+158)+(text.length>last+158?'…':'')):text.slice(0,210)+'…'
}

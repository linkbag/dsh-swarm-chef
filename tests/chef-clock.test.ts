import {describe,it,expect} from 'vitest'
import type {Task,SwarmEventRecord} from '../src/domain/types.js'
import {defaults,assertControl,proposeControl} from '../src/chef/controls.js'
import {autoRetry,clockFor,extendUntil,usedTime} from '../src/chef/execution.js'

const m=60_000
describe('stage and run limits',()=>{
  it('uses the union of worker intervals, excluding operator wait, other runs and late attempts',()=>{
    const events:SwarmEventRecord[]=[]
    const log=(at:number,kind:string,taskId:string,attemptId='current',runId='run')=>
      events.push({kind,at:at*m,taskId,runId,seq:events.length+1,data:{attemptId}})
    log(1,'task/started','plan')
    log(2,'task/started','research')
    log(3,'task/completed','plan')
    log(4,'task/failed','research','old')
    log(6,'task/completed','research')
    log(10,'task/started','other','current','different')
    log(90,'task/started','build')
    log(94,'task/blocked','build')
    log(100,'task/started','review')
    expect(usedTime(events,'run',102*m)).toBe(11*m)
    log(105,'task/completed','review')
    log(105,'task/review-started','review')
    expect(usedTime(events,'run',10000*m)).toBe(14*m)
    expect(clockFor(defaults,'review',354*m,10000*m).attemptDeadlineAt).toBe(10006*m)
    expect(clockFor(defaults,'build',360*m,10000*m).attemptDeadlineAt).toBe(10000*m)
  })
  it('adapts each stage but preserves locks and never grants a new mode',()=>{
    const c=proposeControl({...defaults,locked:['buildMinutes']},{timing:{buildMinutes:222,reviewMinutes:55}})
    expect(c.buildMinutes).toBe(90)
    expect(c.reviewMinutes).toBe(55)
    expect(c.mode).toBe('balanced')
    for(const k of ['plan','investigate','build','verify','visual','review']){
      expect(clockFor(defaults,k,0,0).attemptDeadlineAt).toBe((k==='build'?90:['plan','investigate'].includes(k)?30:45)*m)
    }
    for(const x of [{mode:'silent'},{project:'../outside'},{buildMinutes:NaN},{recoveries:-1},{runMinutes:0},{locked:['bad']},{policies:true}])
      expect(()=>assertControl({...defaults,...x})).toThrow()
  })
  const active={attemptStartedAt:m,checkpointAt:89*m,attemptDeadlineAt:91*m,runDeadlineAt:101*m,
    checkpoint:'progress: Restored shadows | Evidence: Ran the 12 lighting checks successfully | Next: inspect foliage',
    chef:{control:defaults}} as Task
  it('allows one recent evidence-backed extension without crossing the active-work ceiling',()=>{
    expect(extendUntil(active,91*m)).toBe(101*m)
    expect(extendUntil({...active,runDeadlineAt:360*m},91*m)).toBe(121*m)
    for(const overrides of [{checkpointAt:65*m},{checkpoint:'progress: still working'},
      {checkpoint:'progress: <specific result> | Evidence: <observed test and result or artifact> | Next: <remaining milestone>'},
      {checkpoint:active.checkpoint!.replace('Ran the','skipped')},{checkpointAt:93*m},{extendedAt:91*m},{runDeadlineAt:91*m}])
      expect(extendUntil({...active,...overrides},91*m)).toBeUndefined()
  })
  it('honors both recovery ceilings and the manual-only choice',()=>{
    expect(autoRetry(active,91*m,2)).toBe(true)
    expect(autoRetry({...active,automaticRecoveries:2},91*m,4)).toBe(false)
    expect(autoRetry(active,91*m,0)).toBe(false)
    expect(autoRetry(active,101*m,4)).toBe(false)
    const supervised={...active,chef:{...active.chef!,control:{...defaults,mode:'supervised' as const}}}
    expect(autoRetry(supervised,91*m,2)).toBe(false)
    expect(extendUntil(supervised,91*m)).toBeUndefined()
  })
})

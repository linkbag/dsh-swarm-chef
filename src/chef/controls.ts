import { assertAllowedKeys, isPlainRecord } from '../domain/limits.js'
import { checks, visualCheck } from './graph.js'
import type { ChefPlan, Proposal, Workflow } from './types.js'

export const ranges = {
  planMinutes: [1,240], buildMinutes: [1,480], reviewMinutes: [1,240],
  extensionMinutes: [0,90], recoveries: [0,4], runMinutes: [5,1440],
} as const
export type TimerKey = keyof typeof ranges
export const timeKeys = Object.keys(ranges) as TimerKey[]
export type Schedule = Record<TimerKey,number>
export type Control = Schedule & { mode:'supervised'|'balanced'|'autonomous'; project:string; locked:TimerKey[] }
export const defaults: Control = {mode:'balanced',planMinutes:30,buildMinutes:90,reviewMinutes:45,extensionMinutes:30,recoveries:2,runMinutes:360,project:'',locked:[]}
export const suggestedKeys = ['planMinutes','buildMinutes','reviewMinutes'] as const
export function checkSchedule(value: unknown, parent=false) {
  if (!isPlainRecord(value)) throw new Error('Invalid execution limits.')
  assertAllowedKeys(value, parent ? suggestedKeys : [...timeKeys,'mode','project','locked'], 'Execution settings')
  for(const key of timeKeys){
    if(parent && value[key]===undefined)continue
    const n=value[key], [min,max]=ranges[key]
    if(typeof n!=='number'||!Number.isSafeInteger(n)||n<min||n>max)throw new Error(key+' must be an integer between '+min+' and '+max+'.')
  }
}
export function checkProject(value:unknown): asserts value is string {
  if(typeof value!=='string'||value.length>240||/[\x00-\x1f\x7f\\:]/.test(value)||
    (value!==''&&value.split('/').some(x=>!x.trim()||x.trim()!==x||x.startsWith('.')||/^(?:node_modules|vendor)$/i.test(x))))
    throw new Error('Choose a relative project directory inside this workspace, or leave it blank.')
}
export function assertControl(c:unknown): asserts c is Control {
  checkSchedule(c)
  if(!isPlainRecord(c)||!['supervised','balanced','autonomous'].includes(String(c.mode))||typeof c.mode!=='string'||
    !Array.isArray(c.locked)||new Set(c.locked).size!==c.locked.length||c.locked.some(k=>!timeKeys.includes(k)))throw new Error('Invalid autonomy or locks.')
  checkProject(c.project)
}
export function proposeControl(old:Control|undefined,proposal?:Proposal): Control {
  const c=structuredClone(old??defaults)
  if(!old && proposal?.project)c.project=proposal.project
  for(const k of suggestedKeys) if(!c.locked.includes(k)&&proposal?.timing?.[k]!==undefined)c[k]=proposal.timing[k]!
  assertControl(c)
  return c
}
export interface Decision { question:string; answer:string }
export type Interview={ scope?:Decision; followUps:Decision[]; suggestions?:Decision[]; confirmedAt?:number }
export function validDecision(q:unknown): asserts q is Decision {
  if(!isPlainRecord(q))throw new Error('Invalid Grill Me question.')
  assertAllowedKeys(q,['question','answer'],'Grill Me')
  for(const [v,limit] of [[q.question,300],[q.answer,600]] as const)
    if(typeof v!=='string'||!v.trim()||v.length>limit||/[\x00-\x1f\x7f]/.test(v))throw new Error('Supply a question and a short answer.')
}
export function interviewQuestions(plan:ChefPlan,p?:Proposal):Decision[] {
  if(p?.followUps?.length)return p.followUps
  const inspect=plan.workflow.value==='investigate'
  const zh=/[\u4e00-\u9fff]/.test(plan.goal)
  return [
    {question:zh?'哪些边界不能越过？':'Which boundaries must the team preserve?',
      answer:inspect?(zh?'只读调查，不改动工程。':'Read-only investigation. Leave all project files unchanged.'):
        zh?'只修改本次目标涉及的文件，保留已有数据与无关功能。':'Preserve existing data and unrelated behavior. Limit changes to the agreed project.'},
    {question:zh?'怎样才算完成？需要什么证据？':'What evidence would convince you it works?',
      answer:zh?(inspect?'提供可复核的证据，说明不确定性和下一步。':'从干净环境复现核心流程，记录预期与实际结果及失败场景。'+(plan.layers?.visual?'检查实机截图、可读性与遮挡。':'')):
          checks[plan.workflow.value as Workflow]+(plan.layers?.visual?' '+visualCheck:'')},
  ]
}
export const scopeReady=(plan:ChefPlan)=>!plan.layers?.grill||!!(plan.interview?.scope && plan.interview.confirmedAt && plan.interview.followUps.length)
export function buildInterview(plan:ChefPlan,prior:ChefPlan|undefined,proposal:Proposal|undefined,command?:{round:'scope'|'followUps'|'reset';answers:string[]}):Interview|undefined {
  if(!plan.layers?.grill){
    if(command)throw new Error('Enable Grill Me before answering.')
    return
  }
  const questions=interviewQuestions(plan,proposal)
  const current=prior?.interview
  const definition=(p:ChefPlan)=>p.steps.map(x=>[x.id,x.title,x.kind,x.instructions,x.check,x.evidence,x.after])
  const valid=prior?.layers?.grill&&prior.workflow.value===plan.workflow.value&&prior.question===plan.question&&
    prior.answer===plan.answer&&prior.goal===plan.goal&&prior.cwd===plan.cwd&&prior.control?.project===plan.control?.project&&
    JSON.stringify(prior.files ?? [])===JSON.stringify(plan.files ?? [])&&
    prior.layers.visual===plan.layers.visual&&prior.layers.verify===plan.layers.verify&&
    JSON.stringify(definition(prior))===JSON.stringify(definition(plan))&&
    JSON.stringify(current?.suggestions??current?.followUps)===JSON.stringify(questions)
  const blank={followUps:questions}
  if(!command)return valid&&current ? current : blank
  const {round,answers}=command
  if(round==='reset'&&answers.length===0)return blank
  if(round==='scope'&&answers.length===1){
    const scope={question:plan.question!,answer:answers[0].trim()}
    validDecision(scope)
    return {scope,followUps:questions}
  }
  if(round!=='followUps'||!valid||!current?.scope||current.confirmedAt||!answers.length||answers.length!==questions.length)throw new Error('Confirm the current scope first, then its follow-up decisions.')
  return {scope:current.scope,suggestions:questions,followUps:questions.map((q,i)=>{
    const d={question:q.question,answer:answers[i].trim()}
    validDecision(d)
    return d
  }),confirmedAt:Date.now()}
}

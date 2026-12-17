import { renderToStaticMarkup as render } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'
import { recommend, issues, bare } from '../src/chef/planner.js'
import { routeSource } from '../src/chef/routing.js'
import { defaultDutyTable } from '../src/domain/duty-table.js'
import type { ChefPlan, Options, Proposal } from '../src/chef/types.js'
import { ModelSummary, StepModel, WorkerModel } from '../client/ModelRoutes.js'
import { proposalMessage } from '../client/messages.js'
import { setLanguage } from '../client/locale.js'

const goal='Build a browser-based campus navigation app.'
const flash='official/flash', pro='official/pro'
function roster():Options {
  const roles=defaultDutyTable().roles
  for(const role of Object.values(roles))Object.assign(role,{provider:'official',model:'flash',reasoningEffort:'max'})
  return { roles,models:[flash,pro],parentModel:pro,efforts:['high','max','low'],context:[],skills:[] }
}
const contrary={model:pro,effort:'high'}
const graph:Proposal={workflow:'create',graph:[
  {id:'plan',kind:'plan',after:[],title:'Choose a route',choices:contrary},
  {id:'survey',kind:'investigate',after:[],title:'Study landmarks',choices:{model:flash,effort:'high',role:'architect'}},
  {id:'build',kind:'build',after:['plan','survey'],title:'Build the app',choices:{...contrary,effort:'max'}},
  {id:'verify',kind:'verify',after:['build'],title:'Exercise movement',choices:contrary},
  {id:'visual',kind:'visual',after:['build'],title:'Verify appearance',choices:{...contrary,effort:'max'}},
  {id:'review',kind:'review',after:['verify','visual'],title:'Review the result',choices:contrary},
]}
afterEach(()=>setLanguage('auto'))

describe('Worker selection respects Roster',()=>{
  it('keeps all six parallel workflow routes and efforts on Roster across refreshes and a parent model switch',()=>{
    const options=roster()
    const untouched=structuredClone(graph)
    const first=recommend(goal,options,undefined,graph)
    expect(first.steps).toHaveLength(6)
    options.parentModel=flash
    for(const result of [first,recommend(goal,options,first,graph)]){
      expect(issues(result,options)).toEqual([])
      for(const step of result.steps){
        expect(step.model).toMatchObject({mode:'auto',value:flash,routeSource:'roster'})
        expect(step.effort).toMatchObject({mode:'auto',value:'max',routeSource:'roster'})
      }
    }
    expect(graph).toEqual(untouched)
  })

  it('enforces the chosen role after an edit and ignores an empty or invalid parent route on a pinned role',()=>{
    const options=roster()
    Object.assign(options.roles.integrator,{model:'pro',reasoningEffort:'low'})
    const proposal={steps:{plan:{model:'',effort:'high'},build:{model:'invalid/route',effort:'invalid'}}}
    const first=recommend(goal,options,undefined,proposal,[],{layers:bare})
    expect(issues(first,options)).toEqual([])
    expect(first.steps.every(s=>s.model.value===flash && s.effort.value==='max')).toBe(true)
    const next=recommend(goal,options,first,proposal,[{step:'build',field:'role',mode:'manual',value:'integrator'}])
    expect(next.steps[1].model.value).toBe(pro)
    expect(next.steps[1].effort.value).toBe('low')
    options.models=[flash]
    expect(issues(next,options).join(' ')).toContain('Select an available model')
  })

  it('preserves owner model and effort choices over later parent proposals until explicitly reset',()=>{
    const options=roster()
    const first=recommend(goal,options,undefined,graph)
    const changed=recommend(goal,options,first,graph,[
      {step:'build',field:'model',mode:'locked',value:pro},
      {step:'build',field:'effort',mode:'manual',value:'low'},
    ])
    const next=recommend(goal,options,changed,graph)
    expect(next.steps[2].model).toMatchObject({mode:'locked',value:pro})
    expect(next.steps[2].effort).toMatchObject({mode:'manual',value:'low'})
    expect(issues(next,options)).toEqual([])
    expect(()=>recommend(goal,options,next,graph,[{step:'build',field:'model',mode:'auto'}])).toThrow(/Unlock/)
    const unlocked=recommend(goal,options,next,graph,[{step:'build',field:'model',mode:'manual'}])
    const reset=recommend(goal,options,unlocked,graph,[{step:'build',field:'model',mode:'auto'},{step:'build',field:'effort',mode:'auto'}])
    expect(reset.steps[2]).toMatchObject({model:{value:flash},effort:{value:'max'}})
  })

  it('lets the parent fill missing defaults without transferring an effort between two different models',()=>{
    const options=roster()
    delete options.roles.architect.reasoningEffort
    delete options.roles.builder.provider
    delete options.roles.builder.model
    options.roles.reviewer=defaultDutyTable().roles.reviewer
    const result=recommend(goal,options,undefined,graph)
    expect(result.steps[0].effort).toMatchObject({value:'',routeSource:'default'})
    expect(result.steps[1].effort).toMatchObject({value:'high',routeSource:'parent'})
    expect(result.steps[2].model).toMatchObject({value:pro,routeSource:'parent'})
    expect(result.steps[2].effort).toMatchObject({value:'max',routeSource:'roster'})
    expect(result.steps[3].effort).toMatchObject({value:'high',routeSource:'parent'})
    const updated=recommend(goal,options,result,graph,[{step:'verify',field:'model',mode:'manual',value:flash}])
    expect(updated.steps[3].effort.value).toBe('')
  })

  it('shows routes in both languages and explains old approvals from their saved reason, independent of today’s Roster',()=>{
    const options=roster()
    const plan:ChefPlan={...recommend(goal,options,undefined,graph),revision:1,id:'p',sessionId:'s',cwd:'/project',source:'parent',goal,updatedAt:0,issues:[]}
    const summary=()=>render(<ModelSummary plan={plan} options={options}/>)
    expect(summary()).toContain('6 steps')
    const old=plan.steps[0]
    old.model={mode:'auto',value:pro,why:'Recommended by the parent agent.'}
    expect(routeSource(old.model)).toBe('parent')
    expect(summary()).toContain('Review steps 01')
    expect(render(<StepModel step={old}/>)).toContain('Parent suggestion')
    plan.runId='legacy'
    expect(summary()).not.toContain('Review steps')
    expect(summary()).toContain('Approved worker models')
    setLanguage('zh')
    expect(summary()).toContain('已批准的执行模型')
    expect(render(<StepModel step={old}/>)).toContain('主智能体建议')
    expect(render(<WorkerModel agent={{label:'worker',provider:'official',model:'flash',effort:'max'}}/>)).toContain('official/flash')
    expect(proposalMessage('Draft 1 · create · demo\nModel source: Roster · Effort: max · Effort source: Roster')).toContain('模型来源 · 分工表 · 推理强度 · 最高')
  })
})

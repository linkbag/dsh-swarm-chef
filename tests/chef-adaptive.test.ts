import { describe, expect, it } from 'vitest'
import { recommend, bare, issues } from '../src/chef/planner.js'
import { catalogForRole } from '../src/chef/methods.js'
import { validateGraph } from '../src/chef/graph.js'
import { workerCheck } from '../src/chef/checks.js'
import { defaultDutyTable } from '../src/domain/duty-table.js'
import type { Options, Branch } from '../src/chef/types.js'

const options:Options = {roles:defaultDutyTable().roles,models:['p/m'],parentModel:'p/m',efforts:[],context:['Existing project'],skills:[]}
it('preserves historical verdicts while applying current rules to new evidence',()=>{
  const report='CHEF_CHECK PASS | Reopened after saving the item.\nDo not approve.'
  expect(workerCheck(report,1).status).toBe('reported')
  expect(workerCheck(report).status).toBe('unverified')
})
it('distinguishes an empty preset from a role name inherited from Object',()=>{
  const local:Options['skills']=[]
  const view={...options,skillsByRole:{builder:local}}
  expect(catalogForRole(view,'builder')).toBe(local)
  expect(catalogForRole(view,'toString')).toBe(options.skills)
})
const graph:Branch[] = [
  {id:'caller',kind:'investigate',after:[],title:'Trace callers'},
  {id:'design',kind:'plan',after:[],title:'Sketch interactions'},
  {id:'write',kind:'build',after:['caller','design'],title:'Implement'},
  {id:'journal',kind:'verify',after:['write'],title:'Check journal',check:'Keep the first stamp.'},
  {id:'camera',kind:'visual',after:['write'],title:'Inspect camera'},
  {id:'join',kind:'review',after:['journal','camera'],title:'Review all evidence'},
]
const original={graph,question:'Which map?',answer:'Campus tour'}
const goal='Create a new navigation game'
describe('Adaptive defaults and owner authority',()=>{
  it.each(['small','investigate'] as const)('supports an optional planning branch for %s', workflow=>{
    const proposal: Branch[]=[
      {id:'scope',kind:'plan',title:'Plan the checks',after:[]},
      {id:'work',kind:workflow==='small'?'build':'investigate',title:'Do the work',after:['scope']},
      {id:'decision',kind:'review',title:'Compare the result',after:['work']},
    ]
    const recipe=recommend('Inspect the log',options,undefined,{workflow,graph:proposal})
    expect(recipe.steps[0].instructions).toBeTruthy()
    expect(issues(recipe,options)).toEqual([])
  })
  it.each(['skill','helper1','helper2'])('rejects parent-only grilling in worker slot %s',field=>{
    const catalog={...options,skills:[{name:'grilling',source:'user-dsh',origin:'g'}]} as Options
    const recipe=recommend(goal,catalog,undefined,{steps:{build:{[field]:'grilling'}}})
    expect(issues(recipe,catalog).join(' ')).toContain('grilling')
  })
  it('fans out both functional and visual checks, joining at the human gate',()=>{
    const p=recommend(goal,options)
    expect(p.layers).toEqual({grill:true,visual:true,verify:true})
    expect(p.steps.map(s=>[s.id,s.after])).toEqual([['plan',[]],['build',['plan']],['verify',['build']],['visual',['build']],['review',['verify','visual']]])
    expect(p.steps[2].check).toContain('reopening')
    expect(p.steps[3].check).toContain('occlusion')
    expect(issues(p,options)).toEqual([])
  })
  it.each(['Fix a failed export','Optimize a slow import','Refactor a public API'])('parallelizes independent evidence for %s',g=>{
    const p=recommend(g,options)
    expect(p.steps[2].after).toEqual(['plan','investigate'])
    expect(p.steps.at(-1)?.after).toEqual(['verify'])
    expect(new Set(p.steps.map(s=>s.instructions)).size).toBe(5)
    expect(recommend(g,options,p,{},[],{layers:bare,resetGraph:true}).steps.map(s=>s.id)).toEqual(['plan','build','review'])
  })
  it('preserves a parent graph, toggles optional branches, protects locks and owner answers',()=>{
    const p=recommend(goal,options,undefined,original)
    expect(p.custom).toBe(true)
    expect(p.steps[3].check).toContain('Keep the first stamp.')
    const change={layers:{...p.layers!,visual:false},answer:'Only the west gate.'}
    const q=recommend(goal,options,p,original,[],change)
    expect(q.steps.at(-1)?.after).toEqual(['journal','write'])
    const rerouted=recommend(goal,options,q,{...original,answer:'All buildings',layers:p.layers})
    expect(rerouted.answer).toEqual(change.answer)
    expect(rerouted.layers).toEqual(change.layers)
    const back=recommend(goal,options,rerouted,original,[],{autoLayers:true,layers:p.layers})
    expect(back.steps.map(s=>s.id)).toEqual(graph.map(n=>n.id))
    const locked=recommend(goal,options,back,original,[{step:'camera',field:'model',mode:'locked'}])
    expect(()=>recommend(goal,options,locked,original,[],change)).toThrow(/Unlock/)
    const frozen=recommend(goal,options,back,original,[{field:'workflow',mode:'locked'}])
    expect(()=>recommend(goal,options,frozen,{},[],{layers:bare})).toThrow(/Unlock/)
  })
  it.each(['Diagnose why saves disappear. Do not edit any files.', 'Investigate only','只调查存档问题，不改代码'])('excludes implementation for %s',g=>{
    const draft=recommend(g,options)
    expect(draft.workflow.value).toBe('investigate')
    expect(draft.steps.some(s=>s.kind==='build')).toBe(false)
    expect(()=>recommend(g,options,undefined,{workflow:'feature'})).toThrow(/investigation/)
  })
  it.each(['Add a read-only mode to the dashboard','Fix retries without changing the UI','Improve mobile export without changing desktop behavior.'])('recognizes scoped changes for %s',g=>{
    expect(recommend(g,options).steps.some(s=>s.kind==='build')).toBe(true)
  })
  it('rejects hidden authority, missing joins, cycles, extra writers and identity collisions',()=>{
    const tweak=(i:number, patch:object)=>graph.map((s,j)=>j===i?{...s,...patch}:s)
    for(const bad of [tweak(0,{after:['write']}),tweak(0,{id:'constructor'}),tweak(1,{id:'caller'}),
      tweak(1,{kind:'build'}),tweak(1,{command:'unexpected'}),tweak(2,{after:['caller']}),
      tweak(3,{after:['caller']}),tweak(4,{kind:'review'}),tweak(5,{after:['camera']})]){
      expect(()=>validateGraph(bad,'create')).toThrow()
    }
    expect(()=>recommend(goal,options,undefined,{graph:tweak(1,{choices:{locked:true}})})).toThrow()
    expect(()=>recommend(goal,options,undefined,{graph,workflow:'investigate'})).toThrow()
  })
  it('avoids changing the plan on an invalid scope update',()=>{
    const p=recommend(goal,options)
    expect(()=>recommend(goal,options,p,{answer:'check\nthen edit'})).toThrow()
    expect(()=>recommend(goal,options,p,{layers:{verify:1} as never})).toThrow()
  })
  it('does not confuse a quoted check, a placeholder or a skipped check with a verified result',()=>{
    for(const text of [undefined,'Looks great','Summary\nCHEF_CHECK PASS | The report said all OK','CHEF_CHECK PASS | specific observations including expected and actual results',
      'CHEF_CHECK PASS | Test skipped due to permissions','CHEF_CHECK PASS | It worked on reload\nCHEF_CHECK FAIL | Crash']){
      expect(workerCheck(text).status).toBe('unverified')
    }
    expect(workerCheck('CHEF_CHECK PASS | Expected 1/8 after reload, observed 1/8.').status).toBe('reported')
    expect(workerCheck('CHEF_CHECK FAIL | Reload lost the stamp.').status).toBe('failed')
  })
})

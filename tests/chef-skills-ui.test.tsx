import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup as render } from 'react-dom/server'
import { defaultDutyTable } from '../src/domain/duty-table.js'
import { recommend } from '../src/chef/planner.js'
import type { ChefPlan,Options } from '../src/chef/types.js'
import type { Board, BoardRun } from '../client/board-store.js'
import { visibleRuns } from '../client/board-selection.js'
import { assignment, availability, browseSkills } from '../client/skill-choices.js'
import { PlanEditor } from '../client/ChefOverview.js'
import { SkillExplorer } from '../client/SkillGuide.js'
import { SwarmTab } from '../client/SwarmTab.js'
import { createFlowLayout } from '../client/flow-layout.js'

const skills = ['codebase-design','tdd','diagnosing-bugs','code-review','web-design-guidelines','verification-before-completion']
  .map(name=>({name,source:'user-dsh',origin:'a'.repeat(64)}))
const options: Options = { roles:defaultDutyTable().roles, skills, models:['p/m'], parentModel:'p/m', context:[], efforts:[] }
const goal = 'Create a new browser app with a web interface'
const plan: ChefPlan = {...recommend(goal,options,undefined,{workflow:'create'}), id:'p',sessionId:'new',goal,revision:1,source:'parent',cwd:'/shared',updatedAt:1,issues:[]}
const old: BoardRun = {id:'old',title:'Previous project',status:'completed',taskIds:[],createdAt:1,updatedAt:1,spec:'',dispatch:{cwd:'/shared',sessionId:'previous'}}
const workspace = {sessionId:'new',cwd:'/shared',loading:false,error:null}
const board: Board = {service:'chef',roles:{},at:1,seq:1,version:'test',runs:[old],tasks:[]}

describe('chat and workspace boundaries',()=>{
 it('stays empty before the proposal when only a sibling run exists',()=>{
   expect(visibleRuns(board,'chat','new',workspace)).toEqual([])
   expect(visibleRuns(board,'workspace','new',workspace)).toEqual([old])
   expect(visibleRuns(board,'all','new',workspace)).toEqual([old])
   const html=render(<SwarmTab initialBoard={board} sessionId="new" />)
   expect(html).toContain('This chat')
   expect(html).not.toContain(old.title)
 })
 it('follows dispatch or explicit links, even as the workspace lookup changes',()=>{
   const runs=[old,{...old,id:'own',dispatch:{sessionId:'new'}},{...old,id:'linked',noticeSession:'new'},
    {...old,id:'delivered',notice:{sessionId:'new',state:'delivered' as const,outcome:'completed',at:1}},
    {...old,id:'refused',notice:{sessionId:'new',state:'blocked' as const,outcome:'completed',at:1}}]
   expect(visibleRuns({...board,runs},'chat','new',{...workspace,sessionId:'previous',loading:true}).map(r=>r.id)).toEqual(['own','linked','delivered'])
   expect(visibleRuns({...board,runs},'chat','other',{...workspace,cwd:null})).toEqual([])
 })
})
describe('skill discovery',()=>{
 it('keeps all 45 entries accessible without misrepresenting eligibility',()=>{
   expect(browseSkills(skills)).toHaveLength(45)
   expect(availability('code-review',skills)).toBe('parent')
   expect(availability('tdd',skills)).toBe('ready')
   expect(availability('tdd',[...skills,...skills])).toBe('duplicate')
   expect(availability('playwright-cli',skills)).toBe('reference')
   expect(browseSkills(skills,'build','pocock tdd','step').map(i=>i.item.id)).toContain('tdd')
   expect(browseSkills(skills,'review','','step').map(i=>i.item.id)).toContain('web-design-guidelines')
   expect(browseSkills(skills,'plan','','ready').length).toBe(5)
 })
 it('limits assignments to available unlocked slots and avoids duplicates',()=>{
   const step = plan.steps[1]
   expect(assignment(step,skills,'helper1','tdd')).toBeNull()
   expect(assignment(step,skills,'helper1','playwright-cli')).toBeNull()
   expect(assignment(step,skills,'helper1','code-review')).toBeNull()
   expect(assignment({...step,skill:{...step.skill,mode:'locked'}},skills,'skill','')).toBeNull()
   expect(assignment(step,skills,'helper1','diagnosing-bugs')).toEqual({step:'build',field:'helper1',value:'diagnosing-bugs',mode:'manual'})
 })

 it('distinguishes active model requests from overdue checkpoints, clearing the warning on the next note',()=>{
   const task = {runId:old.id,id:'build',subject:'Build',description:'Create',status:'running',role:'builder',updatedAt:7,attempts:1,nudgedAt:5}
   const snapshot = {...board, runs:[{...old,status:'running',taskIds:['build']}],tasks:[task],
     accounting:[{runId:old.id,counts:{total:90,sent:1,settled:89,failed:0}}]}
   const waiting = render(<SwarmTab sessionId="previous" initialBoard={snapshot} />)
   expect(waiting).toContain('90 model requests recorded · 1 awaiting response')
   expect(waiting).toContain('overdue for a progress note')
   const fresh=render(<SwarmTab sessionId="previous" initialBoard={{...snapshot,tasks:[{...task,lastNoteAt:6,checkpoint:'Smoke test passed'}]}} />)
   expect(fresh).not.toContain('overdue for a progress note')
   expect(fresh).toContain('Smoke test passed')
 })
 it('displays the primary and both supporting methods in a draft without expanding it',()=>{
   const html=render(<PlanEditor plan={plan} options={options} change={()=>{}} busy={null} stale={false} />)
   const rows=html.match(/<summary>.*?<\/summary>/gs)!
   expect(rows[0]).toMatch(/architect.*Primary.*codebase-design.*Supporting.*None/)
   expect(rows[plan.steps.findIndex(s=>s.id==='review')]).toMatch(/reviewer.*Built-in instructions.*verification-before-completion.*web-design-guidelines/)
   const readonly=render(<SkillExplorer plan={{...plan,runId:'r'}} skills={skills} close={()=>{}} edit={()=>{}} />)
   expect(readonly).not.toContain('Use as primary')
   expect(readonly).not.toContain('Add supporting')
   const draft=render(<SkillExplorer plan={plan} skills={skills} close={()=>{}} edit={()=>{}} />)
   expect(draft).toContain('Use as primary')
   expect(draft).toContain('Add supporting')
   expect(draft).toContain('Parent only')
   for (const [step,example] of [['plan','codebase-design'],['build','frontend-design'],['review','playwright-cli']]) {
     const targeted=render(<SkillExplorer plan={plan} skills={skills} initialStep={step} close={()=>{}} />)
     expect(targeted.match(/class="dsh-chef-example">([^<]+)/)?.[1]).toContain(example)
   }
 })
 it('keeps the approved assignment on Overview, Board, Flow and the report',()=>{
   const task = {runId:old.id,id:'review',subject:'Review',description:'Check',status:'completed',role:'reviewer',updatedAt:1,attempts:1,
     chef:{planId:plan.id,revision:1,role:{skill:skills[2]},helpers:[skills[4],skills[5]]}}
   expect(createFlowLayout([task]).nodeHeight).toBeGreaterThan(createFlowLayout([{...task,chef:undefined}]).nodeHeight)
   const snapshot={...board,runs:[{...old,taskIds:[task.id]}],tasks:[task]}
   for(const initialView of ['overview','flow','board'] as const){
     const html=render(<SwarmTab initialView={initialView} initialSelectedTask={task} initialBoard={snapshot} />)
     expect(html).toContain('Assigned skills')
     expect(html.match(/web-design-guidelines/g)!.length).toBeGreaterThanOrEqual(2)
     expect(html).toContain('diagnosing-bugs')
     expect(html).toContain('verification-before-completion')
   }
 })
})

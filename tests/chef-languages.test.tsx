import { renderToStaticMarkup as render } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  EN_DICT, ZH_DICT, connectLanguage, initLocale, language, languageChoice, languageKey,
  setLanguage, subscribeLocale, t,
} from '../client/locale.js'
import { LanguagePicker } from '../client/LanguagePicker.js'
import { PlanEditor } from '../client/ChefOverview.js'
import { ScopeRounds } from '../client/RunControls.js'
import { SkillExplorer } from '../client/SkillGuide.js'
import { library } from '../client/skill-library.js'
import { methodReason, sectionTitle, skillSummary, skillsZh } from '../client/skill-i18n.js'
import { browseSkills, slots } from '../client/skill-choices.js'
import { brief, instruction, planText, proposalText, roleName } from '../client/workflow-i18n.js'
import { fieldText, message, proposalMessage } from '../client/messages.js'
import { checks, kinds, prompts, visualCheck } from '../src/chef/graph.js'
import { rules, methodFit } from '../src/chef/methods.js'
import { extra, templates } from '../src/chef/workflow-text.js'
import { buildInterview, defaults } from '../src/chef/controls.js'
import { recommend } from '../src/chef/planner.js'
import type { ChefPlan, Options, Workflow } from '../src/chef/types.js'
import { defaultDutyTable } from '../src/domain/duty-table.js'

const han=/\p{Script=Han}/u
const options:Options={
  roles:defaultDutyTable().roles,efforts:['high'],models:['local/test'],parentModel:'local/test',context:['React'],
  skills:['tdd','frontend-design','playwright-cli'].map(name=>({name,origin:'b'.repeat(64),source:'user-dsh'})),
}
const goal='Build a mobile task tracker from scratch with a browser UI.'
function draft(){
  const plan:ChefPlan={...recommend(goal,options,undefined,{workflow:'create'}),goal,id:'plan1',revision:3,
    sessionId:'one',cwd:'/project',source:'parent',updatedAt:1,issues:[],control:defaults}
  plan.interview=buildInterview(plan,undefined,undefined)
  return plan
}
afterEach(()=>{
  initLocale(undefined)
  vi.unstubAllGlobals()
  setLanguage('auto')
})

describe('Swarm Chef display language',()=>{
  it('keeps interpolation data in both catalogs, excluding English plural suffixes',()=>{
    const variables=(value:string)=>[...new Set(value.match(/\{\w+\}/g)?.filter(token=>token!=='{plural}'))].sort()
    const mismatches=Object.keys(EN_DICT).filter(key=>variables(EN_DICT[key]).join()!==variables(ZH_DICT[key]).join())
    expect(mismatches).toEqual([])
    setLanguage('zh')
    expect(t('chef.missing',{value:'{value} $& <demo>'})).toContain('{value} $& <demo>')
  })

  it('follows DSH regional locales until explicitly overridden and releases subscriptions',()=>{
    let active='zh-Hans-CN'
    let change:()=>void=()=>{}
    const off=vi.fn(), listener=vi.fn(), stop=subscribeLocale(listener)
    initLocale({register:()=>off,bind:()=>key=>key,getSnapshot:()=>({active,revision:0}),subscribe:fn=>{change=fn;return off}})
    expect(language()).toBe('zh')
    expect(render(<LanguagePicker compact/>)).toContain('Swarm Chef 界面语言')
    setLanguage('en')
    expect(t('tab.board')).toBe(EN_DICT['tab.board'])
    change()
    expect(language()).toBe('en')
    setLanguage('auto')
    expect(language()).toBe('zh')
    active='en-US'
    change()
    expect(language()).toBe('en')
    expect(listener).toHaveBeenCalled()
    expect(render(<LanguagePicker/>)).toContain('Follow DSH')
    stop()
    initLocale(undefined)
    expect(off).toHaveBeenCalledTimes(3)
  })

  it('persists an override for this origin, handles cross-tab changes and removes it on Auto',()=>{
    const data=new Map([[languageKey,'en'],['dsh.language','untouched']])
    let storage:(event:{key:string|null})=>void=()=>{}
    const removeEventListener=vi.fn()
    vi.stubGlobal('window',{
      localStorage:{getItem:(k:string)=>data.get(k),setItem:(k:string,v:string)=>data.set(k,v),removeItem:(k:string)=>data.delete(k)},
      addEventListener:(_:string,fn:typeof storage)=>{storage=fn},removeEventListener,
    })
    const off=connectLanguage()
    expect(languageChoice()).toBe('en')
    setLanguage('zh')
    expect(data.get(languageKey)).toBe('zh')
    data.set(languageKey,'en')
    storage({key:'other'})
    expect(language()).toBe('zh')
    storage({key:languageKey})
    expect(languageChoice()).toBe('en')
    data.set(languageKey,'invalid')
    storage({key:null})
    expect(languageChoice()).toBe('auto')
    setLanguage('auto')
    expect([...data]).toEqual([['dsh.language','untouched']])
    off()
    expect(removeEventListener).toHaveBeenCalledWith('storage',storage)
  })

  it('works when persistence and host registration are unavailable',()=>{
    vi.stubGlobal('window',{get localStorage(){throw Error('blocked')}})
    vi.stubGlobal('document',{documentElement:{lang:'zh_CN'}})
    const off=connectLanguage()
    expect(language()).toBe('zh')
    setLanguage('en')
    expect(t('tab.board')).toBe(EN_DICT['tab.board'])
    off()
  })

  it('covers every skill, category and generated fit explanation, keeping canonical IDs searchable',()=>{
    setLanguage('zh')
    expect(library).toHaveLength(45)
    expect(Object.keys(skillsZh).sort()).toEqual(library.map(row=>row.id).sort())
    for(const entry of library){
      expect(sectionTitle(entry.section)).toMatch(han)
      expect(skillSummary(entry),entry.id).toMatch(han)
      expect(methodReason(rules[entry.id].reason)).toMatch(han)
      for(const kind of [...kinds,'grill'])for(const slot of slots) {
        const {reason}=methodFit(entry.id,kind,slot,{goal})
        expect(methodReason(reason),reason).toMatch(han)
        expect(methodReason(reason)).not.toContain('undefined')
      }
    }
    const search=(text:string)=>browseSkills([],undefined,text).map(result=>result.item.id)
    expect(search('tdd')).toContain('tdd')
    expect(search('测试驱动')).toContain('tdd')
    const html=render(<SkillExplorer skills={options.skills} close={()=>{}}/>)
    expect(html).toContain('测试驱动')
    expect(html).toContain('tdd')
    setLanguage('en')
    expect(search('测试驱动')).toContain('tdd')
    for(const entry of library)expect(skillSummary(entry)).toBe(entry.summary)
  })

  it('covers every built-in workflow, stage, question, default answer and check',()=>{
    setLanguage('zh')
    for(const route of Object.keys(templates) as Workflow[]){
      const source=templates[route]
      expect(planText(source.why)).toMatch(han)
      for(const text of [...prompts[route],checks[route],checks[route]+' '+visualCheck]){
        const translated=proposalText(text)
        expect(translated,text).toMatch(han)
        setLanguage('en')
        expect(proposalText(translated)).toBe(text)
        setLanguage('zh')
      }
      for(const kind of kinds){
        const part=source[kind]??extra[kind]
        if(!part)continue
        for(const text of [part.title,part.instructions,part.evidence])expect(planText(text),text).toMatch(han)
        expect(instruction(part.instructions+' Keep Custom.js')).toBe(planText(part.instructions)+' Keep Custom.js')
      }
    }
  })

  it('switches the same plan in place and preserves confirmed, manual and custom text',()=>{
    const plan=draft()
    const frozen=JSON.stringify(plan)
    const show=()=>render(<PlanEditor plan={plan} options={options} busy={null} stale={false} change={()=>{}}/>)
    setLanguage('zh')
    const html=show()
    expect(html).toContain(planText(templates.create.plan!.title))
    expect(html).toContain(proposalText(prompts.create[0]))
    expect(html).toContain('local/test')
    expect(html).not.toContain(templates.create.plan!.title)
    setLanguage('en')
    expect(show()).toContain(templates.create.plan!.title)
    expect(JSON.stringify(plan)).toBe(frozen)
    plan.answerManual=true
    setLanguage('zh')
    const scope=()=>render(<ScopeRounds plan={plan} send={()=>{}}/>)
    expect(scope()).toContain(plan.answer!)
    plan.interview={scope:{question:plan.question!,answer:plan.answer!},followUps:[{question:'Custom?',answer:checks.create}],confirmedAt:2}
    expect(scope()).toContain('Custom?')
    expect(scope()).toContain(checks.create)
    expect(scope()).not.toContain('textarea')
    expect(roleName('my-role')).toBe('my-role')
    expect(brief('客户数据 / Custom ID {n}')).toBe('客户数据 / Custom ID {n}')
  })

  it('translates known notices and proposed tool labels without rewriting identifiers or diagnostic details',()=>{
    const id='client-01'
    const title=templates.create.plan!.title
    const tool=['Draft 3 · create · '+goal,'00 · Grill Me · Owner input required in Overview before launch',
      'Run settings · balanced · planning 30 min · build 90 min · checks 45 min · active work 360 min',
      id+' · '+title+' · after inspect, plan · architect · vendor/my-model','Primary: tdd · Supporting: some-skill',
      'Test with 真机.zip', 'Required check: '+checks.create].join('\n')
    setLanguage('en')
    expect(proposalMessage(tool)).toBe(tool)
    setLanguage('zh')
    const result=proposalMessage(tool)
    for(const keep of [goal,id,planText(title),'inspect, plan','vendor/my-model','主技能 · tdd','辅助技能 · some-skill','Test with 真机.zip',planText(checks.create),'90 分钟'])expect(result).toContain(keep)
    expect(message(title+' — Select an available Roster role.')).toContain('角色')
    expect(message('upstream task build did not complete')).toBe('前置任务 build 尚未完成')
    expect(message('Custom — Details of /x.js')).toBe('Custom — Details of /x.js')
    expect(fieldText('succeeded')).toBe('成功')
    expect(fieldText('unknown-field')).toBe('unknown-field')
    setLanguage('en')
    expect(proposalText('从干净环境复现核心流程，记录预期与实际结果及失败场景。')).toContain('failure cases')
  })
})

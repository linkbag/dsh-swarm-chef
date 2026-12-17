import { catalogForRole } from '../src/chef/methods'
import { planText, roleName } from './workflow-i18n'
import { sectionTitle, skillSummary, methodReason } from './skill-i18n'
import { useEffect, useRef, useState } from 'react'
import { useT } from './locale'
import { library } from './skill-library'
import { SkillUpdates } from './SkillUpdates'
import { assignment, browseSkills, methodFit, slots, type Slot } from './skill-choices'
import { FitLabel, skillContext } from './SkillFit'
import type { ChefPlan, Edit, Options } from '../src/chef/types'

type PickerProps = {
  skills: Options['skills']
  skillsByRole?: Options['skillsByRole']
  context?: Options['context']
  plan?: ChefPlan | null
  initialStep?: string
  disabled?: boolean
  message?: string
  edit?: (edit: Edit) => void
  close: () => void
}

export function SkillExplorer({skills,skillsByRole,plan,context,initialStep,edit,disabled,message,close}: PickerProps) {
  const t = useT()
  const dialog = useRef<HTMLDialogElement>(null)
  const results = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState(initialStep ? 'step' : 'all')
  const [section, setSection] = useState('')
  const [stepId,setStep] = useState(initialStep ?? plan?.steps[0]?.id)
  const steps = plan?.steps ?? []
  const step = stepId ? steps.find(s => s.id === stepId) : steps[0]
  if (step) skills = catalogForRole({skills, skillsByRole}, step.role.value)
  const kind = step?.kind ?? step?.id
  const ctx = step && plan ? skillContext(plan, step, context) : {}
  const editable = !!edit && !plan?.runId && !!step
  const rich = !!plan?.layers
  const set = (slot: Slot, value: string) => {
    if (!step || !editable || disabled) return
    const change = assignment(step, skills, slot, value, rich)
    if (change) edit?.(change)
  }
  useEffect(() => {
    const view = dialog.current!
    view.showModal()
    return () => { view.close() }
  }, [])
  useEffect(() => { if (results.current) results.current.scrollTop = 0 }, [step?.id, filter, section, query])
  const visible = browseSkills(skills,kind,query,filter,section,ctx)
  const ready = browseSkills(skills,kind,'','ready','',ctx).length
  return <dialog className="dsh-chef-explorer" ref={dialog} onCancel={event => {event.preventDefault(); close()}}
    aria-label={t('skills.title')}>
    <header>
      <div className="dsh-chef-line">
        <div><h3>{t('skills.title')} · {library.length}</h3>
          <small>{t('skills.catalog',{n:ready})}</small></div>
        <button type="button" className="dsh-chef-btn" onClick={close}>{t('skills.done')}</button>
      </div>
      {steps.length > 0 && <div className="dsh-chef-target">
        <label>{t('skills.step')}
          <select value={step?.id ?? ''} onChange={e => setStep(e.target.value)}>
            {!step && <option value="" disabled>{t('adaptive.chooseStep')}</option>}
            {steps.map((s,i) => <option key={s.id} value={s.id}>{String(i+1).padStart(2,'0')} · {roleName(s.role.value)} · {planText(s.title)}</option>)}
          </select>
        </label>
        {step && <div className="dsh-chef-slots">
          {slots.map(slot => <div key={slot} data-filled={!!step[slot].value}>
            <small>{t('chef.'+slot)} {step[slot].mode === 'locked' && '· '+t('chef.locked')}</small>
            <b>{step[slot].value || t(slot === 'skill' ? 'chef.default' : 'chef.none')}</b>
            {editable && step[slot].value && step[slot].mode !== 'locked' &&
              <button type="button" disabled={disabled} aria-label={t('skills.clear',{slot:t('chef.'+slot)})} onClick={()=>set(slot,'')}>×</button>}
          </div>)}
        </div>}
      </div>}
      <small role="status">{message || t(steps.length > 0 && !step ? 'adaptive.chooseStep' : editable ? 'skills.how' : plan?.runId ? 'skills.frozen' : 'skills.readOnly')}</small>
      <div className="dsh-chef-search">
        <input type="search" aria-label={t('chef.searchLabel')} placeholder={t('chef.searchHint')}
          value={query} onChange={e=>setQuery(e.target.value)} maxLength={128} />
        <select aria-label={t('skills.category')} value={section} onChange={e=>setSection(e.target.value)}>
          <option value="">{t('skills.allCategories')}</option>
          {[...new Set(library.map(item=>item.section))].map(s=><option key={s} value={s}>{sectionTitle(s)}</option>)}
        </select>
      </div>
      <div className="dsh-chef-filters">
        {['all',...(step?['step']:[]),'ready','parent','reference'].map(id =>
          <button type="button" key={id} aria-pressed={filter===id} onClick={()=>setFilter(id)}>{t(id === 'step' ? 'skills.stepFilter' : 'skills.'+id)}</button>)}
        <small role="status">{visible.length} / {library.length}</small>
      </div>
    </header>
    <div ref={results} className="dsh-chef-results">
      {kind && filter === 'step' && !query && !section &&
        <p className="dsh-chef-example">{t('skills.example.' + kind)}</p>}
      {!visible.length && <div><p>{t('chef.noMatches')}</p>
        <button className="dsh-chef-btn" onClick={()=>{setFilter('all');setSection('');setQuery('')}}>{t('skills.reset')}</button></div>}
      {visible.map(({item,state,fit}) => {
        const primary = kind && state === 'ready' ? methodFit(item.id, kind, 'skill', ctx) : undefined
        const support = kind && state === 'ready' ? methodFit(item.id, kind, 'helper1', ctx) : undefined
        const incompatible = rich && primary?.level === 'incompatible'
        const current = step && slots.find(key=>step[key].value===item.id)
        const helper = step && slots.find(key=>key !== 'skill' && !step[key].value && step[key].mode !== 'locked')
        return <article key={item.id}>
          <div className="dsh-chef-line">
            <a href={item.url} target="_blank" rel="noopener noreferrer">{item.id} ↗</a>
            <small data-status={state}>{current ? t('chef.' + current) : t('skills.'+state)}</small>
          </div>
          <small>{item.author} · {sectionTitle(item.section)}</small>
          <p>{skillSummary(item)}</p>
          {primary && support && <div className="dsh-chef-fit-pair">
            <FitLabel fit={primary} label={t('skills.primary')} />
            <FitLabel fit={support} label={t('skills.supporting')} />
            <small>{incompatible && t('adaptive.noPrimary') + ' '}{methodReason(fit.reason)}</small>
          </div>}
          {state === 'ready' ? step && editable && !current && <>
            <div className="dsh-chef-buttons">
              <button type="button" className="dsh-chef-btn" disabled={disabled || step.skill.mode==='locked' || incompatible} onClick={()=>set('skill',item.id)}>
                {t(step.skill.mode==='locked' ? 'skills.primaryLocked' : incompatible ? 'adaptive.unavailable' : 'skills.use')}</button>
              <button type="button" className="dsh-chef-btn" disabled={disabled || !helper} onClick={()=>helper && set(helper,item.id)}>
                {t(helper ? 'skills.add' : 'skills.full')}</button>
            </div>
          </> : <small>{t('skills.' + state + 'Hint')}</small>}
        </article>
      })}
    </div>
  </dialog>
}

export function SkillGuide({ skills, updatesOnly }: {
  skills?: Options['skills']; updatesOnly?: boolean
}) {
  const t = useT()
  const [open,setOpen] = useState(false)
  const [guide,setGuide] = useState(false)
  return <section className="dsh-chef-guide">
    <div className="dsh-chef-guide-nav">
      {skills && !updatesOnly && <button type="button" onClick={()=>setGuide(true)}>{t('chef.guideTitle')} · {library.length}</button>}
      <button type="button" aria-expanded={open} onClick={()=>setOpen(!open)}>{t('updates.title')}</button>
      {!skills && !open && <small>{t('updates.settings')}</small>}
    </div>
    {skills && !updatesOnly && guide && <SkillExplorer skills={skills} close={()=>setGuide(false)} />}
    {open && <SkillUpdates />}
  </section>
}

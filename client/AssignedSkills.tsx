import { roleName } from './workflow-i18n'
import { skillSummary } from './skill-i18n'
import type { BoardTask } from './board-store'
import { library } from './skill-library'
import { useT } from './locale'

export type Assignment = { primary: string; supporting: string[] }
export function assigned(task: BoardTask): Assignment {
  return {
    primary: task.chef?.role?.skill?.name ?? '',
    supporting: task.chef?.helpers?.map(item => item.name) ?? [],
  }
}

const description = (id: string) => {
  const entry=library.find(item=>item.id===id)
  return entry && skillSummary(entry)
}

/** Always reflect the pinned choices, including the absence of a helper. */
export function SkillLine({primary, supporting, compact = false}: Assignment & {compact?: boolean}) {
  const t = useT()
  return <span className={'dsh-chef-methods' + (compact ? ' compact' : '')}>
    <span><span>{t('skills.primary')}</span>
      <b title={description(primary)}>{primary || t('chef.default')}</b>
    </span>
    <span><span>{t('skills.supporting')}</span>
      {supporting.length ? supporting.map(id => <b key={id} title={description(id)}>{id}</b>) : <i>{t('chef.none')}</i>}
    </span>
  </span>
}

export function TaskSkills({task}: {task: BoardTask}) {
  const t = useT()
  if (!task.chef) return null
  const methods = assigned(task)
  const names = [methods.primary, ...methods.supporting].filter(Boolean)
  return <details className="dsh-chef-assigned">
    <summary><span>{roleName(task.role)} · {t('skills.assigned')}</span><SkillLine {...methods} /></summary>
    <p>{t('skills.frozen')}</p>
    {!methods.primary && <p>{t('skills.builtin')}</p>}
    {names.map(id => {
      const ref = library.find(entry => entry.id === id)
      return <div key={id}>
        {ref ? <><a href={ref.url} target="_blank" rel="noopener noreferrer">{id} ↗</a> · {ref.author}
          <p>{skillSummary(ref)}</p></> : <><strong>{id}</strong><p>{t('control.local')}</p></>}
      </div>
    })}
  </details>
}

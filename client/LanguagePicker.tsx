import { languageChoice, setLanguage, useT, type Preference } from './locale'

export function LanguagePicker({compact=false}:{compact?:boolean}){
  const t=useT()
  const choice=languageChoice()
  const select=<select aria-label={t('language.title')} value={choice}
    title={t('language.title')+' · '+t('language.help')}
    onChange={event=>setLanguage(event.currentTarget.value as Preference)}>
    <option value="auto">{t('language.auto')}</option>
    <option value="en" lang="en">English</option>
    <option value="zh" lang="zh-Hans">简体中文</option>
  </select>
  if(!compact)return <div className="dsh-chef-language-settings">
    <label>{t('language.title')} {select}</label>
    <p className="dsh-chef-dim">{t('language.help')}</p>
  </div>
  return <label className="dsh-chef-language">
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12h20"/>
    </svg>
    <span aria-hidden="true">{choice==='auto'?t('language.autoShort'):choice==='zh'?'中文':'EN'}</span>
    <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m2 4 4 4 4-4"/></svg>
    {select}
  </label>
}

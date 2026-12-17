import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Card } from '../components'
import { CROPS, DISTRICTS, STAGES, useLang } from '../lib/i18n'
import { loadFields, removeField } from '../lib/store'

export function nameOf<T extends { value: string; hi: string; en: string }>(list: T[], v: string, lang: 'hi' | 'en') {
  return list.find((x) => x.value === v)?.[lang] ?? v
}

// Volunteer mode: one browser, many fields.
export default function Fields() {
  const { t, lang } = useLang()
  const [fields, setFields] = useState(loadFields)
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t('myFields')}</h1>
      <p className="text-slate-600">{t('volunteerHint')}</p>
      {fields.length === 0 && <p className="text-lg">{t('noFields')}</p>}
      {fields.map((f) => (
        <Card key={f.field_id}>
          <p className="text-xl font-semibold">
            {f.label ? `${f.label} · ` : ''}
            {nameOf(CROPS, f.crop, lang)} · {nameOf(STAGES[f.crop] ?? [], f.stage, lang)}
          </p>
          <p className="text-slate-600">{nameOf(DISTRICTS, f.district, lang)}</p>
          <Link className="btn-primary block text-center" to={`/app/field/${f.field_id}`} aria-label={`${t('tonight')}: ${nameOf(CROPS, f.crop, lang)} ${nameOf(STAGES[f.crop] ?? [], f.stage, lang)}`}>{t('tonight')}</Link>
          <button type="button" className="btn-ghost" aria-label={`${t('remove')}: ${nameOf(CROPS, f.crop, lang)} ${nameOf(STAGES[f.crop] ?? [], f.stage, lang)}`} onClick={() => setFields(removeField(f.field_id))}>{t('remove')}</button>
        </Card>
      ))}
      <Link className="btn-primary block text-center" to="/app/register"><span aria-hidden="true">+ </span>{t('addField')}</Link>
    </div>
  )
}

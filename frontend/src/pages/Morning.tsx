import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Card, ErrorBox } from '../components'
import { loadMorning, saveMorning, type Morning } from '../lib/api'
import { useLang } from '../lib/i18n'
import { getField } from '../lib/store'

const today = () => new Date().toISOString().slice(0, 10)

export default function MorningPage() {
  const { id = '' } = useParams()
  const { t } = useLang()
  const field = getField(id)
  const [done, setDone] = useState<Morning | null>(() => (field ? loadMorning(field, today()) : null))
  if (!field) return <ErrorBox message="field not found on this phone" />
  const answer = (a: Morning) => { saveMorning(field, a, today()); setDone(a) }
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t('morning')}</h1>
      <Card>
        {done ? (
          <>
            <p className="text-lg">{t('thanks')}</p>
            <p className="text-sm text-slate-600">{t('morningLocal')}</p>
          </>
        ) : (
          <>
            <p className="text-xl">{t('morningQ')}</p>
            <button className="btn-primary" onClick={() => answer('yes')}>{t('yes')}</button>
            <button className="btn-primary" onClick={() => answer('no')}>{t('no')}</button>
            <button className="btn-ghost" onClick={() => answer('unsure')}>{t('unsure')}</button>
          </>
        )}
      </Card>
      <Link className="btn-ghost block text-center" to={`/app/field/${id}`}>{t('back')}</Link>
    </div>
  )
}

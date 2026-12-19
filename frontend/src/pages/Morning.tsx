import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Card, ErrorBox } from '../components'
import { loadMorning, sendMorning, type Morning } from '../lib/api'
import { useLang } from '../lib/i18n'
import { getField } from '../lib/store'

const today = () => new Date().toISOString().slice(0, 10)

export default function MorningPage() {
  const { id = '' } = useParams()
  const { t } = useLang()
  const field = getField(id)
  const [done, setDone] = useState<Morning | null>(() => (field ? loadMorning(field, today()) : null))
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  if (!field) return <ErrorBox message={t('fieldMissing')} />
  const answer = async (a: Morning) => {
    setBusy(true)
    setErr('')
    try {
      await sendMorning(field, a, today())
      setDone(a)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'error')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t('morning')}</h1>
      <Card>
        {done ? (
          <>
            <p className="text-lg">{t('thanks')}</p>
          </>
        ) : (
          <>
            <p className="text-slate-600">{t('morningAsk')}</p>
            <p className="text-xl">{t('morningQ')}</p>
            {err && <ErrorBox message={err} />}
            <button className="btn-primary" disabled={busy} onClick={() => answer('yes')}>{t('yes')}</button>
            <button className="btn-primary" disabled={busy} onClick={() => answer('no')}>{t('no')}</button>
            <button className="btn-ghost" disabled={busy} onClick={() => answer('not_sure')}>{t('unsure')}</button>
          </>
        )}
      </Card>
      <Link className="btn-ghost block text-center" to={`/app/field/${id}`}>{t('back')}</Link>
    </div>
  )
}

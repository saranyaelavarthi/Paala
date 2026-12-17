import { useCallback, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Card, ErrorBox, Loading } from '../components'
import { ApiError, getTonight, sendReply, type Choice, type TonightResponse } from '../lib/api'
import { useLang, type Key } from '../lib/i18n'
import { addField, getField, whatsappUrl } from '../lib/store'

const CHOICES: { v: Choice; k: Key }[] = [
  { v: 'irrigated', k: 'irrigated' },
  { v: 'covered', k: 'covered' },
  { v: 'skipped', k: 'skipped' },
]

export default function AlertPage() {
  const { id = '' } = useParams()
  const [q] = useSearchParams()
  const { t, lang } = useLang()
  // Opening a private link on a new phone saves the field there.
  const [field] = useState(() => {
    const token = q.get('t')
    if (token && !getField(id)) {
      addField({ field_id: id, token, district: q.get('d') ?? '', crop: q.get('c') ?? '', stage: q.get('s') ?? '' })
    }
    return getField(id)
  })
  const [data, setData] = useState<TonightResponse | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)

  const load = useCallback(() => {
    if (!field) return
    setErr(null); setData(null)
    getTonight(field).then(setData).catch((e) => setErr(e instanceof Error ? e.message : String(e)))
  }, [field])
  useEffect(load, [load])

  if (!field) return <ErrorBox message="field not found on this phone" />
  if (err) return <ErrorBox message={err} onRetry={load} />
  if (!data) return <Loading />

  const a = data.alert
  const reply = async (c: Choice) => {
    setBusy(true); setNote(null)
    try {
      await sendReply(field, c, data.alert_date)
      setData({ ...data, alert: a && { ...a, reply: c, status: 'replied' } })
    } catch (e) {
      setNote(e instanceof ApiError && (e.status === 410 || e.status === 409) ? t('closed') : t('error'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t('tonight')}</h1>
      {!a ? (
        <Card><p className="text-lg">{t('noAlert')}</p></Card>
      ) : (
        <>
          <Card>
            <p className="text-slate-600">{t('risk')}</p>
            <p className={`text-3xl font-bold ${a.risk.level === 'high' ? 'text-red-700' : 'text-amber-700'}`}>
              {t(a.risk.level)} ({a.risk.score}/100)
            </p>
          </Card>
          <Card>
            <p className="text-slate-600">{t('advice')}</p>
            <p className="text-xl leading-relaxed">{lang === 'hi' ? a.advice_hi : a.advice_en}</p>
            {a.audio_url && (
              <audio controls className="w-full" src={a.audio_url} aria-label={t('listen')}>
                {t('listen')}
              </audio>
            )}
            <p className="text-sm text-slate-600">
              {t('source')}:{' '}
              {a.source_url.startsWith('http') ? (
                <a className="break-all underline" href={a.source_url} target="_blank" rel="noreferrer">{a.source_url}</a>
              ) : a.source_url}
            </p>
            {!a.advice_verified && <p className="text-sm text-amber-900">{t('unverified')}</p>}
            {data.share && <a className="btn-ghost block text-center" href={data.share.whatsapp_url || whatsappUrl(data.share.text)} target="_blank" rel="noreferrer">{t('whatsapp')}</a>}
          </Card>
          <Card>
            {a.reply ? (
              <p role="status" className="text-lg">{t('replied')} <b>{t(a.reply as Key)}</b></p>
            ) : (
              <>
                <p className="text-lg font-semibold">{t('whatDidYouDo')}</p>
                {CHOICES.map((c) => (
                  <button key={c.v} className="btn-primary" disabled={busy} onClick={() => reply(c.v)}>{t(c.k)}</button>
                ))}
              </>
            )}
            {note && <p role="alert" className="text-red-800">{note}</p>}
          </Card>
        </>
      )}
      <Link className="btn-ghost block text-center" to={`/app/field/${id}/morning`}>{t('morning')}</Link>
    </div>
  )
}

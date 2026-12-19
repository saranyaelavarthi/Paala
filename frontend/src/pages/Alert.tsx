import { useCallback, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import AudioButton from '../AudioButton'
import { Card, ErrorBox, Loading } from '../components'
import { ApiError, isMock, getTonight, sendReply, startReplay, type Choice, type TonightResponse } from '../lib/api'
import { DISTRICTS, useLang, type Key } from '../lib/i18n'
import { signalsLine } from '../lib/signals'
import { loadVoiceFile, shareText, shareVoice } from '../lib/share'
import { sourceLabel } from '../lib/sources'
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
  const [voice, setVoice] = useState<File | null>(null)
  const audioUrl = data?.alert?.audio_url
  // Fetch the mp3 ahead of time so the share tap can use it at once. Fails silently.
  useEffect(() => {
    setVoice(null)
    if (audioUrl) loadVoiceFile(audioUrl).then(setVoice)
  }, [audioUrl])

  const load = useCallback(() => {
    if (!field) return
    setErr(null); setData(null)
    getTonight(field).then(setData).catch((e) => setErr(e instanceof Error ? e.message : String(e)))
  }, [field])
  useEffect(load, [load])

  const replay = async () => {
    setBusy(true); setNote(t('replayBusy'))
    try {
      await startReplay(field!)
      setNote(t('replayWait'))
      // The voice note takes a few seconds; check a few times.
      for (let i = 0; i < 10; i++) {
        await new Promise((r) => setTimeout(r, i === 0 && isMock() ? 0 : 3000))
        const d = await getTonight(field!)
        if (d.alert?.replay) { setData(d); setNote(null); return }
      }
      setNote(t('error'))
    } catch (e) {
      setNote(e instanceof ApiError && e.status === 429 ? t('replayLimit')
        : e instanceof ApiError && e.status === 409 ? t('replayExists') : t('error'))
    } finally {
      setBusy(false)
    }
  }

  if (!field) return <ErrorBox message={t('fieldMissing')} />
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
      <h1 className="text-2xl font-bold">{a?.replay ? t('replayHeading') : t('tonight')}</h1>
      {!a ? (
        <Card><p className="text-lg">{t('noAlert')}</p></Card>
      ) : (
        <>
          {a.replay && (
            <p role="note" className="rounded-xl border-2 border-amber-600 bg-amber-50 p-3 text-lg font-semibold text-amber-950">
              <span className="mr-2 rounded bg-amber-700 px-2 py-0.5 text-sm text-white">{t('replayBadge')}</span>
              {t('replayBanner').replace('{d}', DISTRICTS.find((d) => d.value === a.replay!.station)?.[lang] ?? a.replay.station)}
            </p>
          )}
          <Card>
            <p className="text-slate-600">{t('risk')}</p>
            <p className={`text-3xl font-bold ${a.risk.level === 'high' ? 'text-red-700' : 'text-amber-700'}`}>
              {t(a.risk.level)} ({a.risk.score}/100)
            </p>
            {a.signals && <p className="text-base text-slate-700">{signalsLine(lang, a.signals)}</p>}
          </Card>
          <Card>
            <p className="text-slate-600">{t('advice')}</p>
            <p className="text-xl leading-relaxed">{lang === 'hi' ? a.advice_hi : a.advice_en}</p>
            {a.audio_url && <AudioButton src={a.audio_url} />}
            <p className="text-sm text-slate-600">
              {t('source')}:{' '}
              {a.source_url.startsWith('http') ? (
                <a className="underline" href={a.source_url} target="_blank" rel="noreferrer">{sourceLabel(a.source_url, lang)}</a>
              ) : a.source_url}
            </p>
            {!a.advice_verified && <p className="text-sm text-amber-900">{t('unverified')}</p>}
            {(() => {
              const text = shareText(lang, a, data.alert_date, field.district)
              const sendText = () => { if (!window.open(whatsappUrl(text), '_blank', 'noopener')) window.location.href = whatsappUrl(text) }
              const sendVoice = async () => { if (!(await shareVoice(voice, text))) sendText() }
              return (
                <div className="space-y-2">
                  <a className="btn block bg-green-700 text-center text-white" href={whatsappUrl(text)} target="_blank" rel="noreferrer">{t('whatsapp')}</a>
                  <p className="text-center text-base text-slate-700">{t('whatsappHint')}</p>
                  {a.audio_url && <button type="button" className="btn-ghost" onClick={sendVoice}>{t('shareVoice')}</button>}
                </div>
              )
            })()}
          </Card>
          <Card>
            {a.reply ? (
              <p role="status" className="text-lg">{t('replied')} <b>{t(a.reply as Key)}</b></p>
            ) : (
              <>
                <p className="text-lg font-semibold">{t(a.replay ? 'whatDidYouDoReplay' : 'whatDidYouDo')}</p>
                {CHOICES.map((c) => (
                  <button key={c.v} className="btn-primary" disabled={busy} onClick={() => reply(c.v)}>{t(c.k)}</button>
                ))}
              </>
            )}
            {note && <p role="alert" className="text-red-800">{note}</p>}
          </Card>
        </>
      )}
      <button type="button" className="btn-ghost block w-full text-center" disabled={busy} onClick={replay}>{t('replayBtn')}</button>
      {!a && note && <p role="status" className="text-slate-800">{note}</p>}
      <Link className="btn-ghost block text-center" to={`/app/field/${id}/morning`}>{t('morning')}</Link>
    </div>
  )
}

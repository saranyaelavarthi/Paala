import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Card, ErrorBox } from '../components'
import { ApiError, registerField } from '../lib/api'
import { CROPS, DISTRICTS, STAGES, useLang } from '../lib/i18n'
import { addField, privateLink, whatsappUrl, type SavedField } from '../lib/store'

export default function Register() {
  const { t, lang } = useLang()
  const [district, setDistrict] = useState('')
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null)
  const [crop, setCrop] = useState('')
  const [stage, setStage] = useState('')
  const [cropErr, setCropErr] = useState(false)
  const [stageErr, setStageErr] = useState(false)
  const [label, setLabel] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [saved, setSaved] = useState<SavedField | null>(null)
  const [copied, setCopied] = useState(false)

  const pickDistrict = (v: string) => {
    setDistrict(v)
    const d = DISTRICTS.find((x) => x.value === v)
    if (d) setCoords({ lat: d.lat, lon: d.lon })
  }
  const useLocation = () =>
    navigator.geolocation?.getCurrentPosition(
      (p) => { setCoords({ lat: +p.coords.latitude.toFixed(2), lon: +p.coords.longitude.toFixed(2) }); setMsg(t('locationSet')) },
      () => setMsg(t('locationFail')),
    ) ?? setMsg(t('locationFail'))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    // Crop and stage show their own message under the field. District keeps its browser check.
    setCropErr(!crop); setStageErr(!stage)
    if (!crop || !stage) return
    if (!coords) { setErr(t('needAll')); return }
    setBusy(true); setErr(null)
    try {
      const r = await registerField({ ...coords, crop, stage, district })
      const f: SavedField = { field_id: r.field_id, token: r.token, district, crop, stage, label: label.trim() || undefined }
      addField(f)
      setSaved(f)
    } catch (x) {
      if (x instanceof ApiError && x.status === 0) setErr(t('errNetwork'))
      // Hindi screens hide English server text, so show the status number to help whoever helps the farmer
      else if (x instanceof ApiError) setErr(lang === 'en' ? x.message : `(${x.status})`)
      else setErr(x instanceof Error ? x.message : String(x))
    } finally {
      setBusy(false)
    }
  }

  if (saved) {
    const link = privateLink(saved)
    return (
      <Card>
        <h1 ref={(el) => el?.focus()} tabIndex={-1} className="text-2xl font-bold outline-none">{t('privateLink')}</h1>
        <p className="rounded-lg bg-amber-50 p-3 text-amber-900">{t('privateLinkNote')}</p>
        <p className="break-all rounded-lg bg-slate-100 p-3 text-sm" lang="en">{link}</p>
        <button type="button" className="btn-primary" aria-live="polite" onClick={() => navigator.clipboard?.writeText(link).then(() => setCopied(true))}>
          {copied ? t('copied') : t('copy')}
        </button>
        <a className="btn-ghost block text-center" href={whatsappUrl(link)} target="_blank" rel="noreferrer">{t('whatsapp')}</a>
        <Link className="btn-primary block text-center" to={`/app/field/${saved.field_id}`}>{t('openField')}</Link>
      </Card>
    )
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <h1 className="text-2xl font-bold">{t('register')}</h1>
      <label className="block space-y-1"><span className="text-lg">{t('district')}</span>
        <select className="field" required value={district} onChange={(e) => pickDistrict(e.target.value)}>
          <option value="">{t('districtPick')}</option>
          {DISTRICTS.map((d) => <option key={d.value} value={d.value}>{d[lang]}</option>)}
        </select>
      </label>
      <button type="button" className="btn-ghost" onClick={useLocation}><span aria-hidden="true">📍 </span>{t('useLocation')}</button>
      {msg && <p role="status" className="text-slate-700">{msg}</p>}
      <label className="block space-y-1"><span className="text-lg">{t('crop')}</span>
        <select className={`field ${crop ? '' : 'text-slate-500'}`} value={crop} aria-invalid={cropErr} aria-describedby={cropErr ? 'crop-err' : undefined}
          onChange={(e) => { setCrop(e.target.value); setStage(''); setCropErr(false); setStageErr(false) }}>
          <option value="" disabled>{t('chooseCrop')}</option>
          {CROPS.map((c) => <option key={c.value} value={c.value}>{c[lang]}</option>)}
        </select>
        {cropErr && <p id="crop-err" role="alert" className="text-base font-medium text-red-800">{t('errCrop')}</p>}
      </label>
      <label className="block space-y-1"><span className="text-lg">{t('stage')}</span>
        <select className={`field ${stage ? '' : 'text-slate-500'}`} value={stage} disabled={!crop} aria-invalid={stageErr} aria-describedby={stageErr ? 'stage-err' : undefined}
          onChange={(e) => { setStage(e.target.value); setStageErr(false) }}>
          <option value="" disabled>{t('chooseStage')}</option>
          {(STAGES[crop] ?? []).map((s) => <option key={s.value} value={s.value}>{s[lang]}</option>)}
        </select>
        {stageErr && <p id="stage-err" role="alert" className="text-base font-medium text-red-800">{t('errStage')}</p>}
      </label>
      <label className="block space-y-1"><span className="text-lg">{t('label')}</span>
        <input className="field" autoComplete="off" value={label} onChange={(e) => setLabel(e.target.value)} />
      </label>
      {err && <ErrorBox message={err} />}
      <button type="submit" className="btn-primary" disabled={busy}>{busy ? t('loading') : t('save')}</button>
    </form>
  )
}

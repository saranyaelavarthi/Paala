import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Card, LangToggle } from '../components'
import { useLang, type Key } from '../lib/i18n'

const STEPS: { title: Key; text: Key }[] = [
  { title: 'demoT1', text: 'demoD1' },
  { title: 'demoT2', text: 'demoD2' },
  { title: 'demoT3', text: 'demoD3' },
]
const SOURCE = 'https://www.krishijagran.com/agriculture-world/pau-issues-advisory-for-farmers-warns-against-upcoming-cold-wave-week/'

// One frost night with sample data only. Nothing is stored or sent.
export default function Demo() {
  const { t, lang } = useLang()
  const [step, setStep] = useState(0)
  const [replay, setReplay] = useState(false)
  const s = STEPS[step]
  return (
    <div className="mx-auto min-h-screen w-full max-w-md space-y-4 px-4 pb-10">
      <header className="flex items-center justify-between py-4">
        <Link to="/" className="text-2xl font-bold text-night"><span aria-hidden="true">❄ </span>{t('appName')}</Link>
        <LangToggle />
      </header>
      <main id="main" className="space-y-4">
        <h1 className="text-2xl font-bold">{t('demoTitle')}</h1>
        <p className="rounded-lg bg-amber-100 px-3 py-1 text-center text-sm text-amber-900">{t('demoNote')}</p>
        <p className="text-slate-700">{t('demoStep')} {step + 1} {t('demoOf')} {STEPS.length}</p>
        <h2 className="text-xl font-semibold">{t(s.title)}</h2>
        {replay && step === 0 && <p className="text-lg font-semibold">{t('replayHeading')}</p>}
        <p className="text-lg">{t(s.text)}</p>
        <p className="text-slate-700">{t('demoField')}</p>

        {step === 0 && (
          <>
            {replay && (
              <p role="note" className="rounded-xl border-2 border-amber-600 bg-amber-50 p-3 text-lg font-semibold text-amber-950">
                <span className="mr-2 rounded bg-amber-700 px-2 py-0.5 text-sm text-white">{t('replayBadge')}</span>
                {t('demoReplayNotice')}
              </p>
            )}
            <Card>
              <p className="text-slate-600">{t('risk')}</p>
              <p className={`text-3xl font-bold ${replay ? 'text-amber-700' : 'text-red-700'}`}>{replay ? t('demoReplayRisk') : `${t('high')} (75/100)`}</p>
            </Card>
            <Card>
              <p className="text-slate-600">{t('advice')}</p>
              <p className="text-xl leading-relaxed">{replay ? (lang === 'hi' ? t('demoReplayAdviceHi') : t('demoReplayAdviceEn')) : (lang === 'hi' ? t('demoAdviceHi') : t('demoAdviceEn'))}</p>
              <p className="text-sm text-slate-600">{t('source')}: <a className="break-all underline" href={SOURCE} target="_blank" rel="noreferrer">{SOURCE}</a></p>
            </Card>
          </>
        )}
        {step === 0 && (
          <button type="button" className="btn-ghost w-full" aria-pressed={replay} onClick={() => setReplay(!replay)}>{t('replayBtn')}</button>
        )}
        {step === 1 && (
          <Card>
            <p className="text-lg font-semibold">{t('whatDidYouDo')}</p>
            <button type="button" className="btn-ghost" disabled>{t('irrigated')}</button>
            <button type="button" className="btn-primary" aria-pressed="true" disabled>{t('covered')}</button>
            <button type="button" className="btn-ghost" disabled>{t('skipped')}</button>
            <p role="status" className="text-lg">{t('replied')} <b>{t('covered')}</b></p>
          </Card>
        )}
        {step === 2 && (
          <Card>
            <p className="text-xl">{t('morningQ')}</p>
            <button type="button" className="btn-ghost" disabled>{t('yes')}</button>
            <button type="button" className="btn-primary" aria-pressed="true" disabled>{t('no')}</button>
            <button type="button" className="btn-ghost" disabled>{t('unsure')}</button>
            <p role="status" className="text-lg">{t('thanks')}</p>
          </Card>
        )}

        <div className="flex gap-3">
          <button type="button" className="btn-ghost flex-1" disabled={step === 0} onClick={() => setStep(step - 1)}>{t('demoBack')}</button>
          {step < STEPS.length - 1 ? (
            <button type="button" className="btn-primary flex-1" onClick={() => setStep(step + 1)}>{t('demoNext')}</button>
          ) : (
            <button type="button" className="btn-primary flex-1" onClick={() => setStep(0)}>{t('demoRestart')}</button>
          )}
        </div>
      </main>
    </div>
  )
}

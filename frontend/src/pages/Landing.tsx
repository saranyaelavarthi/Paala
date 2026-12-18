import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Hero from '../Hero'
import { LangToggle } from '../components'
import { CROPS, DISTRICTS, useLang } from '../lib/i18n'

type District = {
  crop: string
  window: [string, string]
  window_nights: number
  warned_inside: string[]
  warned_outside: string[]
  missed: string[]
  evidence: string
  evidence_strength: string
  source_url: string
}
type Replay = { truth_label: string; districts: Record<string, District> }

function Replay() {
  const { t, lang } = useLang()
  const [data, setData] = useState<Replay | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}replay.json`)
      .then((r) => r.json())
      .then(setData)
      .catch(() => setFailed(true))
  }, [])
  if (failed) return <p role="alert">{t('rpFailed')}</p>
  if (!data) return <p>{t('loading')}</p>
  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">{lang === 'hi' ? t('rpTruth') : data.truth_label}</p>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={t('rpRegion')}>
        <table className="w-full text-left text-sm"><caption className="sr-only">{t('rpCaption')}</caption>
          <thead>
            <tr className="border-b"><th scope="col" className="py-2 pr-2">{t('rpDistrict')}</th><th scope="col" className="pr-2">{t('rpInside')}</th><th scope="col" className="pr-2">{t('rpMissed')}</th><th scope="col">{t('rpOutside')}</th></tr>
          </thead>
          <tbody>
            {Object.entries(data.districts).map(([name, d]) => (
              <tr key={name} className="border-b align-top">
                <td className="py-2 pr-2 capitalize">{DISTRICTS.find((x) => x.value === name)?.[lang] ?? name}<br /><span className="text-xs text-slate-700">{CROPS.find((x) => x.value === d.crop)?.[lang] ?? d.crop}, {d.evidence_strength === 'weak' ? t('rpWeak') : t('rpReported')}</span></td>
                <td className="pr-2">{d.warned_inside.length} {t('rpOf')} {d.window_nights}</td>
                <td className="pr-2 font-semibold text-red-700">{d.missed.length}</td>
                <td>{d.warned_outside.length}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-slate-700">{t('rpNote')}</p>
    </div>
  )
}

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="mx-auto max-w-3xl space-y-3 px-4 py-8">
    <h2 className="text-2xl font-bold text-night">{title}</h2>
    {children}
  </section>
)

export default function Landing() {
  const { t } = useLang()
  return (
    <main>
      <div className="relative">
        <Hero />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/50 to-transparent p-4 text-white">
          <span className="text-2xl font-bold"><span aria-hidden="true">❄ </span>{t('appName')}</span>
          <LangToggle />
        </div>
      </div>
      <div className="bg-night px-4 py-6 text-white" data-testid="hero-text">
        <div className="mx-auto max-w-3xl space-y-3">
          <h1 className="text-3xl font-bold">{t('heroHeadline')}</h1>
          <p className="text-lg">{t('heroSub')}</p>
          <Link to="/app" className="inline-block rounded-xl bg-dawn px-6 py-4 text-lg font-semibold text-night">{t('openApp')}</Link>
        </div>
      </div>

      <Section title={t('lpProblemTitle')}>
        <p>{t('lpProblem')}</p>
      </Section>

      <Section title={t('lpOppTitle')}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-white p-4 shadow"><b>{t('lpOppMustard')}</b><p>{t('lpOppMustardAdvice')}</p></div>
          <div className="rounded-xl bg-white p-4 shadow"><b>{t('lpOppPotato')}</b><p>{t('lpOppPotatoAdvice')}</p></div>
        </div>
        <p className="text-sm text-slate-600">{t('lpOppNote')}</p>
      </Section>

      <Section title={t('lpMegTitle')}>
        <p>{t('lpMeg')}</p>
      </Section>

      <Section title={t('lpReplayTitle')}>
        <Replay />
      </Section>

      <Section title={t('awsTitle')}>
        <p>{t('awsBody')}</p>
      </Section>

      <Section title={t('limitsTitle')}>
        <ul className="list-disc space-y-1 pl-5">
          <li>{t('lpLimitDrafts')}</li>
          <li>{t('lpLimitReplay')}</li>
          <li>{t('lpLimitScope')}</li>
          <li>{t('limitLive')}</li>
        </ul>
      </Section>
    </main>
  )
}

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Hero from '../Hero'
import { LangToggle } from '../components'
import { useLang } from '../lib/i18n'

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
  const [data, setData] = useState<Replay | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}replay.json`)
      .then((r) => r.json())
      .then(setData)
      .catch(() => setFailed(true))
  }, [])
  if (failed) return <p role="alert">Replay results could not be loaded.</p>
  if (!data) return <p>Loading…</p>
  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">{data.truth_label}</p>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Replay table">
        <table className="w-full text-left text-sm"><caption className="sr-only">Replay results by district</caption>
          <thead>
            <tr className="border-b"><th scope="col" className="py-2 pr-2">District</th><th scope="col" className="pr-2">Warned in window</th><th scope="col" className="pr-2">Missed</th><th scope="col">Warned outside</th></tr>
          </thead>
          <tbody>
            {Object.entries(data.districts).map(([name, d]) => (
              <tr key={name} className="border-b align-top">
                <td className="py-2 pr-2 capitalize">{name}<br /><span className="text-xs text-slate-700">{d.crop}, {d.evidence_strength}</span></td>
                <td className="pr-2">{d.warned_inside.length} of {d.window_nights}</td>
                <td className="pr-2 font-semibold text-red-700">{d.missed.length}</td>
                <td>{d.warned_outside.length}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-slate-700">
        The score warned when the reported frost spell began (16–18 Jan) but went quiet on 19–21 Jan in every district.
        We cannot tell if those were real misses or if the frost had ended. Warnings outside the window are not proven
        false alarms. Thresholds were fixed before the replay and not changed after.
      </p>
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
        <div className="absolute inset-x-0 bottom-0 space-y-3 bg-gradient-to-t from-black/70 to-transparent p-6 pt-16 text-white">
          <h1 className="text-3xl font-bold">{t('heroHeadline')}</h1>
          <p className="text-lg">{t('heroSub')}</p>
          <Link to="/app" className="inline-block rounded-xl bg-dawn px-6 py-4 text-lg font-semibold text-night">{t('openApp')}</Link>
        </div>
      </div>

      <Section title="The problem">
        <p>One frost night can ruin a rabi crop. Forecasts are for a district, but a farmer needs to know what to do in one field, tonight, before dark. A text forecast is also hard to act on.</p>
      </Section>

      <Section title="Same night, opposite advice">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-white p-4 shadow"><b>Flowering mustard</b><p>Do not irrigate.</p></div>
          <div className="rounded-xl bg-white p-4 shadow"><b>Potato</b><p>Furrow irrigation has been reported to prevent frost damage.</p></div>
        </div>
        <p className="text-sm text-slate-600">Advice comes only from our advice table. Mustard rows cite a PAU bulletin; potato rows still have their source marked “to verify”.</p>
      </Section>

      <Section title="Paala and Meghdoot">
        <p>Meghdoot is the national agro-weather advisory app, with advice at district level. Paala does one narrow job: a frost score for one registered field, advice for its crop and stage, a Hindi voice note, a reply from the farmer, a reminder and a morning check. It does not replace Meghdoot. (We have not compared the two on real farms.)</p>
      </Section>

      <Section title="Replay: January 2023">
        <Replay />
      </Section>

      <Section title="Built on AWS">
        <p>EventBridge Scheduler (17:00 check), Lambda, Step Functions (waits for the 21:00 reminder and the 06:30 check), DynamoDB, Polly (hi-IN voice), S3, API Gateway, Amplify. Weather from Open-Meteo. Nothing is deployed yet.</p>
      </Section>

      <Section title="Limits">
        <ul className="list-disc space-y-1 pl-5">
          <li>Advice rows are drafts. Sources and Hindi wording still need checking.</li>
          <li>The replay uses a news-reported frost window, not station data, and a smoothed weather grid.</li>
          <li>Only mustard and potato. No push notification or SMS: the farmer opens the app.</li>
          <li>Tested on fakes of AWS, not on real AWS.</li>
        </ul>
      </Section>
    </main>
  )
}

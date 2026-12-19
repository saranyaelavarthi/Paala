import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Hero from '../Hero'
import { LangToggle } from '../components'
import { CROPS, DISTRICTS, useLang } from '../lib/i18n'
import { ICAR_URL, PAU_URL, sourceLabel } from '../lib/sources'
import Reveal from '../landing/Reveal'
import ReplayChart, { ChartLegend, type Night } from '../landing/ReplayChart'
import Timeline from '../landing/Timeline'
import { IrrigateIcon, MustardPlant, NoIrrigateIcon, PotatoPlant } from '../landing/Plants'

type District = {
  crop: string
  window: [string, string]
  window_nights: number
  warned_inside: string[]
  warned_outside: string[]
  missed: string[]
  nights: Night[]
  evidence: string
  evidence_strength: string
  source_url: string
}
type Replay = { truth_label: string; districts: Record<string, District> }

const Chip = ({ children, tone = 'plain' }: { children: React.ReactNode; tone?: 'plain' | 'bad' }) => (
  <span className={`rounded-full px-3 py-1 text-sm font-semibold ${tone === 'bad' ? 'bg-red-100 text-red-800' : 'bg-slate-100 text-slate-800'}`}>{children}</span>
)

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
  if (failed) return <p role="alert" className="rounded-xl bg-white/90 p-4 text-night">{t('rpFailed')}</p>
  if (!data) return <p className="rounded-xl bg-white/90 p-4 text-night">{t('loading')}</p>
  return (
    <div className="space-y-6">
      <p className="text-base text-slate-100 sm:text-lg">{lang === 'hi' ? t('rpTruth') : data.truth_label}</p>
      <div className="grid gap-5 xl:grid-cols-3">
        {Object.entries(data.districts).map(([name, d]) => (
          <article key={name} className="mx-auto w-full max-w-xl space-y-3 rounded-2xl xl:max-w-none bg-white/95 p-4 text-night shadow-lg">
            <h3 className="text-xl font-bold">
              {DISTRICTS.find((x) => x.value === name)?.[lang] ?? name}
              <span className="block text-sm font-normal text-slate-700">{CROPS.find((x) => x.value === d.crop)?.[lang] ?? d.crop}, {d.evidence_strength === 'weak' ? t('rpWeak') : t('rpReported')}</span>
            </h3>
            <ReplayChart nights={d.nights} window={d.window} />
            <div className="flex flex-wrap gap-2">
              <Chip>{t('rpInside')}: {d.warned_inside.length} {t('rpOf')} {d.window_nights}</Chip>
              <Chip tone="bad">{t('rpMissed')}: {d.missed.length}</Chip>
              <Chip>{t('rpOutside')}: {d.warned_outside.length}</Chip>
            </div>
          </article>
        ))}
      </div>
      <div className="space-y-3 rounded-2xl bg-white/95 p-4 text-night shadow-lg">
        <ChartLegend />
        <p className="text-sm text-slate-700">{t('rpRangeNote')}</p>
        <p className="text-base text-slate-800">{t('rpNote')}</p>
      </div>
      {/* the same numbers as a plain table, for screen readers */}
      <div className="sr-only">
        <table>
          <caption>{t('rpCaption')}</caption>
          <thead><tr><th scope="col">{t('rpDistrict')}</th><th scope="col">{t('rpInside')}</th><th scope="col">{t('rpMissed')}</th><th scope="col">{t('rpOutside')}</th></tr></thead>
          <tbody>
            {Object.entries(data.districts).map(([name, d]) => (
              <tr key={name}>
                <td>{DISTRICTS.find((x) => x.value === name)?.[lang] ?? name}, {CROPS.find((x) => x.value === d.crop)?.[lang] ?? d.crop}, {d.evidence_strength === 'weak' ? t('rpWeak') : t('rpReported')}</td>
                <td>{d.warned_inside.length} {t('rpOf')} {d.window_nights}</td>
                <td>{d.missed.length}</td>
                <td>{d.warned_outside.length}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// The page below the hero is one long sky: it starts at the hero's night colour and lightens
// a little in every section, ending in dawn yellow. Each section fades from its own colour to
// the next one, and its text colour is chosen for that colour.
const SKY = ['#0b1530', '#14214a', '#23306a', '#3a3f7c', '#8a6a93', '#d98f78', '#fde7a6']

function Section({ n, title, children, dark = false }: { n: number; title: string; children: React.ReactNode; dark?: boolean }) {
  return (
    <section style={{ background: `linear-gradient(to bottom, ${SKY[n]}, ${SKY[n + 1]})` }} className="relative overflow-hidden">
      <div className={`mx-auto max-w-5xl space-y-8 px-4 py-16 sm:py-24 ${dark ? 'text-night' : 'text-white'}`}>
        <Reveal><h2 className="text-4xl font-bold leading-tight sm:text-5xl">{title}</h2></Reveal>
        <Reveal className="space-y-8">{children}</Reveal>
      </div>
    </section>
  )
}

// A few fixed stars carried down from the hero, fading out. Decorative.
const STAR_DOTS = [[8, 12], [21, 40], [34, 18], [47, 55], [58, 10], [69, 36], [82, 22], [91, 52], [15, 70], [40, 82], [63, 74], [88, 88]]
function Stars() {
  return (
    <svg aria-hidden="true" focusable="false" className="pointer-events-none absolute inset-x-0 top-0 h-64 w-full opacity-70" viewBox="0 0 100 100" preserveAspectRatio="none" style={{ maskImage: 'linear-gradient(to bottom, #000, transparent)', WebkitMaskImage: 'linear-gradient(to bottom, #000, transparent)' }}>
      {STAR_DOTS.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={0.35} fill="#fff" className="hero-twinkle" style={{ animationDelay: `${(x % 5) * 0.4}s` }} />)}
    </svg>
  )
}

function Verdict({ plant, verdict, icon, label, note, sourceUrl }: { plant: React.ReactNode; verdict: string; icon: React.ReactNode; label: string; note?: string; sourceUrl: string }) {
  const { t, lang } = useLang()
  return (
    <article className="flex flex-col gap-4 rounded-3xl bg-white p-6 text-night shadow-xl sm:p-8">
      <div className="flex items-center gap-4">{plant}<h3 className="text-xl font-semibold leading-snug sm:text-2xl">{label}</h3></div>
      <p className="flex items-center gap-3 text-3xl font-extrabold leading-tight sm:text-4xl">{icon}{verdict}</p>
      {note && <p className="text-base text-slate-700">{note}</p>}
      <p className="mt-auto">
        <a href={sourceUrl} target="_blank" rel="noreferrer" className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-900 underline">{t('source')}: {sourceLabel(sourceUrl, lang)}</a>
      </p>
    </article>
  )
}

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

      <div className="relative">
        <Stars />
        <Section n={0} title={t('lpProblemTitle')}>
          <p className="max-w-3xl text-xl leading-relaxed sm:text-2xl">{t('lpProblem')}</p>
          <p className="max-w-3xl text-lg leading-relaxed text-slate-100 sm:text-xl">{t('lpRoles')}</p>
        </Section>
      </div>

      <Section n={1} title={t('lpOppTitle')}>
        <div className="grid gap-6 md:grid-cols-2">
          <Verdict plant={<MustardPlant />} label={t('lpOppMustard')} verdict={t('lpOppMustardVerdict')} icon={<NoIrrigateIcon />} sourceUrl={PAU_URL} />
          <Verdict plant={<PotatoPlant />} label={t('lpOppPotato')} verdict={t('lpOppPotatoVerdict')} icon={<IrrigateIcon />} note={t('lpOppPotatoAdvice')} sourceUrl={ICAR_URL} />
        </div>
        <p className="max-w-3xl text-base text-slate-100 sm:text-lg">{t('lpOppNote')}</p>
      </Section>

      <Section n={2} title={t('lpMegTitle')}>
        <p className="max-w-3xl text-xl leading-relaxed sm:text-2xl">{t('lpMeg')}</p>
      </Section>

      <Section n={3} title={t('lpReplayTitle')}>
        <Replay />
      </Section>

      <Section n={4} title={t('awsTitle')}>
        <Timeline />
        <p className="max-w-3xl rounded-2xl bg-white/90 p-4 text-base text-night sm:text-lg">{t('awsBody')}</p>
      </Section>

      <Section n={5} title={t('limitsTitle')} dark>
        <ul className="list-disc space-y-2 rounded-2xl bg-white/80 p-6 pl-10 text-base sm:text-lg">
          <li>{t('lpLimitDrafts')}</li>
          <li>{t('lpLimitReplay')}</li>
          <li>{t('lpLimitScope')}</li>
          <li>{t('limitLive')}</li>
        </ul>
      </Section>
    </main>
  )
}

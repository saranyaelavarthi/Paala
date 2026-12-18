import { useLang, type Key } from '../lib/i18n'

// One frost night, in order. Plain shapes and text badges; no vendor logos.
const STEPS: { time?: Key; title: Key; badges: string[] }[] = [
  { time: 'tlT1', title: 'tlCheck', badges: ['EventBridge Scheduler', 'Lambda'] },
  { title: 'tlAlert', badges: ['Step Functions', 'Polly', 'S3'] },
  { title: 'tlReply', badges: ['API Gateway', 'DynamoDB'] },
  { time: 'tlT4', title: 'tlRemind', badges: ['Step Functions'] },
  { time: 'tlT5', title: 'tlMorning', badges: ['Step Functions', 'Lambda'] },
  { title: 'tlSite', badges: ['Amplify'] },
]

export default function Timeline() {
  const { t } = useLang()
  return (
    <ol className="relative grid gap-6 lg:grid-cols-6 lg:gap-3" aria-label={t('tlAria')}>
      {/* the line that joins the steps: vertical on phones, horizontal on wide screens */}
      <span aria-hidden="true" className="absolute bottom-4 left-5 top-4 w-1 rounded bg-night/30 lg:bottom-auto lg:left-6 lg:right-6 lg:top-5 lg:h-1 lg:w-auto" />
      {STEPS.map((s, i) => (
        <li key={s.title} className="relative flex gap-4 lg:flex-col lg:gap-3">
          <span aria-hidden="true" className="z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-4 border-white bg-night text-lg font-bold text-white shadow">{i + 1}</span>
          <div className="min-w-0 rounded-xl bg-white/90 p-3 shadow lg:flex-1">
            {s.time && <p className="text-sm font-semibold text-amber-800">{t(s.time)}</p>}
            <p className="text-base font-bold leading-snug text-night">{t(s.title)}</p>
            <ul className="mt-2 flex flex-wrap gap-1">
              {s.badges.map((b) => <li key={b} className="rounded-full bg-night px-2 py-0.5 text-xs font-medium text-white">{b}</li>)}
            </ul>
          </div>
        </li>
      ))}
    </ol>
  )
}

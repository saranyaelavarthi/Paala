import { useEffect, useState } from 'react'
import { END, FROST_LINE, STAR_POINTS, scene } from './heroScene'
import { useLang } from './lib/i18n'

const FROZEN_MOMENT = 560 // still frame for reduced motion: after midnight, near the frost line
const PERIOD = 340 // ticks of 50 ms per night, like the design
const RUN = 300

export default function Hero() {
  const { t } = useLang()
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (reduced) return
    const id = setInterval(() => setTick((x) => x + 1), 50)
    return () => clearInterval(id)
  }, [reduced])

  const m = reduced ? FROZEN_MOMENT : (Math.min(1, (tick % PERIOD) / RUN)) * END
  const s = scene(m)
  const caption = {
    alert: t('heroAlert'),
    reply: s.temp <= 2.6 ? t('heroFrost') : t('heroReply'),
    morning: t('heroMorning'),
  }[s.stage]

  return (
    <div className="relative h-[26rem] w-full overflow-hidden" role="img" aria-label={t('heroLabel')}>
      <svg viewBox="0 0 360 300" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={s.top} />
            <stop offset="1" stopColor={s.bottom} />
          </linearGradient>
        </defs>
        <rect width="360" height="300" fill="url(#sky)" />
        <g opacity={s.stars} fill="#fff">
          {STAR_POINTS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={1.2} />)}
        </g>
        <circle cx="180" cy={s.sunY} r="26" fill="#FFD27A" opacity={s.sun} />
        <circle cx={s.moonX} cy={s.moonY} r="14" fill="#F4F1DE" opacity={s.moon} />
        <path d="M0 240 Q90 215 180 235 T360 228 V300 H0Z" fill="#101a2c" />
        <rect x="0" y="262" width="360" height="38" fill="#0b1220" />
        <rect x="0" y="262" width="360" height="38" fill="#BFE3FF" opacity={s.frost * 0.55} />
        <g stroke="#2d5a3a" strokeWidth="3" strokeLinecap="round">
          {Array.from({ length: 18 }, (_, i) => <line key={i} x1={10 + i * 20} y1="290" x2={10 + i * 20} y2="268" />)}
        </g>
      </svg>
      <div className="absolute right-4 top-16 rounded-xl bg-black/40 px-3 py-2 text-right text-white">
        <p className="text-2xl font-bold tabular-nums">{s.clock}</p>
        <p className={`text-lg tabular-nums ${s.temp <= FROST_LINE + 0.6 ? 'text-sky-200' : ''}`}>{s.temp.toFixed(1)} °C</p>
      </div>
      <p className="absolute inset-x-0 top-32 px-4 text-sm text-white/90" aria-live="off">{caption}</p>
    </div>
  )
}

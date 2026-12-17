import { useEffect, useState } from 'react'
import { END, FROST_LINE, STAR_POINTS, curve, scene } from './heroScene'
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
  const c = curve(m)
  const tag = { alert: t('heroTagAlert'), reply: t('heroTagReply'), morning: t('heroTagMorning') }[s.stage]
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
          {STAR_POINTS.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={1.2} className="hero-twinkle" style={{ animationDelay: `${(i % 5) * 0.4}s` }} />
          ))}
        </g>
        <circle cx="180" cy={s.sunY} r="26" fill="#FFD27A" opacity={s.sun} />
        <circle cx={s.moonX} cy={s.moonY} r="14" fill="#F4F1DE" opacity={s.moon} />
        <path d="M0 240 Q90 215 180 235 T360 228 V300 H0Z" fill="#101a2c" />
        <rect x="0" y="262" width="360" height="38" fill="#0b1220" />
        <rect x="0" y="262" width="360" height="38" fill="#BFE3FF" opacity={s.frost * 0.55} />
        <g opacity={s.lamp ? 1 : 0.15}>
          <circle cx="318" cy="238" r="22" fill="#FFD27A" opacity={s.lamp ? 0.3 : 0} />
          <rect x="316" y="236" width="3" height="30" fill="#0b1220" />
          <circle cx="317.5" cy="236" r="4" fill="#FFD27A" />
        </g>
        <g stroke="#2d5a3a" strokeWidth="3" strokeLinecap="round">
          {Array.from({ length: 18 }, (_, i) => <line key={i} x1={10 + i * 20} y1="290" x2={10 + i * 20} y2="268" />)}
        </g>
      </svg>
      <div className="absolute right-4 top-16 rounded-xl bg-black/40 px-3 py-2 text-right text-white">
        <p className="text-2xl font-bold tabular-nums">{s.clock}</p>
        <p className={`text-lg tabular-nums ${s.temp <= FROST_LINE + 0.6 ? 'text-sky-200' : ''}`}>{s.temp.toFixed(1)} °C</p>
      </div>
      <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-3">
        <div className="rounded-xl bg-white/90 px-3 py-2 text-slate-900 shadow transition-opacity" style={{ opacity: m >= 2 ? 1 : 0 }}>
          <p className="text-[10px] font-bold tracking-wider text-slate-500">{tag}</p>
          <p className="text-lg font-bold tabular-nums">{s.cardTime}</p>
          {s.stage === 'reply' && (
            <span className="mt-1 flex h-4 items-end gap-0.5" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((i) => (
                <span key={i} className="hero-wave w-1 rounded bg-sky-600" style={{ height: '100%', animationDelay: `${i * 0.15}s` }} />
              ))}
            </span>
          )}
        </div>
        <svg viewBox={`0 0 ${c.w} ${c.h}`} className="h-16 w-36 rounded-xl bg-black/40" aria-hidden="true">
          <line x1="0" x2={c.w} y1={c.frostY} y2={c.frostY} stroke="#9FE3FF" strokeDasharray="3 3" strokeWidth="0.8" />
          <polyline points={c.all} fill="none" stroke="#ffffff55" strokeWidth="1.2" />
          <polyline points={c.done} fill="none" stroke={s.temp <= 2.6 ? '#9FE3FF' : '#fff'} strokeWidth="1.8" />
          <circle cx={c.dotX} cy={c.dotY} r="3" fill={s.temp <= 2.6 ? '#9FE3FF' : '#fff'} />
        </svg>
      </div>
      <p className="absolute inset-x-0 top-32 px-4 text-sm text-white/90" aria-live="off">{caption}</p>
    </div>
  )
}

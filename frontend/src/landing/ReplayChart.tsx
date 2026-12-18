import { useLang } from '../lib/i18n'

export type Night = { date: string; tmin: number; warned: boolean }

// One district: nights 10-24 Jan as columns, the news frost window as a shaded band,
// minimum temperature as a line. Filled dot = warned inside the window, hollow dot = warned
// outside it, cross = a window night with no warning.
const FROM = '2023-01-10'
const TO = '2023-01-24'
// The drawing is 300 units wide, so on a phone (about 300 px of chart) 1 unit is about 1 px.
// Text is 14 units, which keeps it at 12 px or more down to a 320 px wide screen.
const W = 300, H = 184
const L = 24, R = 294, T = 10, B = 146
const LO = -1, HI = 14

export default function ReplayChart({ nights, window: win }: { nights: Night[]; window: [string, string] }) {
  const { t } = useLang()
  const rows = nights.filter((n) => n.date >= FROM && n.date <= TO)
  if (rows.length === 0) return null
  const colW = (R - L) / rows.length
  const x = (i: number) => L + (i + 0.5) * colW
  const y = (temp: number) => T + ((HI - temp) / (HI - LO)) * (B - T)
  const inWin = (d: string) => d >= win[0] && d <= win[1]
  const first = rows.findIndex((n) => inWin(n.date))
  const last = rows.length - 1 - [...rows].reverse().findIndex((n) => inWin(n.date))
  const line = rows.map((n, i) => `${x(i).toFixed(1)},${y(n.tmin).toFixed(1)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={t('rpChartAria')} style={{ fontFamily: 'inherit' }}>
      {rows.map((n, i) => i % 2 === 0 && <rect key={n.date} x={L + i * colW} y={T} width={colW} height={B - T} fill="#eef2f7" />)}
      {first >= 0 && <rect x={L + first * colW} y={T} width={(last - first + 1) * colW} height={B - T} fill="#f4a259" opacity={0.3} />}
      <line x1={L} x2={R} y1={y(0)} y2={y(0)} stroke="#64748b" strokeDasharray="3 3" strokeWidth={1} />
      <text x={0} y={y(0) - 4} fontSize={14} fill="#475569">0°</text>
      <polyline points={line} fill="none" stroke="#2b4a9a" strokeWidth={2} strokeLinejoin="round" />
      {rows.map((n, i) => {
        const cx = x(i), cy = y(n.tmin)
        if (n.warned && inWin(n.date)) return <circle key={n.date} cx={cx} cy={cy} r={4.5} fill="#0b1530" stroke="#fff" strokeWidth={1} />
        if (n.warned) return <circle key={n.date} cx={cx} cy={cy} r={4.5} fill="#fff" stroke="#0b1530" strokeWidth={2} />
        if (inWin(n.date)) return <path key={n.date} d={`M${cx - 4} ${cy - 4} L${cx + 4} ${cy + 4} M${cx + 4} ${cy - 4} L${cx - 4} ${cy + 4}`} stroke="#b91c1c" strokeWidth={2.5} strokeLinecap="round" />
        return <circle key={n.date} cx={cx} cy={cy} r={1.8} fill="#2b4a9a" />
      })}
      {rows.map((n, i) => <text key={n.date} x={x(i)} y={B + 17} fontSize={14} textAnchor="middle" fill="#334155">{Number(n.date.slice(8, 10))}</text>)}
      <text x={(L + R) / 2} y={H - 3} fontSize={14} textAnchor="middle" fill="#334155">{t('rpMonth')}</text>
    </svg>
  )
}

export function ChartLegend() {
  const { t } = useLang()
  const item = 'flex items-center gap-2'
  return (
    <ul className="grid gap-1 text-sm text-slate-700 sm:grid-cols-2" aria-label={t('rpLegend')}>
      <li className={item}><svg width="22" height="12" aria-hidden="true"><line x1="0" x2="22" y1="6" y2="6" stroke="#2b4a9a" strokeWidth="2" /></svg>{t('rpLegTemp')}</li>
      <li className={item}><svg width="22" height="12" aria-hidden="true"><rect width="22" height="12" fill="#f4a259" opacity="0.4" /></svg>{t('rpLegWindow')}</li>
      <li className={item}><svg width="22" height="12" aria-hidden="true"><circle cx="11" cy="6" r="4.5" fill="#0b1530" /></svg>{t('rpLegWarnIn')}</li>
      <li className={item}><svg width="22" height="12" aria-hidden="true"><circle cx="11" cy="6" r="4" fill="#fff" stroke="#0b1530" strokeWidth="2" /></svg>{t('rpLegWarnOut')}</li>
      <li className={item}><svg width="22" height="12" aria-hidden="true"><path d="M7 2 L15 10 M15 2 L7 10" stroke="#b91c1c" strokeWidth="2.5" strokeLinecap="round" /></svg>{t('rpLegMissed')}</li>
    </ul>
  )
}

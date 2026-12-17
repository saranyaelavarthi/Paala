// Dusk-to-dawn scene state. m = minutes after 17:00 (0..810, so 17:00 -> 06:30).
export const END = 810
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const mix = (a: string, b: string, t: number) => {
  const x = hex(a), y = hex(b)
  return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], t))).join(',')})`
}
function seg(pts: number[][], x: number): number {
  for (let i = 1; i < pts.length; i++) {
    if (x <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (x - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]))
  }
  return pts[pts.length - 1][1]
}

const SKY: [number, string, string][] = [
  [0, '#E8875A', '#FFD3A1'], [90, '#6E4A9A', '#E58A8A'], [200, '#141B45', '#3A3F7A'],
  [420, '#070B22', '#141C46'], [690, '#0C1336', '#2A2E66'], [760, '#3C3F86', '#C88BA6'], [810, '#F2A88C', '#FFE6C4'],
]
export const TEMPS = [[0, 14], [180, 9], [360, 5], [540, 2.6], [690, 1.4], [750, 1.6], [810, 3]]
export const FROST_LINE = 2

export function scene(m: number) {
  m = Math.max(0, Math.min(END, m))
  let i = 1
  while (i < SKY.length - 1 && m > SKY[i][0]) i++
  const t = Math.max(0, Math.min(1, (m - SKY[i - 1][0]) / (SKY[i][0] - SKY[i - 1][0])))
  const temp = seg(TEMPS, m)
  const dark = seg([[0, 0], [120, 0.5], [260, 0.72], [700, 0.72], [780, 0.35], [810, 0.1]], m)
  const total = 17 * 60 + m
  const pad = (n: number) => String(Math.floor(n)).padStart(2, '0')
  const moonT = Math.max(0, Math.min(1, (m - 110) / 640))
  return {
    top: mix(SKY[i - 1][1], SKY[i][1], t),
    bottom: mix(SKY[i - 1][2], SKY[i][2], t),
    stars: Math.max(0, (dark - 0.35) / 0.37),
    sun: seg([[0, 1], [100, 0], [790, 0], [810, 0.9]], m),
    sunY: seg([[0, 130], [100, 290], [810, 290]], m),
    moon: m > 110 && m < 790 ? 1 : 0,
    moonX: lerp(40, 320, moonT),
    moonY: 150 - Math.sin(moonT * Math.PI) * 110,
    frost: Math.max(0, Math.min(1, (4.2 - temp) / 2.4)),
    temp,
    clock: `${pad((total / 60) % 24)}:${pad(total % 60)}`,
    lamp: m > 60 && m < 790,
    cardTime: m >= 765 ? '06:30' : m >= 160 ? '19:40' : '17:02',
    stage: m >= 765 ? 'morning' : m >= 160 ? 'reply' : 'alert',
  }
}

export const STAR_POINTS = [[20, 20], [60, 50], [95, 15], [130, 45], [170, 25], [210, 60], [250, 18], [290, 42], [330, 22], [45, 90], [150, 80], [270, 85], [310, 70]]

// Temperature curve for the small chart. Returns points for the whole night and for the part done so far.
export function curve(m: number, w = 140, h = 56) {
  const y = (v: number) => 6 + ((14 - v) / 14) * (h - 12)
  const x = (mm: number) => (mm / END) * w
  const all: string[] = []
  for (let mm = 0; mm <= END; mm += 15) all.push(`${x(mm).toFixed(1)},${y(seg(TEMPS, mm)).toFixed(1)}`)
  const done: string[] = []
  for (let mm = 0; mm <= m; mm += 15) done.push(`${x(mm).toFixed(1)},${y(seg(TEMPS, mm)).toFixed(1)}`)
  done.push(`${x(m).toFixed(1)},${y(seg(TEMPS, m)).toFixed(1)}`)
  return { all: all.join(' '), done: done.join(' '), dotX: x(m), dotY: y(seg(TEMPS, m)), frostY: y(FROST_LINE), w, h }
}

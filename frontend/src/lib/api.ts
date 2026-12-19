import type { SavedField } from './store'
import { ICAR_URL, PAU_URL, sourceLabel } from './sources'
import type { Signals } from './signals'

export type Alert = {
  risk: { score: number; level: 'high' | 'medium' | 'low' }
  signals?: Signals | null
  advice_hi: string
  advice_en: string
  source_url: string
  advice_verified: boolean
  audio_url?: string | null
  status: string
  reply: string | null
  replay?: { notice_hi: string; notice_en: string; station: string } | null
}
export type TonightResponse = {
  field_id: string
  alert_date: string
  alert: Alert | null
  share?: { text: string; whatsapp_url: string }
}
export type RegisterInput = { lat: number; lon: number; crop: string; stage: string; district: string }
export type Choice = 'irrigated' | 'covered' | 'skipped'

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

const env = import.meta.env
export const isMock = (): boolean => env.VITE_MOCK === '1' || !env.VITE_API_URL

// ---- mock (sample data; advice text is copied from rules/advice.csv) ----
const MOCK_ADVICE: Record<string, { hi: string; en: string; src: string }> = {
  'mustard/flowering': {
    hi: 'आज रात पाला पड़ने की संभावना है। फूल वाली सरसों में सिंचाई न करें।',
    en: 'Frost is likely tonight. Do not irrigate the flowering mustard.',
    src: PAU_URL,
  },
  'potato/tuber_bulking': {
    hi: 'आज रात पाला पड़ने की संभावना है। आलू में कूँड़ (नाली) से सिंचाई करने पर पाले का नुकसान काफ़ी हद तक रुकता है, ऐसा बताया गया है।',
    en: 'Frost is likely tonight. Furrow irrigation has been reported to prevent frost damage in potato to a large extent.',
    src: ICAR_URL,
  },

}

// Real 16 Jan 2023 values (see backend/rules/replay_2023_01_16.json): Jalandhar 76 high, Hanumangarh 68 medium.
const MOCK_REPLAY = {
  jalandhar: { score: 76, level: 'high' as const, en: 'Jalandhar', hi: 'जालंधर', signals: { min_temp_c: 1.2, cloud_cover_pct: 0, wind_kmh: 6.8, dew_point_c: 0.8 } },
  hanumangarh: { score: 68, level: 'medium' as const, en: 'Hanumangarh', hi: 'हनुमानगढ़', signals: { min_temp_c: 3.6, cloud_cover_pct: 0, wind_kmh: 6.8, dew_point_c: -1.2 } },
}

// Same re-wording the backend does for a replay night (backend/handlers/replay_field.py).
function pastTense(a: { hi: string; en: string }) {
  const hiP = 'आज रात पाला पड़ने की संभावना है। '
  const enP = 'Frost is likely tonight. '
  return {
    hi: a.hi.startsWith(hiP) ? 'उस रात पाला पड़ने की संभावना थी। उस समय सलाह यह होती: ' + a.hi.slice(hiP.length) : 'उस रात की सलाह: ' + a.hi,
    en: 'On that night frost was likely. The advice then would have been: ' + (a.en.startsWith(enP) ? a.en.slice(enP.length) : a.en).replace('this evening', 'that evening'),
  }
}

function mockTonight(f: SavedField): TonightResponse {
  const base = MOCK_ADVICE[`${f.crop}/${f.stage}`] ?? MOCK_ADVICE['mustard/flowering']
  const reply = localStorage.getItem(`paala.mock.reply.${f.field_id}`)
  const rp = localStorage.getItem(`paala.mock.replay.${f.field_id}`) ? MOCK_REPLAY[f.crop === 'potato' ? 'jalandhar' : 'hanumangarh'] : null
  const a = rp ? { ...base, ...pastTense(base) } : base
  return {
    field_id: f.field_id,
    alert_date: new Date().toISOString().slice(0, 10),
    alert: {
      risk: rp ? { score: rp.score, level: rp.level } : { score: 75, level: 'high' },
      signals: rp ? rp.signals : { min_temp_c: 1.5, cloud_cover_pct: 10, wind_kmh: 4, dew_point_c: 5 },
      replay: rp && {
        station: rp.en.toLowerCase(),
        notice_en: `Replay: real weather from 16 Jan 2023, ${rp.en}. Not tonight's forecast.`,
        notice_hi: `रीप्ले: यह 16 जनवरी 2023 का असली मौसम है, ${rp.hi}। आज रात का पूर्वानुमान नहीं है।`,
      },
      advice_hi: a.hi,
      advice_en: a.en,
      source_url: a.src,
      advice_verified: !a.src.includes('TO VERIFY'),
      audio_url: null,
      status: reply ? 'replied' : 'sent',
      reply,
    },
    share: { text: `${a.hi}\n${a.en}\nस्रोत / Source: ${sourceLabel(a.src, 'en')}\n${a.src}`, whatsapp_url: `https://wa.me/?text=${encodeURIComponent(a.hi)}` },
  }
}

const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms))

// ---- real API ----
async function call<T>(path: string, init: RequestInit & { token?: string } = {}): Promise<T> {
  const base = String(env.VITE_API_URL).replace(/\/$/, '')
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (init.token) headers['X-Field-Token'] = init.token
  let r: Response
  try {
    r = await fetch(base + path, { ...init, headers })
  } catch {
    // no answer at all: offline, or the browser blocked the reply (for example CORS)
    throw new ApiError(0, 'network')
  }
  const data = await r.json().catch(() => ({}))
  if (!r.ok) throw new ApiError(r.status, data.error || r.statusText)
  return data as T
}

export async function registerField(input: RegisterInput): Promise<{ field_id: string; token: string }> {
  if (isMock()) {
    await wait()
    return { field_id: crypto.randomUUID(), token: Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('') }
  }
  return call('/fields', { method: 'POST', body: JSON.stringify(input) })
}

export async function getTonight(f: SavedField): Promise<TonightResponse> {
  if (isMock()) {
    await wait()
    return mockTonight(f)
  }
  return call(`/fields/${f.field_id}/alert`, { token: f.token })
}

export async function sendReply(f: SavedField, choice: Choice, alertDate?: string): Promise<void> {
  if (isMock()) {
    await wait()
    localStorage.setItem(`paala.mock.reply.${f.field_id}`, choice)
    return
  }
  await call(`/alerts/${f.field_id}/reply`, {
    method: 'POST',
    token: f.token,
    body: JSON.stringify({ choice, alert_date: alertDate }),
  })
}

// Starts a clearly labelled replay of 16 Jan 2023. The alert then arrives a few seconds later.
export async function startReplay(f: SavedField): Promise<void> {
  if (isMock()) {
    await wait()
    localStorage.setItem(`paala.mock.replay.${f.field_id}`, '1')
    localStorage.removeItem(`paala.mock.reply.${f.field_id}`)
    return
  }
  await call(`/fields/${f.field_id}/replay`, { method: 'POST', token: f.token, body: '{}' })
}

export type Morning = 'yes' | 'no' | 'not_sure'

// The answer is also kept on the phone so the screen shows "thanks" after a reload.
export async function sendMorning(f: SavedField, answer: Morning, date: string): Promise<void> {
  if (isMock()) {
    await wait()
  } else {
    await call(`/alerts/${f.field_id}/morning`, {
      method: 'POST',
      token: f.token,
      body: JSON.stringify({ answer, alert_date: date }),
    })
  }
  localStorage.setItem(`paala.morning.${f.field_id}.${date}`, answer)
}
export function loadMorning(f: SavedField, date: string): Morning | null {
  return localStorage.getItem(`paala.morning.${f.field_id}.${date}`) as Morning | null
}

import { DISTRICTS, translate, type Lang } from './i18n'
import { sourceLabel } from './sources'
import type { Alert } from './api'

const districtName = (v: string | undefined, lang: Lang) => DISTRICTS.find((d) => d.value === v)?.[lang] ?? v ?? ''

// Four short lines, in the current language only:
// 1 replay notice (or date and district), 2 risk, 3 advice, 4 source label and link.
// Never contains the private field link or token.
export function shareText(lang: Lang, a: Alert, alertDate: string, district: string): string {
  const t = (k: Parameters<typeof translate>[1]) => translate(lang, k)
  const line1 = a.replay
    ? t('shReplay').replace('{d}', districtName(a.replay.station, lang))
    : [`${t('shWarning')} ${alertDate}`, districtName(district, lang)].filter(Boolean).join(', ')
  const line2 = `${t('risk')}: ${t(a.risk.level)} (${a.risk.score}/100)`
  const line3 = lang === 'hi' ? a.advice_hi : a.advice_en
  const url = a.source_url.startsWith('http') ? ` ${a.source_url}` : ''
  const line4 = `${t('source')}: ${sourceLabel(a.source_url, lang)}${url}`
  return [line1, line2, line3, line4].join('\n')
}

// Fetch the voice note as a file. Returns null on any failure (for example no CORS rule).
export async function loadVoiceFile(url: string): Promise<File | null> {
  try {
    const r = await fetch(url)
    if (!r.ok) return null
    return new File([await r.blob()], 'paala-voice.mp3', { type: 'audio/mpeg' })
  } catch {
    return null
  }
}

// Share the mp3 and the text together when the phone allows it. Returns false when it cannot,
// so the caller can fall back to the text share. A cancelled share counts as done.
export async function shareVoice(file: File | null, text: string): Promise<boolean> {
  try {
    if (!file || !navigator.canShare?.({ files: [file] })) return false
    await navigator.share({ files: [file], text })
    return true
  } catch (e) {
    return e instanceof DOMException && e.name === 'AbortError'
  }
}

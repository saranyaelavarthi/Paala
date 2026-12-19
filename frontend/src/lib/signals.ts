import { translate, type Lang } from './i18n'

export type Signals = { min_temp_c: number; cloud_cover_pct: number; wind_kmh: number; dew_point_c: number }

const deg = (n: number) => `${Number(n.toFixed(1))} °C`

// One short line with the four numbers the score used, in words. Descriptions only; the score itself is not changed.
export function signalsLine(lang: Lang, s: Signals): string {
  const t = (k: Parameters<typeof translate>[1]) => translate(lang, k)
  const sky = s.cloud_cover_pct <= 20 ? t('sigClear') : s.cloud_cover_pct <= 50 ? t('sigPartly') : t('sigCloudy')
  const wind = s.wind_kmh <= 10 ? t('sigLight') : s.wind_kmh <= 20 ? t('sigModerate') : t('sigStrong')
  return [`${t('sigMin')} ${deg(s.min_temp_c)}`, sky, wind, `${t('sigDew')} ${deg(s.dew_point_c)}`].join(', ')
}

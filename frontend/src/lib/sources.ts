// Short readable names for the advice sources. The full URL is only the link target.
// Keep in step with SOURCE_LABELS in backend/advice.py.
export const PAU_URL = 'https://www.krishijagran.com/agriculture-world/pau-issues-advisory-for-farmers-warns-against-upcoming-cold-wave-week/'
export const ICAR_URL = 'https://epubs.icar.org.in/index.php/IndFarm/article/view/49947'

const LABELS: Record<string, { en: string; hi: string }> = {
  [PAU_URL]: { en: 'PAU advisory (via Krishi Jagran)', hi: 'PAU सलाह (कृषि जागरण के ज़रिए)' },
  [ICAR_URL]: { en: 'ICAR Indian Farming, CPRI scientists (2014)', hi: 'ICAR इंडियन फ़ार्मिंग, CPRI वैज्ञानिक (2014)' },
}

export function sourceLabel(url: string, lang: 'hi' | 'en'): string {
  return LABELS[url]?.[lang] ?? url
}

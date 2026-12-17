import hi from '../i18n/hi.json'
import en from '../i18n/en.json'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

export type Lang = 'hi' | 'en'

// Hindi is the default. Strings live in src/i18n/hi.json and en.json. Hindi is a first draft and needs a native speaker.
const S = Object.fromEntries(
  Object.keys(hi).map((k) => [k, { hi: (hi as Record<string, string>)[k], en: (en as Record<string, string>)[k] }]),
)

export type Key = keyof typeof hi

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: Key) => string }
const LangCtx = createContext<Ctx | null>(null)

export function translate(lang: Lang, k: Key): string {
  return S[k as string][lang]
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem('paala.lang') === 'en' ? 'en' : 'hi'))
  useEffect(() => { document.documentElement.lang = lang }, [lang])
  const setLang = (l: Lang) => {
    localStorage.setItem('paala.lang', l)
    document.documentElement.lang = l
    setLangState(l)
  }
  return <LangCtx.Provider value={{ lang, setLang, t: (k) => translate(lang, k) }}>{children}</LangCtx.Provider>
}

export function useLang(): Ctx {
  const c = useContext(LangCtx)
  if (!c) throw new Error('LangProvider missing')
  return c
}

// Crop and stage names. Only pairs that exist in rules/advice.csv.
export const STAGES: Record<string, { value: string; hi: string; en: string }[]> = {
  mustard: [
    { value: 'seedling', hi: 'अंकुर', en: 'Seedling' },
    { value: 'vegetative', hi: 'बढ़वार', en: 'Vegetative' },
    { value: 'flowering', hi: 'फूल आना', en: 'Flowering' },
    { value: 'pod', hi: 'फली बनना', en: 'Pod' },
  ],
  potato: [
    { value: 'emergence', hi: 'अंकुरण', en: 'Emergence' },
    { value: 'vegetative', hi: 'बढ़वार', en: 'Vegetative' },
    { value: 'tuber_bulking', hi: 'कंद बनना', en: 'Tuber bulking' },
    { value: 'maturity', hi: 'पकना', en: 'Maturity' },
  ],
}
export const CROPS = [
  { value: 'mustard', hi: 'सरसों', en: 'Mustard' },
  { value: 'potato', hi: 'आलू', en: 'Potato' },
]
export const DISTRICTS = [
  { value: 'hanumangarh', hi: 'हनुमानगढ़', en: 'Hanumangarh', lat: 29.58, lon: 74.32 },
  { value: 'bharatpur', hi: 'भरतपुर', en: 'Bharatpur', lat: 27.22, lon: 77.49 },
  { value: 'jalandhar', hi: 'जालंधर', en: 'Jalandhar', lat: 31.33, lon: 75.58 },
]

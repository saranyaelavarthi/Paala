import { createContext, useContext, useState, type ReactNode } from 'react'

export type Lang = 'hi' | 'en'

// Hindi is the default. These strings are first drafts and need a native speaker to review.
const S = {
  appName: { hi: 'पाला', en: 'Paala' },
  toggle: { hi: 'English', en: 'हिंदी' },
  myFields: { hi: 'मेरे खेत', en: 'My fields' },
  addField: { hi: 'खेत जोड़ें', en: 'Add a field' },
  noFields: { hi: 'अभी कोई खेत नहीं जुड़ा है।', en: 'No field added yet.' },
  register: { hi: 'खेत दर्ज करें', en: 'Register a field' },
  district: { hi: 'ज़िला', en: 'District' },
  districtPick: { hi: 'ज़िला चुनें', en: 'Pick a district' },
  useLocation: { hi: 'मेरी लोकेशन इस्तेमाल करें', en: 'Use my location' },
  locationSet: { hi: 'लोकेशन मिल गई', en: 'Location set' },
  locationFail: { hi: 'लोकेशन नहीं मिली। ज़िला चुनें।', en: 'Could not get location. Pick a district.' },
  crop: { hi: 'फ़सल', en: 'Crop' },
  stage: { hi: 'अवस्था', en: 'Stage' },
  save: { hi: 'दर्ज करें', en: 'Register' },
  needAll: { hi: 'ज़िला/लोकेशन, फ़सल और अवस्था चुनें।', en: 'Pick a location, crop and stage.' },
  privateLink: { hi: 'आपका निजी लिंक', en: 'Your private link' },
  privateLinkNote: {
    hi: 'यह लिंक सिर्फ़ अभी दिख रहा है। इसे सहेज लें। खो गया तो खेत दोबारा दर्ज करना होगा।',
    en: 'This link is shown only now. Save it. If it is lost, register the field again.',
  },
  copy: { hi: 'लिंक कॉपी करें', en: 'Copy link' },
  copied: { hi: 'कॉपी हो गया', en: 'Copied' },
  whatsapp: { hi: 'WhatsApp पर भेजें', en: 'Share on WhatsApp' },
  openField: { hi: 'आज रात देखें', en: 'See tonight' },
  tonight: { hi: 'आज रात', en: 'Tonight' },
  loading: { hi: 'लोड हो रहा है…', en: 'Loading…' },
  error: { hi: 'कुछ गड़बड़ हुई। दोबारा कोशिश करें।', en: 'Something went wrong. Try again.' },
  retry: { hi: 'दोबारा कोशिश करें', en: 'Try again' },
  noAlert: { hi: 'आज रात पाले की चेतावनी नहीं है।', en: 'No frost warning tonight.' },
  risk: { hi: 'पाले का ख़तरा', en: 'Frost risk' },
  high: { hi: 'अधिक', en: 'High' },
  medium: { hi: 'मध्यम', en: 'Medium' },
  low: { hi: 'कम', en: 'Low' },
  advice: { hi: 'सलाह', en: 'Advice' },
  source: { hi: 'स्रोत', en: 'Source' },
  unverified: { hi: 'यह सलाह अभी जाँची नहीं गई है।', en: 'This advice is not verified yet.' },
  listen: { hi: 'आवाज़ में सुनें', en: 'Listen' },
  whatDidYouDo: { hi: 'आपने क्या किया?', en: 'What did you do?' },
  irrigated: { hi: 'सिंचाई की', en: 'Irrigated' },
  covered: { hi: 'ढका', en: 'Covered' },
  skipped: { hi: 'कुछ नहीं किया', en: 'Skipped' },
  replied: { hi: 'आपका जवाब दर्ज हो गया:', en: 'Your reply is saved:' },
  closed: { hi: 'जवाब की समय सीमा ख़त्म हो गई।', en: 'The reply window has closed.' },
  morning: { hi: 'सुबह की जाँच', en: 'Morning check' },
  morningQ: { hi: 'क्या फ़सल को पाले से नुकसान दिखा?', en: 'Do you see frost damage on the crop?' },
  yes: { hi: 'हाँ', en: 'Yes' },
  no: { hi: 'नहीं', en: 'No' },
  unsure: { hi: 'पता नहीं', en: 'Not sure' },
  thanks: { hi: 'धन्यवाद। आपका जवाब दर्ज हुआ।', en: 'Thank you. Your answer is saved.' },
  morningLocal: { hi: 'अभी यह जवाब सिर्फ़ इसी फ़ोन में रखा गया है।', en: 'For now this answer is kept on this phone only.' },
  remove: { hi: 'हटाएँ', en: 'Remove' },
  mockBanner: { hi: 'डेमो डेटा', en: 'Demo data' },
  back: { hi: 'वापस', en: 'Back' },
  volunteerHint: {
    hi: 'आप कई किसानों के खेत इसी फ़ोन से जोड़ सकते हैं।',
    en: 'You can add many farmers’ fields on this phone.',
  },
  label: { hi: 'किसान का नाम या निशान (सिर्फ़ इस फ़ोन पर)', en: 'Farmer label (kept on this phone only)' },
  openApp: { hi: 'ऐप खोलें', en: 'Open the app' },
} as const

export type Key = keyof typeof S

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: Key) => string }
const LangCtx = createContext<Ctx | null>(null)

export function translate(lang: Lang, k: Key): string {
  return S[k][lang]
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem('paala.lang') === 'en' ? 'en' : 'hi'))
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

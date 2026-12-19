import { Link, Outlet } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useLang } from './lib/i18n'
import { isMock } from './lib/api'

export function LangToggle() {
  const { t, setLang, lang } = useLang()
  return (
    <button type="button" lang={lang === 'hi' ? 'en' : 'hi'} className="min-h-11 rounded-full border border-slate-300 bg-white px-4 py-2 text-base font-medium text-slate-900" onClick={() => setLang(lang === 'hi' ? 'en' : 'hi')}>
      {t('toggle')}
    </button>
  )
}

// Decorative stars for the night-sky header band, same dots as the landing page.
const BAND_STARS = [[8, 20], [22, 70], [38, 30], [52, 75], [63, 18], [74, 60], [88, 28], [95, 72]]
function SkyStars() {
  return (
    <svg aria-hidden="true" focusable="false" className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
      {BAND_STARS.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={0.6} fill="#fff" className="hero-twinkle" style={{ animationDelay: `${(x % 5) * 0.4}s` }} />)}
    </svg>
  )
}

export function AppShell() {
  const { t } = useLang()
  return (
    <div className="mx-auto min-h-screen w-full max-w-md px-4 pb-32">
      <a href="#main" className="skip-link" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus() }}>{t('skip')}</a>
      <header className="-mx-4 mb-4 bg-gradient-to-b from-[#0b1530] via-[#14214a] to-[#3a3f7c] px-4 py-3 text-white">
        <div className="relative flex items-center justify-between">
          <SkyStars />
          <Link to="/app" className="relative text-2xl font-bold"><span aria-hidden="true">❄ </span>{t('appName')}</Link>
          <span className="relative"><LangToggle /></span>
        </div>
        <div aria-hidden="true" className="-mx-4 mt-3 h-1.5 bg-gradient-to-r from-[#3a3f7c] via-[#d98f78] to-[#fde7a6]" />
      </header>
      {isMock() && <p className="mb-3 rounded-lg bg-amber-100 px-3 py-1 text-center text-sm text-amber-900">{t('mockBanner')}</p>}
      <main id="main" tabIndex={-1} className="outline-none"><Outlet /></main>
    </div>
  )
}

export function Loading() {
  const { t } = useLang()
  return <p role="status" className="py-8 text-center text-lg text-slate-700">{t('loading')}</p>
}

export function ErrorBox({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  const { t, lang } = useLang()
  return (
    <div role="alert" className="space-y-3 rounded-xl border border-red-300 bg-red-50 p-4">
      <p className="text-lg text-red-900">{t('error')}</p>
      {message && (lang === 'en' || !/[A-Za-z]/.test(message)) && <p className="text-sm text-red-800">{message}</p>}
      {onRetry && <button className="btn-ghost" onClick={onRetry}>{t('retry')}</button>}
    </div>
  )
}

export function Card({ children }: { children: ReactNode }) {
  return <div className="space-y-3 rounded-2xl bg-white p-4 shadow">{children}</div>
}

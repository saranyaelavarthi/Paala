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

export function AppShell() {
  const { t } = useLang()
  return (
    <div className="mx-auto min-h-screen w-full max-w-md px-4 pb-10">
      <a href="#main" className="skip-link" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus() }}>{t('skip')}</a>
      <header className="flex items-center justify-between py-4">
        <Link to="/app" className="text-2xl font-bold text-night"><span aria-hidden="true">❄ </span>{t('appName')}</Link>
        <LangToggle />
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

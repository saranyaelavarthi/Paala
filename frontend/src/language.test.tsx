import { describe, expect, it, beforeEach, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import replayData from '../public/replay.json'
import hiText from './i18n/hi.json'
import enText from './i18n/en.json'
import { addField } from './lib/store'
import { LangProvider } from './lib/i18n'
import Landing from './pages/Landing'
import Demo from './pages/Demo'
import Fields from './pages/Fields'
import Register from './pages/Register'
import AlertPage from './pages/Alert'
import MorningPage from './pages/Morning'

// Names that stay in Latin script in the Hindi screens (service and organisation names).
const KEEP = new Set(['AWS', 'EventBridge', 'Scheduler', 'Lambda', 'Step', 'Functions', 'DynamoDB', 'Polly', 'S3', 'API', 'Gateway', 'Amplify',
  'Open', 'Meteo', 'PAU', 'ICAR', 'CPRI', 'SMS', 'WhatsApp', 'Down', 'To', 'Earth', 'English', 'ap', 'south'])

function visibleStrings(root: HTMLElement): string[] {
  const out: string[] = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) out.push(walker.currentNode.textContent ?? '')
  root.querySelectorAll('[aria-label],[title],[placeholder],[alt]').forEach((el) => {
    for (const a of ['aria-label', 'title', 'placeholder', 'alt']) { const v = el.getAttribute(a); if (v) out.push(v) }
  })
  return out
}
const latinWords = (xs: string[]) => xs.join(' ').replace(/https?:\/\/\S+/g, '').match(/[A-Za-z]{2,}/g)?.filter((w) => !KEEP.has(w)) ?? []
const devanagari = (xs: string[]) => xs.join(' ').match(/[\u0900-\u097F]+/g)?.filter((w) => w !== 'हिंदी') ?? []

const replayJson = JSON.stringify(replayData)
beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal('fetch', vi.fn(async () => new Response(replayJson)))
})

function screens(lang: 'hi' | 'en') {
  localStorage.setItem('paala.lang', lang)
  addField({ field_id: 'f1', token: 't', district: 'hanumangarh', crop: 'mustard', stage: 'flowering', label: lang === 'hi' ? 'रामू' : 'Ramu' })
  const wrap = (path: string, el: React.ReactNode, route = path) => (
    <LangProvider><MemoryRouter initialEntries={[path]}><Routes><Route path={route} element={el} /></Routes></MemoryRouter></LangProvider>
  )
  return {
    landing: wrap('/', <Landing />),
    demo: wrap('/demo', <Demo />),
    fields: wrap('/app', <Fields />),
    register: wrap('/app/register', <Register />),
    alert: wrap('/app/field/f1', <AlertPage />, '/app/field/:id'),
    morning: wrap('/app/field/f1/morning', <MorningPage />, '/app/field/:id/morning'),
  }
}

describe.each(['hi', 'en'] as const)('every screen is fully in %s', (lang) => {
  for (const name of ['landing', 'demo', 'fields', 'register', 'alert', 'morning'] as const) {
    it(name, async () => {
      const { container } = render(screens(lang)[name])
      if (name === 'landing') await screen.findByRole('table', { hidden: true })
      if (name === 'alert') await waitFor(() => expect(container.querySelector('audio, button')).toBeTruthy())
      await new Promise((r) => setTimeout(r, 50))
      const s = visibleStrings(container)
      if (lang === 'hi') expect(latinWords(s)).toEqual([])
      else expect(devanagari(s)).toEqual([])
    })
  }
  it('demo: normal steps, then the replay view and its steps', () => {
    const { container } = render(screens(lang).demo)
    const L = lang === 'hi' ? hiText : enText
    const seen: string[] = visibleStrings(container)
    fireEvent.click(screen.getByRole('button', { name: L.replayBtn }))
    for (let i = 0; i < 3; i++) {
      seen.push(...visibleStrings(container))
      const next = screen.queryByRole('button', { name: L.demoNext })
      if (next) fireEvent.click(next)
    }
    expect(seen.join(' ')).toContain(L.demoReplayNotice)
    if (lang === 'hi') expect(latinWords(seen)).toEqual([])
    else expect(devanagari(seen)).toEqual([])
  })
  it('missing-field errors are in the chosen language', () => {
    localStorage.setItem('paala.lang', lang)
    const L = lang === 'hi' ? hiText : enText
    const { container } = render(
      <LangProvider><MemoryRouter initialEntries={['/app/field/none']}><Routes><Route path="/app/field/:id" element={<AlertPage />} /></Routes></MemoryRouter></LangProvider>,
    )
    expect(container.textContent).toContain(L.fieldMissing)
    const s = visibleStrings(container)
    if (lang === 'hi') expect(latinWords(s)).toEqual([])
  })
})

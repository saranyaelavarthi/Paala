import { describe, expect, it, beforeEach } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { scene, END } from './heroScene'
import { addField, getField, loadFields, privateLink, removeField } from './lib/store'
import { LangProvider, STAGES } from './lib/i18n'
import AlertPage from './pages/Alert'
import Demo from './pages/Demo'
import hi from './i18n/hi.json'

beforeEach(() => localStorage.clear())

describe('hero scene', () => {
  it('goes from dusk to a cold, frosty night to morning', () => {
    expect(scene(0).clock).toBe('17:00')
    expect(scene(END).clock).toBe('06:30')
    expect(scene(0).frost).toBe(0)
    expect(scene(600).frost).toBeGreaterThan(0.5)
    expect(scene(600).stars).toBeGreaterThan(0.9)
  })
})

describe('saved fields', () => {
  it('keeps several fields and builds a private link with the token', () => {
    const a = { field_id: 'a', token: 'tok-a', district: 'jalandhar', crop: 'potato', stage: 'tuber_bulking' }
    addField(a)
    addField({ ...a, field_id: 'b', token: 'tok-b' })
    expect(loadFields()).toHaveLength(2)
    expect(privateLink(a, 'https://x.test')).toContain('/#/app/field/a?t=tok-a')
    removeField('a')
    expect(getField('a')).toBeUndefined()
  })
  it('offers only stages that have advice rows', () => {
    expect(STAGES.mustard.map((s) => s.value)).toContain('flowering')
    expect(STAGES.potato.map((s) => s.value)).toContain('tuber_bulking')
  })
})

describe('tonight alert (mock API)', () => {
  it('shows Hindi advice and saves a reply', async () => {
    addField({ field_id: 'f1', token: 't', district: 'hanumangarh', crop: 'mustard', stage: 'flowering' })
    render(
      <LangProvider>
        <MemoryRouter initialEntries={['/field/f1']}>
          <Routes><Route path="/field/:id" element={<AlertPage />} /></Routes>
        </MemoryRouter>
      </LangProvider>,
    )
    await screen.findByText(/सिंचाई न करें/)
    fireEvent.click(screen.getByText(hi.covered))
    await waitFor(() => expect(screen.getByText(hi.replied, { exact: false })).toBeTruthy())
  })
})

describe('morning answer (mock API)', () => {
  it('sends the answer and shows thanks', async () => {
    const MorningPage = (await import('./pages/Morning')).default
    addField({ field_id: 'f2', token: 't', district: 'jalandhar', crop: 'potato', stage: 'tuber_bulking' })
    render(
      <LangProvider>
        <MemoryRouter initialEntries={['/app/field/f2/morning']}>
          <Routes><Route path="/app/field/:id/morning" element={<MorningPage />} /></Routes>
        </MemoryRouter>
      </LangProvider>,
    )
    fireEvent.click(screen.getByText(hi.unsure))
    await waitFor(() => expect(screen.getByText(hi.thanks)).toBeTruthy())
    const day = new Date().toISOString().slice(0, 10)
    expect(localStorage.getItem(`paala.morning.f2.${day}`)).toBe('not_sure')
  })
})

describe('hero chart and card', () => {
  it('draws the temperature curve up to now and picks the card time', async () => {
    const { curve } = await import('./heroScene')
    const c = curve(400)
    expect(c.done.split(' ').length).toBeLessThan(c.all.split(' ').length)
    expect(scene(0).cardTime).toBe('17:02')
    expect(scene(300).cardTime).toBe('19:40')
    expect(scene(END).cardTime).toBe('06:30')
    expect(scene(300).lamp).toBe(true)
  })
})

describe('accessibility basics', () => {
  it('register form: every field has a label and every button has a name', async () => {
    const Register = (await import('./pages/Register')).default
    render(
      <LangProvider>
        <MemoryRouter><Register /></MemoryRouter>
      </LangProvider>,
    )
    for (const el of screen.getAllByRole('combobox')) expect(el.closest('label')?.textContent?.trim()).toBeTruthy()
    for (const b of screen.getAllByRole('button')) expect((b.textContent ?? '').trim().length).toBeGreaterThan(0)
    expect(screen.getByRole('textbox').closest('label')).toBeTruthy()
  })
  it('alert page: audio and reply buttons are named', async () => {
    addField({ field_id: 'f3', token: 't', district: 'jalandhar', crop: 'potato', stage: 'tuber_bulking' })
    render(
      <LangProvider>
        <MemoryRouter initialEntries={['/field/f3']}>
          <Routes><Route path="/field/:id" element={<AlertPage />} /></Routes>
        </MemoryRouter>
      </LangProvider>,
    )
    await screen.findByText(hi.irrigated)
    for (const b of screen.getAllByRole('button')) expect((b.textContent ?? '').trim().length).toBeGreaterThan(0)
  })
})

describe('demo route', () => {
  it('steps through the night with Next and Back', () => {
    render(<LangProvider><MemoryRouter><Demo /></MemoryRouter></LangProvider>)
    expect(screen.getByText(hi.demoT1)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: hi.demoNext }))
    expect(screen.getByText(hi.demoT2)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: hi.demoNext }))
    expect(screen.getByText(hi.demoT3)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: hi.demoBack }))
    expect(screen.getByText(hi.demoT2)).toBeTruthy()
  })
})

describe('replay', () => {
  it('shows the replay notice on the alert screen after the button (mock API)', async () => {
    addField({ field_id: 'f2', token: 't', district: 'hanumangarh', crop: 'mustard', stage: 'flowering' })
    render(
      <LangProvider>
        <MemoryRouter initialEntries={['/app/field/f2']}>
          <Routes><Route path="/app/field/:id" element={<AlertPage />} /></Routes>
        </MemoryRouter>
      </LangProvider>,
    )
    fireEvent.click(await screen.findByRole('button', { name: hi.replayBtn }))
    await waitFor(() => expect(screen.getByRole('note').textContent).toContain('16 जनवरी 2023'))
    expect(screen.getByRole('note').textContent).toContain('पूर्वानुमान नहीं')
  })
  it('shows the replay notice on the demo screen', () => {
    render(<LangProvider><MemoryRouter><Demo /></MemoryRouter></LangProvider>)
    fireEvent.click(screen.getByRole('button', { name: hi.replayBtn }))
    expect(screen.getByRole('note').textContent).toContain(hi.demoReplayNotice)
  })
})

describe('replay wording', () => {
  it('uses the night heading and past tense on the alert screen (mock API)', async () => {
    addField({ field_id: 'f3', token: 't', district: 'hanumangarh', crop: 'mustard', stage: 'flowering' })
    render(
      <LangProvider>
        <MemoryRouter initialEntries={['/app/field/f3']}>
          <Routes><Route path="/app/field/:id" element={<AlertPage />} /></Routes>
        </MemoryRouter>
      </LangProvider>,
    )
    fireEvent.click(await screen.findByRole('button', { name: hi.replayBtn }))
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(hi.replayHeading))
    expect(screen.getByText(/उस रात पाला पड़ने की संभावना थी/)).toBeTruthy()
    expect(screen.queryByText(/आज रात पाला/)).toBeNull()
  })
})

describe('landing: deployment wording', () => {
  it('says Paala is deployed, in English and Hindi, and no longer says nothing is deployed', async () => {
    const Landing = (await import('./pages/Landing')).default
    for (const lang of ['en', 'hi']) {
      localStorage.setItem('paala.lang', lang)
      const { container, unmount } = render(
        <LangProvider><MemoryRouter><Landing /></MemoryRouter></LangProvider>,
      )
      const text = container.textContent ?? ''
      expect(text).toContain('ap-south-1')
      expect(text).not.toContain('Nothing is deployed')
      expect(text).not.toContain('fakes of AWS')
      expect(text).toContain(lang === 'en' ? 'has not yet fired on a real frost night' : 'अभी किसी असली पाले की रात में नहीं चली')
      unmount()
    }
  })
})

describe('hero layout', () => {
  it('keeps the caption inside the card and the open-app button outside the animated scene', async () => {
    const Landing = (await import('./pages/Landing')).default
    localStorage.setItem('paala.lang', 'en')
    const { container } = render(<LangProvider><MemoryRouter><Landing /></MemoryRouter></LangProvider>)
    const scene = container.querySelector('[role="img"]') as HTMLElement
    const card = container.querySelector('[data-testid="hero-card"]') as HTMLElement
    const link = container.querySelector('a[href="/app"]') as HTMLElement
    expect(card.textContent?.length).toBeGreaterThan(15) // tag, time and the caption line
    expect(scene.contains(card)).toBe(true)
    expect(scene.contains(link)).toBe(false)
    expect(scene.querySelectorAll('p').length).toBe(5) // clock, temperature, plus tag, time and caption inside the card: no stray line
    expect(card.querySelectorAll('p').length).toBe(3)
  })
})

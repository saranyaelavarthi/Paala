import { describe, expect, it, beforeEach } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { scene, END } from './heroScene'
import { addField, getField, loadFields, privateLink, removeField } from './lib/store'
import { LangProvider, STAGES } from './lib/i18n'
import AlertPage from './pages/Alert'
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

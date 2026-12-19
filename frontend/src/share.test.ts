import { describe, expect, it } from 'vitest'
import { shareText } from './lib/share'
import type { Alert } from './lib/api'

const base: Alert = {
  risk: { score: 68, level: 'medium' }, advice_hi: 'हिंदी सलाह', advice_en: 'English advice',
  source_url: 'https://epubs.icar.org.in/index.php/IndFarm/article/view/49947', advice_verified: true,
  status: 'sent', reply: null,
}

describe('share text', () => {
  it('is 4 lines in Hindi only, with the replay notice once', () => {
    const a = { ...base, replay: { notice_hi: 'x', notice_en: 'y', station: 'hanumangarh' } }
    const lines = shareText('hi', a, '2023-01-16', 'hanumangarh').split('\n')
    expect(lines).toHaveLength(4)
    expect(lines[0]).toBe('रीप्ले: 16 जनवरी 2023 की रात, हनुमानगढ़ (असली मौसम, आज का पूर्वानुमान नहीं)')
    expect(lines[2]).toBe('हिंदी सलाह')
    expect(lines[3]).toContain('ICAR')
    expect(lines[3]).toContain('https://epubs.icar.org.in/')
    expect(lines.join('')).not.toContain('English advice')
  })
  it('real alert: line 1 is the date and district, English only', () => {
    const lines = shareText('en', base, '2026-12-20', 'jalandhar').split('\n')
    expect(lines).toHaveLength(4)
    expect(lines[0]).toBe('Frost warning 2026-12-20, Jalandhar')
    expect(lines[2]).toBe('English advice')
    expect(lines.join('')).not.toMatch(/[\u0900-\u097F]/)
  })
})

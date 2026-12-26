import { describe, expect, it } from 'vitest'
import { ACCOUNT_COLORS, ACCOUNT_GLYPH_KEYS, DEFAULT_GLYPH, hasAccountIcon, isAccountColor, isAccountGlyph, isAccountLogo } from './accountIcon'

describe('icone dei conti', () => {
  it('accetta solo piccole immagini in data URL', () => {
    expect(isAccountLogo('data:image/jpeg;base64,/9j/4AAQSkZJRg==')).toBe(true)
    expect(isAccountLogo('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false)
    expect(isAccountLogo('https://example.com/a.png')).toBe(false)
    expect(isAccountLogo('data:image/png;base64,' + 'A'.repeat(70_000))).toBe(false)
  })
  it('colori e icone sconosciuti vengono rifiutati', () => {
    expect(isAccountColor('blue')).toBe(true)
    expect(isAccountColor('#ff0000')).toBe(false)
    expect(isAccountGlyph('piggy')).toBe(true)
    expect(isAccountGlyph('<script>')).toBe(false)
  })
  it('ogni tipologia ha un\'icona predefinita valida', () => {
    for (const g of Object.values(DEFAULT_GLYPH)) expect(ACCOUNT_GLYPH_KEYS).toContain(g)
    expect(Object.keys(ACCOUNT_COLORS).length).toBe(8)
  })
  it('il badge compare solo se il conto ha logo, colore o icona', () => {
    expect(hasAccountIcon({})).toBe(false)
    expect(hasAccountIcon({ color: 'red' })).toBe(true)
  })
})

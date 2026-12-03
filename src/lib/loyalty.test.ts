import { describe, expect, it } from 'vitest'
import { checkDigitOk, codeProblem, findCardByCode, guessFormat, inkOn, normalizeScan, sortedCards } from './loyalty'
import { createFamilyDb } from './defaults'
import { mergeDb, parseDb } from './merge'
import { deleteLoyaltyCard, saveLoyaltyCard } from './mutations'
import type { LoyaltyCard } from '../types'

const card = (over: Partial<LoyaltyCard> = {}): LoyaltyCard => ({ id: 'c1', name: 'Supermercato', code: '8001234567897', format: 'ean13', color: '#2E933C', by: 'm1', createdAt: '2026-12-03T10:00:00.000Z', updatedAt: '2026-12-03T10:00:00.000Z', ...over })
const base = () => createFamilyDb('Rossi', { name: 'Marco', email: 'marco@example.com' })

describe('carte fedeltà: codici', () => {
  it('controlla la cifra di controllo EAN/UPC', () => {
    expect(checkDigitOk('8001234567897')).toBe(true)
    expect(checkDigitOk('8001234567890')).toBe(false)
    expect(checkDigitOk('96385074')).toBe(true)
    expect(checkDigitOk('036000291452')).toBe(true)
  })
  it('propone il formato dal codice scritto a mano', () => {
    expect(guessFormat('8001234567897')).toBe('ean13')
    expect(guessFormat('036000291452')).toBe('upca')
    expect(guessFormat('96385074')).toBe('ean8')
    expect(guessFormat('1234567890123')).toBe('code128')   // 13 cifre ma cifra di controllo sbagliata
    expect(guessFormat('ABC-123')).toBe('code128')
    expect(guessFormat('https://example.com/carta/42')).toBe('qr')
  })
  it('riconosce i codici non scrivibili nel formato scelto', () => {
    expect(codeProblem('ean13', '8001234567897')).toBeNull()
    expect(codeProblem('ean13', '8001234567890')).not.toBeNull()
    expect(codeProblem('itf', '12345')).not.toBeNull()
    expect(codeProblem('itf', '123456')).toBeNull()
    expect(codeProblem('code39', 'abc')).not.toBeNull()
    expect(codeProblem('code39', 'ABC-123')).toBeNull()
    expect(codeProblem('code128', 'Carta 42')).toBeNull()
    expect(codeProblem('qr', '')).toBe('vuoto')
  })
  it('un UPC-A letto diventa un EAN-13 con lo 0 davanti (stesse barre, numero come sulla carta)', () => {
    expect(normalizeScan('220690890112', 'upca')).toEqual({ code: '0220690890112', format: 'ean13' })
    expect(checkDigitOk('0220690890112')).toBe(true)
    expect(normalizeScan('8001234567897', 'ean13')).toEqual({ code: '8001234567897', format: 'ean13' })
    expect(normalizeScan('ABC', 'code128')).toEqual({ code: 'ABC', format: 'code128' })
  })
  it('il testo sul riquadro è leggibile', () => {
    expect(inkOn('#4A4A4A')).toBe('#ffffff')
    expect(inkOn('#F6A700')).not.toBe('#ffffff')
  })
  it('trova una carta già salvata e le ordina per nome', () => {
    const list = [card({ id: 'b', name: 'bar' }), card({ id: 'a', name: 'Alfa', code: '123', format: 'code128' })]
    expect(findCardByCode(list, ' 123 ', 'code128')?.id).toBe('a')
    expect(findCardByCode(list, '123', 'ean13')).toBeUndefined()
    expect(sortedCards(list).map((c) => c.id)).toEqual(['a', 'b'])
  })
})

describe('carte fedeltà: dati della famiglia', () => {
  it('si salvano, si modificano e si eliminano (con la lapide)', () => {
    let db = saveLoyaltyCard(base(), card())
    expect(db.loyaltyCards).toHaveLength(1)
    db = saveLoyaltyCard(db, card({ name: 'Nuovo nome' }))
    expect(db.loyaltyCards).toHaveLength(1)
    expect(db.loyaltyCards[0].name).toBe('Nuovo nome')
    db = deleteLoyaltyCard(db, 'c1')
    expect(db.loyaltyCards).toHaveLength(0)
    expect(db.deleted.c1).toBeTruthy()
  })
  it('sopravvivono a lettura e salvataggio del file; un file vecchio senza carte si legge lo stesso', () => {
    const db = saveLoyaltyCard(base(), card())
    expect(parseDb(JSON.parse(JSON.stringify(db))).loyaltyCards[0]).toMatchObject({ name: 'Supermercato', code: '8001234567897', format: 'ean13', color: '#2E933C' })
    const old = JSON.parse(JSON.stringify(base())) as Record<string, unknown>
    delete old.loyaltyCards
    expect(parseDb(old).loyaltyCards).toEqual([])
  })
  it('una carta senza codice o con colore strano viene ripulita', () => {
    const raw = JSON.parse(JSON.stringify(base())) as Record<string, unknown>
    raw.loyaltyCards = [{ id: 'x', name: 'Senza codice' }, { id: 'y', name: 'Colore', code: '12', format: 'boh', color: 'rosso' }]
    const cards = parseDb(raw).loyaltyCards
    expect(cards.map((c) => c.id)).toEqual(['y'])
    expect(cards[0]).toMatchObject({ format: 'code128', color: '#4A4A4A' })
  })
  it('il merge tra due dispositivi unisce le carte e rispetta le eliminazioni', () => {
    const a = saveLoyaltyCard(base(), card({ id: 'a', name: 'A' }))
    const b = { ...saveLoyaltyCard(base(), card({ id: 'b', name: 'B' })), meta: { ...a.meta } }
    const merged = mergeDb(a, b)
    expect(merged.loyaltyCards.map((c) => c.id).sort()).toEqual(['a', 'b'])
    const gone = deleteLoyaltyCard(merged, 'a')
    expect(mergeDb(merged, gone).loyaltyCards.map((c) => c.id)).toEqual(['b'])
  })
})

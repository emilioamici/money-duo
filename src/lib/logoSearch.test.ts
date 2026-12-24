import { describe, expect, it } from 'vitest'
import { parseAppStore, parseLogoFile, parseSearch, parseThumbs, searchTerms } from './logoSearch'
import { parseDb } from './merge'
import { createFamilyDb } from './defaults'

describe('ricerca del logo: testi e App Store', () => {
  it('cerca il nome completo e le singole parole utili, senza parole generiche', () => {
    expect(searchTerms('Conto Revolut Personale')).toEqual(['Conto Revolut Personale', 'revolut'])
    expect(searchTerms('Banca Sella  Risparmio')).toEqual(['Banca Sella Risparmio', 'sella'])
    expect(searchTerms('N26')).toEqual(['N26'])
    expect(searchTerms('Intesa Sanpaolo')).toEqual(['Intesa Sanpaolo', 'intesa', 'sanpaolo'])
    expect(searchTerms(' x ')).toEqual([])
  })
  it('legge le app e le loro icone, solo da server di Apple', () => {
    const hits = parseAppStore({ results: [
      { trackId: 1, trackName: 'Revolut', sellerName: 'Revolut Ltd', artworkUrl512: 'https://is1-ssl.mzstatic.com/image/thumb/x/512x512bb.jpg', artworkUrl100: 'https://is1-ssl.mzstatic.com/y.jpg' },
      { trackId: 2, trackName: 'Falsa', artworkUrl512: 'https://example.com/evil.png' },
      { trackName: 'Senza icona' }, null,
    ] })
    expect(hits).toEqual([{ id: '1', label: 'Revolut', description: 'Revolut Ltd', icon: 'https://is1-ssl.mzstatic.com/image/thumb/x/512x512bb.jpg' }])
    expect(parseAppStore(undefined)).toEqual([])
  })
})

describe('ricerca del logo: risposte di Wikidata e Commons', () => {
  it('legge i candidati della ricerca e scarta voci senza id valido', () => {
    const hits = parseSearch({ search: [{ id: 'Q1129774', label: 'Coop', description: 'catena italiana di supermercati (1967-)' }, { id: 'boh', label: 'x' }, { label: 'senza id' }, null] })
    expect(hits).toEqual([{ id: 'Q1129774', label: 'Coop', description: 'catena italiana di supermercati (1967-)' }])
    expect(parseSearch(null)).toEqual([])
    expect(parseSearch({ search: 'no' })).toEqual([])
  })
  it('prende il file del logo (P154): quello preferito, mai uno deprecato', () => {
    const snak = (v: unknown) => ({ mainsnak: { datavalue: { value: v } } })
    expect(parseLogoFile({ claims: { P154: [{ ...snak('Vecchio.svg'), rank: 'normal' }, { ...snak('Nuovo.svg'), rank: 'preferred' }] } })).toBe('Nuovo.svg')
    expect(parseLogoFile({ claims: { P154: [{ ...snak('Principale.svg'), rank: 'normal' }, { ...snak('Altro.svg'), rank: 'normal' }] } })).toBe('Principale.svg')
    expect(parseLogoFile({ claims: { P154: [{ ...snak('Errato.svg'), rank: 'deprecated' }] } })).toBeNull()
    expect(parseLogoFile({ claims: {} })).toBeNull()
    expect(parseLogoFile({ claims: { P154: [{ mainsnak: { snaktype: 'novalue' }, rank: 'normal' }] } })).toBeNull()
  })
  it('legge gli indirizzi delle anteprime e accetta solo immagini di Wikimedia', () => {
    const thumbs = parseThumbs({ query: { pages: {
      '1': { title: 'File:Coop Italia logo.svg', imageinfo: [{ thumburl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Coop.svg/256px-Coop.svg.png' }] },
      '3': { title: 'File:Anteprima.svg', imageinfo: [{ thumburl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d5/X.svg/330px-X.svg.png?utm_source=commons.wikimedia.org' }] },
      '2': { title: 'File:Altro.svg', imageinfo: [{ thumburl: 'https://example.com/evil.png' }] },
      '-1': { title: 'File:Manca.svg', missing: '' },
    } } })
    expect(Object.keys(thumbs)).toEqual(['File:Coop Italia logo.svg', 'File:Anteprima.svg'])
  })
})

describe('carte fedeltà: logo nel file della famiglia', () => {
  const withLogo = (logo: unknown) => {
    const raw = JSON.parse(JSON.stringify(createFamilyDb('Rossi', { name: 'Marco', email: 'marco@example.com' }))) as Record<string, unknown>
    raw.loyaltyCards = [{ id: 'c', name: 'Coop', code: '123', format: 'code128', color: '#2E933C', logo }]
    return parseDb(raw).loyaltyCards[0]
  }
  it('si tiene un\'immagine piccola e valida', () => { expect(withLogo('data:image/jpeg;base64,/9j/4AAQSkZJRg==').logo).toBe('data:image/jpeg;base64,/9j/4AAQSkZJRg==') })
  it('si scarta quello che non è un\'immagine o è troppo grande', () => {
    expect(withLogo('https://example.com/logo.png').logo).toBeUndefined()
    expect(withLogo('data:text/html;base64,PGI+').logo).toBeUndefined()
    expect(withLogo('data:image/png;base64,' + 'A'.repeat(70_000)).logo).toBeUndefined()
    expect(withLogo(42).logo).toBeUndefined()
  })
})

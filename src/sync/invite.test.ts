import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearInvite, consumeInviteFromUrl, inviteLink, pendingInvite, quickSplitLink } from './invite'

const store = new Map<string, string>()
let hash = ''
const replaced: string[] = []
beforeEach(() => {
  store.clear(); replaced.length = 0; hash = ''
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) })
  vi.stubGlobal('window', { location: { origin: 'https://utente.github.io', pathname: '/money-duo/', search: '', get hash() { return hash } } })
  vi.stubGlobal('history', { replaceState: (_: unknown, __: string, url: string) => { replaced.push(url); hash = '' } })
})

describe('link nell\'email d\'invito', () => {
  it('si ricorda l\'invito del link e si ripulisce l\'indirizzo', () => {
    hash = '#join=1WkGOPnfJ38bOLB5UmZED'
    expect(consumeInviteFromUrl()).toBe(true)
    expect(pendingInvite()).toBe('1WkGOPnfJ38bOLB5UmZED')
    expect(replaced).toEqual(['/money-duo/'])
    clearInvite()
    expect(pendingInvite()).toBeNull()
  })
  it('ignora gli indirizzi senza invito e gli ID non validi', () => {
    hash = '#altro'
    expect(consumeInviteFromUrl()).toBe(false)
    hash = '#join=x'
    expect(consumeInviteFromUrl()).toBe(true)
    expect(pendingInvite()).toBeNull()
  })
  it('il link contiene solo l\'ID del file senza punti prima dello slash', () => {
    expect(inviteLink('ABCDEFGHIJK')).toBe('https://utente.github.io/money-duo/#join=ABCDEFGHIJK')
    expect(quickSplitLink('ABCDEFGHIJK')).toBe('https://utente.github.io/money-duo/#split=ABCDEFGHIJK')
    vi.stubGlobal('window', { location: { origin: 'https://money-duo.duoapps.it', pathname: '/', search: '', get hash() { return hash } } })
    expect(inviteLink('ABCDEFGHIJK')).toBe('https://money-duo.duoapps.it/#join=ABCDEFGHIJK')
    expect(quickSplitLink('ABCDEFGHIJK')).toBe('https://money-duo.duoapps.it/#split=ABCDEFGHIJK')
  })
  it('un link di prima, con la chiave, vale come invito ma la chiave si ignora e quelle salvate si cancellano', () => {
    store.set('moneyduo:joinKeys', '{"a":"b"}')
    hash = `#join=1WkGOPnfJ38bOLB5UmZED.${'k'.repeat(24)}`
    expect(consumeInviteFromUrl()).toBe(true)
    expect(pendingInvite()).toBe('1WkGOPnfJ38bOLB5UmZED')
    expect(store.has('moneyduo:joinKeys')).toBe(false)
  })
})

import { beforeEach, describe, expect, it, vi } from 'vitest'

const store = new Map<string, string>()
let hash = ''
beforeEach(() => {
  store.clear(); hash = ''
  vi.resetModules()
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) })
  vi.stubGlobal('window', { location: { origin: 'https://utente.github.io', pathname: '/money-duo/', search: '', get hash() { return hash } } })
  vi.stubGlobal('history', { replaceState: () => { hash = '' } })
})

async function load() {
  vi.doMock('./push', () => ({ pushUrl: () => 'https://w.example' }))
  vi.doMock('./picker', () => ({ pickerConfigured: () => false }))
  return import('./auth')
}

const SID = 'S'.repeat(40), MINE = 'a'.repeat(36), THEIRS = 'b'.repeat(36)
const pending = (nonce: string | null, at = Date.now()) => store.set('moneyduo:loginPending', JSON.stringify({ nonce, at }))

describe('ritorno dal login con il Worker (difesa dal login CSRF)', () => {
  it('accetta la sessione solo se l\'accesso è partito da qui e il nonce coincide', async () => {
    const { consumeSessionFromUrl, hasSession } = await load()
    pending(MINE); hash = `#moneyduo_session=${SID}&moneyduo_nonce=${MINE}`
    expect(consumeSessionFromUrl()).toBe(true)
    expect(hasSession()).toBe(true)
    expect(store.has('moneyduo:loginPending')).toBe(false) // monouso
  })
  it('rifiuta il link di ritorno preparato da un altro: nessun accesso avviato, nonce diverso o assente, accesso troppo vecchio', async () => {
    const { consumeSessionFromUrl, hasSession } = await load()
    store.set('moneyduo:session', 'V'.repeat(40)) // la sessione della vittima resta quella
    hash = `#moneyduo_session=${SID}&moneyduo_nonce=${THEIRS}`
    expect(consumeSessionFromUrl()).toBe(true); expect(store.get('moneyduo:session')).toBe('V'.repeat(40))
    pending(MINE); hash = `#moneyduo_session=${SID}&moneyduo_nonce=${THEIRS}`
    consumeSessionFromUrl(); expect(store.get('moneyduo:session')).toBe('V'.repeat(40))
    pending(MINE); hash = `#moneyduo_session=${SID}`
    consumeSessionFromUrl(); expect(store.get('moneyduo:session')).toBe('V'.repeat(40))
    pending(MINE, Date.now() - 60 * 60 * 1000); hash = `#moneyduo_session=${SID}&moneyduo_nonce=${MINE}`
    consumeSessionFromUrl(); expect(store.get('moneyduo:session')).toBe('V'.repeat(40))
    expect(hasSession()).toBe(true)
  })
  it('con un Worker senza nonce basta un accesso avviato da qui di recente', async () => {
    const { acceptReturn } = await load()
    expect(acceptReturn({ nonce: null, at: Date.now() }, null)).toBe(true)
    expect(acceptReturn({ nonce: null, at: Date.now() }, THEIRS)).toBe(false)
    expect(acceptReturn(null, null)).toBe(false)
  })
})

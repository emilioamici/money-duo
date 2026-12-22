import { describe, expect, it } from 'vitest'
import { isSafeToReload, isUpdateReady } from './appUpdate'

describe('isUpdateReady', () => {
  it('c\'è un aggiornamento solo se un worker nuovo aspetta e l\'app è già controllata da uno vecchio', () => {
    const w = {} as ServiceWorker
    expect(isUpdateReady({ waiting: w }, true)).toBe(true)
    expect(isUpdateReady({ waiting: null }, true)).toBe(false)
    expect(isUpdateReady({ waiting: w }, false)).toBe(false) // prima installazione: niente da aggiornare
  })
})

describe('isSafeToReload (updateGuard)', () => {
  const doc = (dialog: boolean, active: object | null) => ({ querySelector: () => (dialog ? {} : null), activeElement: active }) as unknown as Document
  it('non ricarica con un foglio aperto', () => { expect(isSafeToReload(doc(true, null))).toBe(false) })
  it('non ricarica con una bozza di testo, sì se il campo è vuoto', () => {
    expect(isSafeToReload(doc(false, { tagName: 'TEXTAREA', value: 'ciao' }))).toBe(false)
    expect(isSafeToReload(doc(false, { tagName: 'INPUT', value: '' }))).toBe(true)
    expect(isSafeToReload(doc(false, { tagName: 'DIV', isContentEditable: true }))).toBe(false)
  })
  it('ricarica se non c\'è nulla in corso', () => { expect(isSafeToReload(doc(false, null))).toBe(true) })
})

import { describe, expect, it } from 'vitest'
import { isUpdateReady } from './appUpdate'

describe('isUpdateReady', () => {
  it('c\'è un aggiornamento solo se un worker nuovo aspetta e l\'app è già controllata da uno vecchio', () => {
    const w = {} as ServiceWorker
    expect(isUpdateReady({ waiting: w }, true)).toBe(true)
    expect(isUpdateReady({ waiting: null }, true)).toBe(false)
    expect(isUpdateReady({ waiting: w }, false)).toBe(false) // prima installazione: niente da aggiornare
  })
})

import { describe, expect, it } from 'vitest'
import { addGroup, getGroups, isPending, removeGroup, updateGroup } from './registry'

describe('inviti ai gruppi da accettare', () => {
  it('un gruppo trovato da solo resta «da accettare» finché non lo si accetta', () => {
    addGroup({ id: 'g-invito', name: 'Grecia', owner: false, pending: true })
    expect(isPending('g-invito')).toBe(true)
    expect(getGroups().find((g) => g.id === 'g-invito')?.pending).toBe(true)
    updateGroup('g-invito', { pending: false })
    expect(isPending('g-invito')).toBe(false)
  })
  it('rimetterlo con pending false (entrata con invito diretto) lo toglie dagli inviti', () => {
    addGroup({ id: 'g2', name: 'Sci', owner: false, pending: true })
    addGroup({ id: 'g2', name: 'Sci', owner: false, pending: false })
    expect(isPending('g2')).toBe(false)
  })
  it('un gruppo sconosciuto non è un invito', () => {
    expect(isPending('non-esiste')).toBe(false)
    removeGroup('g-invito'); removeGroup('g2')
  })
})

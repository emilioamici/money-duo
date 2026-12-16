import { describe, expect, it, vi } from 'vitest'
vi.mock('../sync/engine', () => ({ engine: {} }))
import { groupCandidates } from './discover'

const file = (id: string, name: string) => ({ id, name, version: '1', modifiedTime: '' })
const house = (id: string, name: string) => ({ id, name, modifiedTime: '' })

describe('gruppi da ritrovare', () => {
  it('prende i file di gruppo diretti e quelli del ponte, senza i noti, quelli lasciati e i doppioni', () => {
    const files = [file('g1', 'moneyduo-gruppo-grecia.json'), file('db', 'moneyduo.json')]
    const houses = [house('g1', 'moneyduo-gruppo-grecia.json'), house('g2', 'moneyduo-gruppo-sci.json'), house('g3', 'moneyduo-gruppo-cena.json'), house('g4', 'moneyduo-gruppo-x.json'), house('fam', 'moneyduo.json')]
    const out = groupCandidates(files, houses, new Set(['g3']), (id) => id === 'g4')
    expect(out).toEqual([{ id: 'g1', bridged: false }, { id: 'g2', bridged: true }])
  })
  it('se conosco già tutto non c\'è nulla da aggiungere', () => {
    expect(groupCandidates([file('g1', 'moneyduo-gruppo-a.json')], [], new Set(['g1']), () => false)).toEqual([])
  })
})

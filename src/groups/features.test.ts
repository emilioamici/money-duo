import { describe, expect, it } from 'vitest'
import { addPerson, buildExpense, buildSettlement, createGroupDb, lastActivity, netOf, statsOf, withLog } from './model'
import { mergeDb, parseDb } from '../lib/merge'
import type { Db } from '../types'

const ICON = 'data:image/jpeg;base64,/9j/4AAQSkZJRg=='
const trip = (): { db: Db; e: string; a: string } => {
  const db = addPerson(createGroupDb('Grecia', { name: 'Emilio', email: 'e@example.com' }), 'Anna', 'a@example.com', { guest: true })
  return { db, e: db.members[0].id, a: db.members[1].id }
}
const spend = (db: Db, title: string, amount: number, payer: string, people: string[], extra: Partial<Parameters<typeof buildExpense>[0]> = {}): Db =>
  ({ ...db, transactions: [...db.transactions, buildExpense({ title, amount, date: '2026-07-12T10:00:00.000Z', payers: [{ member: payer, amount }], participants: people, splitMode: 'equal', splitValues: null, by: payer, ...extra })] })

describe('gruppi: salvataggio e merge dei campi nuovi', () => {
  it('icona, cronologia e commenti sopravvivono a parseDb', () => {
    const { db, e } = trip()
    const g = { ...db, group: { icon: ICON, log: [{ id: 'l1', at: '2026-07-12T10:00:00.000Z', by: e, kind: 'add' as const, title: 'Cena', amount: 5000 }], comments: [{ id: 'c1', tx: 't', by: e, at: '2026-07-12T11:00:00.000Z', text: 'Per tutti' }] } }
    const back = parseDb(JSON.parse(JSON.stringify(g)))
    expect(back.group?.icon).toBe(ICON)
    expect(back.group?.log).toHaveLength(1)
    expect(back.group?.comments?.[0].text).toBe('Per tutti')
  })
  it('un\'icona o uno scontrino non validi vengono scartati', () => {
    const { db, e } = trip()
    const bad = spend({ ...db, group: { icon: 'javascript:alert(1)' } }, 'Cena', 1000, e, [e], { receipt: 'https://x.test/a.jpg' })
    const back = parseDb(JSON.parse(JSON.stringify(bad)))
    expect(back.group?.icon).toBeUndefined()
    expect(back.transactions[0].receipt).toBeUndefined()
  })
  it('categoria e scontrino restano sulla spesa', () => {
    const { db, e } = trip()
    const x = spend(db, 'Cena', 1000, e, [e], { categoryId: 'gc-food', receipt: ICON })
    const back = parseDb(JSON.parse(JSON.stringify(x)))
    expect(back.transactions[0].categoryId).toBe('gc-food')
    expect(back.transactions[0].receipt).toBe(ICON)
  })
  it('il merge unisce cronologia e commenti di due dispositivi e rispetta i commenti eliminati', () => {
    const { db, e } = trip()
    const at = (s: string) => `2026-07-12T${s}:00.000Z`
    const entry = (id: string, h: string) => ({ id, at: at(h), by: e, kind: 'add' as const, title: id, amount: 100 })
    const com = (id: string, h: string) => ({ id, tx: 't', by: e, at: at(h), text: id })
    const local: Db = { ...db, meta: { ...db.meta, updatedAt: at('10:05') }, group: { log: [entry('a', '10:00')], comments: [com('c1', '10:00'), com('c2', '10:01')] } }
    const remote: Db = { ...db, meta: { ...db.meta, updatedAt: at('10:09') }, group: { icon: ICON, log: [entry('b', '10:02')], comments: [com('c3', '10:03')] }, deleted: { c2: at('10:08') } }
    const m = mergeDb(local, remote)
    expect(m.group?.log?.map((x) => x.id)).toEqual(['a', 'b'])
    expect(m.group?.comments?.map((x) => x.id)).toEqual(['c1', 'c3'])
    expect(m.group?.icon).toBe(ICON)
  })
})

describe('gruppi: cronologia, riepilogo, posizione', () => {
  it('withLog registra spese nuove, modificate, eliminate e pagamenti', () => {
    const { db, e, a } = trip()
    const one = withLog(db, spend(db, 'Cena', 6000, e, [e, a]), e, '2026-07-12T10:00:00.000Z')
    expect(one.group?.log?.map((x) => [x.kind, x.title, x.amount])).toEqual([['add', 'Cena', 6000]])
    const tx = one.transactions[0]
    const edited = withLog(one, { ...one, transactions: [{ ...tx, title: 'Cena greca', updatedAt: '2030-01-01T00:00:00.000Z' }] }, a)
    expect(edited.group?.log?.slice(-1)[0]).toMatchObject({ kind: 'edit', title: 'Cena greca', by: a })
    const paid = withLog(edited, { ...edited, transactions: [...edited.transactions, buildSettlement(a, e, 3000, a)] }, a)
    expect(paid.group?.log?.slice(-1)[0]).toMatchObject({ kind: 'pay', amount: 3000 })
    const gone = withLog(paid, { ...paid, transactions: [] }, e)
    expect(gone.group?.log?.slice(-1)[0]).toMatchObject({ kind: 'delete' })
    expect(gone.group?.log).toHaveLength(5)
  })
  it('senza cambiare le spese la cronologia non cresce; è limitata alle ultime 200', () => {
    const { db, e } = trip()
    expect(withLog(db, { ...db, family: { ...db.family, name: 'X' } }, e)).toBeTruthy()
    const full: Db = { ...db, group: { log: Array.from({ length: 200 }, (_, i) => ({ id: 'x' + i, at: '2026-01-01T00:00:00.000Z', by: e, kind: 'add' as const, title: '', amount: 1 })) } }
    const next = withLog(full, spend(full, 'Nuova', 100, e, [e]), e)
    expect(next.group?.log).toHaveLength(200)
    expect(next.group?.log?.slice(-1)[0]?.title).toBe('Nuova')
  })
  it('statsOf: totale, media a persona, chi ha anticipato di più, giorni e categorie', () => {
    const { db, e, a } = trip()
    let x = spend(db, 'Cena', 6000, e, [e, a], { categoryId: 'gc-food' })
    x = spend(x, 'Taxi', 2000, a, [e, a], { categoryId: 'gc-transport' })
    x = spend(x, 'Varie', 1000, e, [e, a])
    const s = statsOf(x)
    expect(s.total).toBe(9000); expect(s.count).toBe(3); expect(s.people).toBe(2); expect(s.perPerson).toBe(4500)
    expect(s.topPayer).toEqual({ member: e, amount: 7000 })
    expect(s.biggest?.title).toBe('Cena')
    expect(s.byCategory.map((c) => [c.id, c.amount])).toEqual([['gc-food', 6000], ['gc-transport', 2000], ['', 1000]])
    expect(s.byDay).toEqual([{ day: '2026-07-12', amount: 9000 }])
  })
  it('netOf: mi devono (positivo) / devo (negativo); lastActivity segue le spese', () => {
    const { db, e, a } = trip()
    const x = spend(db, 'Cena', 6000, e, [e, a])
    expect(netOf(x, e)).toBe(3000); expect(netOf(x, a)).toBe(-3000); expect(netOf(x, null)).toBeUndefined()
    expect(lastActivity(x) >= x.transactions[0].updatedAt).toBe(true)
  })
})

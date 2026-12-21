import { describe, expect, it } from 'vitest'
import { canDeleteGroup, dateRangeLabel, accountIdOf, addPerson, buildExpense, buildSettlement, createGroupDb, debtsOf, ensureAccounts, ensureMe, groupFileName, isClosed, isGroupFile, memberByEmail, removePerson, totalSpent, totalsOf } from './model'
import { mergeDb, parseDb } from '../lib/merge'
import type { Db } from '../types'

const base = (): Db => createGroupDb('Viaggio in Grecia', { name: 'Emilio', email: 'emilio@example.com' })
/** Emilio (app), Anna e Luca (ospiti) */
const trip = (): { db: Db; e: string; a: string; l: string } => {
  let db = addPerson(base(), 'Anna', 'anna@example.com', { guest: true })
  db = addPerson(db, 'Luca', 'luca@example.com', { guest: true })
  const id = (n: string) => db.members.find((m) => m.name === n)!.id
  return { db, e: id('Emilio'), a: id('Anna'), l: id('Luca') }
}
const expense = (db: Db, by: string, amount: number, payers: Array<{ member: string; amount: number }>, participants: string[]): Db => ({ ...db, transactions: [...db.transactions, buildExpense({ title: 'Cena', amount, date: '2026-12-04T20:00:00.000Z', payers, participants, splitMode: 'equal', splitValues: null, by })] })

describe('gruppi: creazione e persone', () => {
  it('un gruppo nuovo ha il creatore e il suo conto split', () => {
    const db = base()
    expect(db.group).toEqual({})
    expect(db.family.name).toBe('Viaggio in Grecia')
    expect(db.members).toHaveLength(1)
    expect(db.accounts.map((a) => a.id)).toEqual([accountIdOf(db.members[0].id)])
    expect(db.accounts[0].splitAccount).toBe(true)
    expect(db.categories).toEqual([])
  })
  it('gli ospiti sono persone con il loro conto split', () => {
    const { db, a } = trip()
    expect(db.members.map((m) => m.name)).toEqual(['Emilio', 'Anna', 'Luca'])
    expect(db.members.find((m) => m.id === a)?.guest).toBe(true)
    expect(db.accounts).toHaveLength(3)
    expect(ensureAccounts(db)).toBe(db)
  })
  it('chi apre il gruppo si riconosce dall\'email; se manca viene aggiunto', () => {
    const { db } = trip()
    expect(memberByEmail(db, 'ANNA@example.com')?.name).toBe('Anna')
    const joined = ensureMe(db, { name: 'Anna Bianchi', email: 'anna@example.com' }, true)
    expect(joined.members.find((m) => m.email === 'anna@example.com')).toMatchObject({ name: 'Anna Bianchi' })
    expect(joined.members.find((m) => m.name === 'Anna Bianchi')?.joinedAt).toBeTruthy()
    expect(joined.members).toHaveLength(3)
    const newcomer = ensureMe(db, { name: 'Marta', email: 'marta@example.com' }, true)
    expect(newcomer.members).toHaveLength(4)
    expect(newcomer.members[3]).toMatchObject({ name: 'Marta', guest: true })
    expect(newcomer.accounts).toHaveLength(4)
  })
  it('il nome di ogni persona è il nome completo del suo account Google', () => {
    // il creatore era stato aggiunto con la parte prima della @ dell'email: alla prima sincronizzazione prende il nome Google
    const db = createGroupDb('Madrid', { name: 'emilio.amici95', email: 'emilio.amici95@gmail.com' })
    const fixed = ensureMe(db, { name: 'Emilio Amici', email: 'emilio.amici95@gmail.com' }, false)
    expect(fixed.members[0].name).toBe('Emilio Amici')
    // un nome scelto a mano non si sovrascrive
    const manual = { ...db, members: [{ ...db.members[0], name: 'Emi' }] }
    expect(ensureMe(manual, { name: 'Emilio Amici', email: 'emilio.amici95@gmail.com' }, false)).toBe(manual)
    // un invitato prende il nome Google quando entra
    let g = addPerson(db, 'marta.rossi', 'marta.rossi@gmail.com', { guest: true })
    g = ensureMe(g, { name: 'Marta Rossi', email: 'marta.rossi@gmail.com' }, true)
    expect(g.members.find((m) => m.email === 'marta.rossi@gmail.com')).toMatchObject({ name: 'Marta Rossi' })
    expect(g.members.find((m) => m.email === 'marta.rossi@gmail.com')?.joinedAt).toBeTruthy()
  })
  it('il nome del file è riconoscibile', () => {
    expect(groupFileName('Viaggio in Grecia 2026!')).toBe('moneyduo-gruppo-viaggio-in-grecia-2026.json')
    expect(groupFileName('')).toBe('moneyduo-gruppo-gruppo.json')
    expect(isGroupFile({ name: 'moneyduo-gruppo-x.json' })).toBe(true)
    expect(isGroupFile({ name: 'altro.json', properties: { moneyduo: 'group' } })).toBe(true)
    expect(isGroupFile({ name: 'moneyduo-db-rossi.json', properties: { moneyduo: 'db' } })).toBe(false)
  })
})

describe('gruppi: «Semplifica debiti»', () => {
  it('catena Anna → Luca → Emilio: senza flag due debiti, con il flag un solo pagamento', () => {
    const { db: d0, e, a, l } = trip()
    // Anna paga 10 € per Luca; Luca paga 10 € per Emilio
    const db = expense(expense(d0, a, 1000, [{ member: a, amount: 1000 }], [l]), l, 1000, [{ member: l, amount: 1000 }], [e])
    expect(debtsOf(db).map((d) => [d.debtor, d.creditor, d.amount]).sort()).toEqual([[e, l, 1000], [l, a, 1000]].sort())
    const on = { ...db, group: { ...db.group, simplify: true } }
    expect(debtsOf(on).map((d) => [d.debtor, d.creditor, d.amount])).toEqual([[e, a, 1000]])
    // dopo il pagamento diretto Emilio → Anna, con il flag non resta nulla
    const paid = { ...on, transactions: [...on.transactions, buildSettlement(e, a, 1000, null)] }
    expect(debtsOf(paid)).toEqual([])
  })
})

describe('gruppi: spese, saldi e pagamenti', () => {
  it('una spesa pagata da uno e divisa in tre: gli altri due devono la loro quota', () => {
    const { db: d0, e, a, l } = trip()
    const db = expense(d0, e, 9000, [{ member: e, amount: 9000 }], [e, a, l])
    expect(totalSpent(db)).toBe(9000)
    expect(debtsOf(db).map((d) => [d.debtor, d.creditor, d.amount]).sort()).toEqual([[a, e, 3000], [l, e, 3000]].sort())
    const t = Object.fromEntries(totalsOf(db).map((x) => [x.member, x.net]))
    expect(t).toEqual({ [e]: 6000, [a]: -3000, [l]: -3000 })
  })
  it('più pagatori: la spesa si divide e ognuno ha il suo conto', () => {
    const { db: d0, e, a, l } = trip()
    const db = expense(d0, e, 9000, [{ member: e, amount: 6000 }, { member: a, amount: 3000 }], [e, a, l])
    expect(db.transactions[0].payments).toHaveLength(2)
    expect(db.transactions[0].payments?.map((p) => p.accountId)).toEqual([accountIdOf(e), accountIdOf(a)])
    const t = Object.fromEntries(totalsOf(db).map((x) => [x.member, x.net]))
    expect(t).toEqual({ [e]: 3000, [a]: 0, [l]: -3000 })
    expect(debtsOf(db).map((d) => [d.debtor, d.creditor, d.amount])).toEqual([[l, e, 3000]])
  })
  it('un pagamento tra persone riduce il debito e i saldi tornano', () => {
    const { db: d0, e, a, l } = trip()
    let db = expense(d0, e, 9000, [{ member: e, amount: 9000 }], [e, a, l])
    db = { ...db, transactions: [...db.transactions, buildSettlement(a, e, 3000, a)] }
    expect(debtsOf(db).map((d) => [d.debtor, d.creditor, d.amount])).toEqual([[l, e, 3000]])
    const t = Object.fromEntries(totalsOf(db).map((x) => [x.member, x.net]))
    expect(t).toEqual({ [e]: 3000, [a]: 0, [l]: -3000 })
    expect(Object.values(t).reduce((s, v) => s + v, 0)).toBe(0)
  })
  it('chi esce non è più selezionabile ma resta nello storico', () => {
    const { db: d0, e, l } = trip()
    const db = removePerson(expense(d0, e, 3000, [{ member: e, amount: 3000 }], [e, l]), l)
    expect(db.members.find((m) => m.id === l)?.active).toBe(false)
    expect(db.transactions).toHaveLength(1)
  })
})

describe('gruppi: il file', () => {
  it('sopravvive a lettura e salvataggio, anche chiuso e con gli ospiti', () => {
    const { db: d0, e, a } = trip()
    const db = { ...expense(d0, e, 5000, [{ member: e, amount: 5000 }], [e, a]), group: { closed: true } }
    const back = parseDb(JSON.parse(JSON.stringify(db)))
    expect(back.group).toEqual({ closed: true })
    expect(isClosed(back)).toBe(true)
    expect(back.members.filter((m) => m.guest).map((m) => m.name)).toEqual(['Anna', 'Luca'])
    expect(back.transactions[0].participants).toEqual([e, a])
  })
  it('un file di famiglia non ha `group`', () => {
    const raw = JSON.parse(JSON.stringify(base())) as Record<string, unknown>
    delete raw.group
    expect(parseDb(raw).group).toBeUndefined()
  })
  it('il merge tra due copie unisce le spese di persone diverse', () => {
    const { db, e, a } = trip()
    const x = expense(db, e, 3000, [{ member: e, amount: 3000 }], [e, a])
    const y = { ...expense(db, a, 2000, [{ member: a, amount: 2000 }], [e, a]), meta: { ...db.meta } }
    const merged = mergeDb(x, y)
    expect(merged.transactions).toHaveLength(2)
    expect(merged.group).toEqual({})
  })
})

describe('gruppi: date, modifica ed eliminazione', () => {
  it('le date si scrivono in modo leggibile', () => {
    expect(dateRangeLabel('2026-07-12', '2026-07-20')).toBe('12–20 lug 2026')
    expect(dateRangeLabel('2026-06-28', '2026-07-05')).toBe('28 giu – 5 lug 2026')
    expect(dateRangeLabel('2026-12-28', '2027-01-03')).toBe('28 dic 2026 – 3 gen 2027')
    expect(dateRangeLabel('2026-07-12', '2026-07-12')).toBe('12 lug 2026')
    expect(dateRangeLabel('2026-07-12', undefined)).toBe('dal 12 lug 2026')
    expect(dateRangeLabel(undefined, '2026-07-20')).toBe('fino al 20 lug 2026')
    expect(dateRangeLabel(undefined, undefined)).toBe('')
  })
  it('le date sopravvivono al file; date non valide si scartano', () => {
    const db = { ...base(), group: { startsAt: '2026-07-12', endsAt: '2026-07-20' } }
    expect(parseDb(JSON.parse(JSON.stringify(db))).group).toEqual({ startsAt: '2026-07-12', endsAt: '2026-07-20' })
    const raw = JSON.parse(JSON.stringify(db)) as { group: Record<string, unknown> }
    raw.group.startsAt = 'domani'; raw.group.closed = true
    expect(parseDb(raw).group).toEqual({ closed: true, endsAt: '2026-07-20' })
  })
  it('si elimina solo un gruppo senza transazioni', () => {
    const { db: d0, e, a } = trip()
    expect(canDeleteGroup(d0)).toBe(true)
    expect(canDeleteGroup(expense(d0, e, 1000, [{ member: e, amount: 1000 }], [e, a]))).toBe(false)
    expect(canDeleteGroup({ ...d0, transactions: [buildSettlement(a, e, 500, a)] })).toBe(false)
  })
})

describe('saldi con le persone', () => {
  it('somma i gruppi per persona', async () => {
    const { peopleOf, combinePeople } = await import('./model')
    const { db, e, a, l } = trip()
    const d1 = expense(db, e, 3000, [{ member: e, amount: 3000 }], [e, a, l])
    const p = peopleOf(d1, e)
    expect(p.map((x) => x.amount).sort()).toEqual([1000, 1000])
    expect(combinePeople([p, [{ key: 'anna@example.com', name: 'Anna', amount: -1000 }]]).map((x) => x.name)).toEqual(['Luca'])
  })
})

describe('saldi di gruppo con la famiglia', () => {
  it('una riga per gruppo, solo membri della famiglia', async () => {
    const { familyGroupRows } = await import('./model')
    const fam = [{ id: 'm1', name: 'Emilio', email: 'e@x.it', active: true }, { id: 'm2', name: 'Sara', email: 'Sara@x.it', active: true }] as never[]
    const g = (id: string, amount: number, archived = false) => ({ id, name: id, archived, people: [{ key: 'sara@x.it', name: 'Sara M', amount }, { key: 'luca@x.it', name: 'Luca', amount: 5 }] })
    const rows = familyGroupRows([g('A', 100), g('B', -50), g('C', 9, true)], fam, 'm1')
    expect(rows.map((r) => [r.group, r.amount])).toEqual([['A', 100], ['B', -50]])
  })
})

describe('totale con la persona', () => {
  it('somma famiglia e gruppi', async () => {
    const { totalsWithFamily } = await import('./model')
    const sara = { id: 'm2', name: 'Sara' } as never
    const rows = [{ groupId: 'A', group: 'A', member: sara, amount: 9202 }, { groupId: 'B', group: 'B', member: sara, amount: 8910 }]
    expect(totalsWithFamily([{ debtor: 'm2', creditor: 'm1', amount: 4181 }], rows, 'm1')).toEqual([{ debtor: 'm2', creditor: 'm1', amount: 22293 }])
    expect(totalsWithFamily([{ debtor: 'm1', creditor: 'm2', amount: 100 }], [{ ...rows[0], amount: 100 }], 'm1')).toEqual([])
  })
})

describe('ripartizione del pareggio', () => {
  it('prima la famiglia, poi i gruppi', async () => {
    const { allocateSettlement } = await import('./model')
    expect(allocateSettlement(22293, 4181, [9202, 8910])).toEqual({ family: 4181, groups: [9202, 8910] })
    expect(allocateSettlement(5000, 4181, [9202, 8910])).toEqual({ family: 4181, groups: [819, 0] })
    expect(allocateSettlement(3000, 4181, [100])).toEqual({ family: 3000, groups: [0] })
  })
})

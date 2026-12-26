import { describe, expect, it } from 'vitest'
import { createGroupDb } from './model'
import { computeGroupStats } from './stats'

describe('statistiche gruppo', () => {
  it('calcola totale, numero spese, media, categorie e quote per persona escludendo i pagamenti', () => {
    let db = createGroupDb('Viaggio', { name: 'Anna', email: 'anna@example.com' })
    const anna = db.members[0]
    const luca = { id: 'm-luca', name: 'Luca', email: 'luca@example.com', color: '#0ea5e9', active: true, joinedAt: null, updatedAt: anna.updatedAt }
    db = {
      ...db,
      members: [anna, luca],
      accounts: [
        ...db.accounts,
        { id: 'acc-m-luca', name: 'Luca', group: 'cash', members: ['m-luca'], initialBalance: 0, excludeFromTotal: false, hidden: false, order: 1, createdAt: anna.updatedAt, updatedAt: anna.updatedAt },
      ],
      transactions: [
        {
          id: 'tx1', type: 'expense', amount: 6000, date: '2026-12-01T12:00:00.000Z',
          accountId: 'acc-' + anna.id, toAccountId: null, categoryId: 'gc-food',
          title: 'Cena', note: '', paidBy: anna.id, participants: [anna.id, luca.id],
          createdAt: '2026-12-01T12:00:00.000Z', updatedAt: '2026-12-01T12:00:00.000Z',
        },
        {
          id: 'tx2', type: 'expense', amount: 4000, date: '2026-12-02T12:00:00.000Z',
          accountId: 'acc-m-luca', toAccountId: null, categoryId: 'gc-transport',
          title: 'Treno', note: '', paidBy: luca.id, participants: [anna.id, luca.id],
          createdAt: '2026-12-02T12:00:00.000Z', updatedAt: '2026-12-02T12:00:00.000Z',
        },
        {
          id: 'tx3', type: 'transfer', amount: 1000, date: '2026-12-03T12:00:00.000Z',
          accountId: 'acc-m-luca', toAccountId: 'acc-' + anna.id, categoryId: null,
          title: 'Saldo', note: '', paidBy: luca.id, participants: [],
          createdAt: '2026-12-03T12:00:00.000Z', updatedAt: '2026-12-03T12:00:00.000Z',
        },
      ],
    }

    const stats = computeGroupStats(db, (id) => id)
    expect(stats.total).toBe(10000)
    expect(stats.count).toBe(2)
    expect(stats.average).toBe(5000)
    expect(stats.categories.map((c) => [c.id, c.total, c.count])).toEqual([
      ['gc-food', 6000, 1],
      ['gc-transport', 4000, 1],
    ])
    const annaStat = stats.people.find((p) => p.member === anna.id)
    expect(annaStat?.paid).toBe(6000)
    expect(annaStat?.share).toBe(5000)
    expect(annaStat?.net).toBe(0) // saldata dal trasferimento da 1000
  })
})

import { describe, expect, it } from 'vitest'
import { parseDb } from '../lib/merge'
import { parseQuickSplitHash } from '../sync/invite'
import { createQuickGroupDb, debtsOf, totalSpent, totalsOf } from './model'

describe('gruppo split rapido', () => {
  it('crea membri senza inviti, una spesa per chi ha pagato e calcola i saldi come un gruppo normale', () => {
    const db = createQuickGroupDb('Cena sabato', { name: 'Anna', email: 'anna@example.com' }, [
      { name: 'Anna', paid: 6000 },
      { name: 'Luca', paid: 3000 },
      { name: 'Marco', paid: 0 },
    ])
    expect(db.group?.quick).toBe(true)
    expect(db.members.map((m) => m.name)).toEqual(['Anna', 'Luca', 'Marco'])
    expect(db.members[0].email).toBe('anna@example.com')
    expect(db.members[1].email).toBeNull()
    expect(db.transactions.length).toBe(2)
    expect(totalSpent(db)).toBe(9000)

    const totals = totalsOf(db)
    expect(totals.find((t) => t.member === db.members[0].id)?.net).toBe(3000)
    expect(totals.find((t) => t.member === db.members[1].id)?.net).toBe(0)
    expect(totals.find((t) => t.member === db.members[2].id)?.net).toBe(-3000)
    expect(debtsOf(db)).toEqual([
      { debtor: db.members[2].id, creditor: db.members[0].id, amount: 3000 },
    ])

    // parseDb preserva il flag quick
    const parsed = parseDb(JSON.parse(JSON.stringify(db)))
    expect(parsed.group?.quick).toBe(true)
  })

  it('estrae correttamente fileId dai link #split=', () => {
    expect(parseQuickSplitHash('#split=1aBcDeFgHiJkLmNoPqRsTuVwXyZ')).toBe('1aBcDeFgHiJkLmNoPqRsTuVwXyZ')
    expect(parseQuickSplitHash('#join=1aBcDeFgHiJkLmNoPqRsTuVwXyZ')).toBeNull()
    expect(parseQuickSplitHash('#split=short')).toBeNull()
  })
})

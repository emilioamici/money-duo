import { describe, expect, it } from 'vitest'
import { createDefaultDb } from './defaults'
import { budgetProgress, tagBreakdown } from './calc'
import { deleteBudget, saveBudget } from './mutations'
import { mergeDb, parseDb } from './merge'
import type { Transaction } from '../types'

const tx = (patch: Partial<Transaction>): Transaction => ({
  id: patch.id ?? 't1',
  type: patch.type ?? 'expense',
  amount: patch.amount ?? 1000,
  date: patch.date ?? '2026-12-10T10:00:00.000Z',
  accountId: patch.accountId ?? 'acc-cash',
  toAccountId: null,
  categoryId: patch.categoryId ?? 'cat-food-0',
  title: patch.title ?? 'Test',
  note: '',
  paidBy: null,
  participants: [],
  tags: patch.tags,
  createdAt: '2026-12-10T10:00:00.000Z',
  updatedAt: '2026-12-10T10:00:00.000Z',
})

describe('tagBreakdown', () => {
  it('raggruppa per tag senza distinzione di maiuscole, evita doppioni nella stessa transazione e filtra per tipo', () => {
    const txs = [
      tx({ id: '1', type: 'expense', amount: 1200, tags: ['Vacanza', 'vacanza', 'Mare'] }),
      tx({ id: '2', type: 'expense', amount: 800, tags: ['vacanza'] }),
      tx({ id: '3', type: 'income', amount: 5000, tags: ['Vacanza'] }),
      tx({ id: '4', type: 'expense', amount: 300 }),
    ]
    const exp = tagBreakdown(txs, 'expense')
    expect(exp).toEqual([
      { key: 'vacanza', tag: 'Vacanza', total: 2000, count: 2 },
      { key: 'mare', tag: 'Mare', total: 1200, count: 1 },
    ])
    expect(tagBreakdown(txs, 'income')).toEqual([
      { key: 'vacanza', tag: 'Vacanza', total: 5000, count: 1 },
    ])
  })
})

describe('budget mensili', () => {
  it('calcola avanzamento globale e per categoria (incluse sottocategorie) e stati ok/warn/over', () => {
    let db = createDefaultDb()
    db = saveBudget(db, { id: 'budget-global', categoryId: null, amount: 10000, updatedAt: '2026-12-01T00:00:00.000Z' })
    db = saveBudget(db, { id: 'budget-cat-food', categoryId: 'cat-food', amount: 5000, updatedAt: '2026-12-01T00:00:00.000Z' })
    db = saveBudget(db, { id: 'budget-cat-fun', categoryId: 'cat-fun', amount: 2000, updatedAt: '2026-12-01T00:00:00.000Z' })
    const txs = [
      tx({ id: '1', categoryId: 'cat-food-0', amount: 4200 }), // sottocategoria di cat-food (84% -> warn)
      tx({ id: '2', categoryId: 'cat-fun', amount: 2500 }), // 125% -> over
      tx({ id: '3', type: 'income', categoryId: 'cat-salary', amount: 90000 }),
    ]
    const month = budgetProgress(db, txs, 'month')
    expect(month.find((b) => b.categoryId === null)).toMatchObject({ spent: 6700, limit: 10000, status: 'ok' })
    expect(month.find((b) => b.categoryId === 'cat-food')).toMatchObject({ spent: 4200, limit: 5000, status: 'warn' })
    expect(month.find((b) => b.categoryId === 'cat-fun')).toMatchObject({ spent: 2500, limit: 2000, status: 'over' })

    const year = budgetProgress(db, txs, 'year')
    expect(year.find((b) => b.categoryId === null)?.limit).toBe(120000)
  })

  it('salva, elimina, valida in parseDb e unisce con mergeDb', () => {
    let a = createDefaultDb()
    a = saveBudget(a, { id: 'budget-global', categoryId: null, amount: 30000, updatedAt: '2026-12-01T00:00:00.000Z' })
    const parsed = parseDb(JSON.parse(JSON.stringify(a)))
    expect(parsed.budgets?.length).toBe(1)
    expect(parsed.budgets?.[0].amount).toBe(30000)

    const b = deleteBudget(a, 'budget-global')
    const merged = mergeDb(a, b)
    expect(merged.budgets ?? []).toEqual([])
  })
})

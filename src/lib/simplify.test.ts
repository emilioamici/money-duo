import { describe, expect, it } from 'vitest'
import { simplifyDebts, type Debt } from './calc'

const sum = (d: Debt[]) => { const n: Record<string, number> = {}; for (const x of d) { n[x.creditor] = (n[x.creditor] ?? 0) + x.amount; n[x.debtor] = (n[x.debtor] ?? 0) - x.amount } return n }

describe('simplifyDebts (Semplifica debiti)', () => {
  it('nessun debito, nessun pagamento', () => { expect(simplifyDebts([])).toEqual([]) })
  it('catena A→B→C diventa A→C', () => {
    expect(simplifyDebts([{ debtor: 'a', creditor: 'b', amount: 1000 }, { debtor: 'b', creditor: 'c', amount: 1000 }])).toEqual([{ debtor: 'a', creditor: 'c', amount: 1000 }])
  })
  it('un ciclo si annulla', () => {
    expect(simplifyDebts([{ debtor: 'a', creditor: 'b', amount: 500 }, { debtor: 'b', creditor: 'c', amount: 500 }, { debtor: 'c', creditor: 'a', amount: 500 }])).toEqual([])
  })
  it('il saldo di ognuno non cambia e i pagamenti sono al massimo N−1', () => {
    const d: Debt[] = [
      { debtor: 'a', creditor: 'b', amount: 4000 }, { debtor: 'a', creditor: 'c', amount: 1500 }, { debtor: 'b', creditor: 'd', amount: 2500 },
      { debtor: 'c', creditor: 'd', amount: 700 }, { debtor: 'e', creditor: 'a', amount: 300 }, { debtor: 'd', creditor: 'e', amount: 100 },
    ]
    const s = simplifyDebts(d)
    expect(sum(s)).toEqual(Object.fromEntries(Object.entries(sum(d)).filter(([, v]) => v !== 0)))
    expect(s.length).toBeLessThanOrEqual(4)
    expect(s.every((x) => x.amount > 0 && x.debtor !== x.creditor)).toBe(true)
  })
  it('è deterministico', () => {
    const d: Debt[] = [{ debtor: 'b', creditor: 'a', amount: 100 }, { debtor: 'c', creditor: 'a', amount: 100 }]
    expect(simplifyDebts(d)).toEqual(simplifyDebts([...d].reverse()))
  })
})

import { describe, expect, it } from 'vitest'
import type { Account } from '../types'
import { createDefaultDb } from './defaults'
import { parseDb } from './merge'
import { isVoucherMultiple, stepVoucher, voucherError, voucherUnit } from './vouchers'

describe('Buoni pasto', () => {
  it('il taglio vale solo per i conti «Buoni pasto»', () => {
    expect(voucherUnit({ group: 'voucher', voucherValue: 800 })).toBe(800)
    expect(voucherUnit({ group: 'bank', voucherValue: 800 })).toBeNull()
    expect(voucherUnit({ group: 'voucher' })).toBeNull()
    expect(voucherUnit(undefined)).toBeNull()
  })

  it('le frecce aggiungono e tolgono un buono, senza scendere sotto uno', () => {
    expect(stepVoucher(null, 800, 1)).toBe(800)
    expect(stepVoucher(800, 800, 1)).toBe(1600)
    expect(stepVoucher(1600, 800, -1)).toBe(800)
    expect(stepVoucher(800, 800, -1)).toBe(800)
    expect(stepVoucher(null, 800, -1)).toBe(800)
  })

  it('da un importo che non è un multiplo si va al multiplo vicino', () => {
    expect(stepVoucher(1000, 800, 1)).toBe(1600)
    expect(stepVoucher(1000, 800, -1)).toBe(800)
    expect(stepVoucher(1058, 529, 1)).toBe(1587)
  })

  it('accetta solo multipli del taglio', () => {
    expect(isVoucherMultiple(2400, 800)).toBe(true)
    expect(isVoucherMultiple(0, 800)).toBe(false)
    expect(voucherError(2400, 800)).toBeNull()
    expect(voucherError(1000, null)).toBeNull()
    expect(voucherError(1000, 800)).toMatch(/multiplo/)
  })

  it('tipologia e taglio restano dopo il salvataggio su file; un taglio non valido si scarta', () => {
    const db = createDefaultDb()
    const base = db.accounts[0]
    const back = (a: Partial<Account>) => parseDb(JSON.parse(JSON.stringify({ ...db, accounts: [{ ...base, ...a }] }))).accounts[0]
    expect(back({ group: 'voucher', voucherValue: 800 })).toMatchObject({ group: 'voucher', voucherValue: 800 })
    expect(back({ group: 'voucher', voucherValue: -5 })).not.toHaveProperty('voucherValue')
    expect(back({ group: 'bank', voucherValue: 800 })).not.toHaveProperty('voucherValue')
  })
})

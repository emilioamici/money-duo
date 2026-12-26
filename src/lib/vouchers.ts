import type { Account } from '../types'
import { formatMoney } from './format'
import { t } from '../i18n'

/** Taglio (in centesimi) dei buoni di un conto «Buoni pasto»; null per ogni altro conto. */
export const voucherUnit = (a: Pick<Account, 'group' | 'voucherValue'> | undefined): number | null =>
  a?.group === 'voucher' && a.voucherValue && a.voucherValue > 0 ? a.voucherValue : null

/** L'importo corrisponde a un numero intero di buoni? */
export const isVoucherMultiple = (cents: number, unit: number): boolean => cents > 0 && cents % unit === 0

/**
 * Importo con un buono in più o in meno. Da un importo che non è un multiplo del taglio si va al multiplo più vicino
 * in quella direzione; non si scende mai sotto un buono.
 */
export function stepVoucher(cents: number | null, unit: number, dir: 1 | -1): number {
  const n = Math.max(0, cents ?? 0) / unit
  return Math.max(1, dir === 1 ? Math.floor(n) + 1 : Math.ceil(n) - 1) * unit
}

/** «1 buono da 8,00 €», «3 buoni da 8,00 €» */
export const vouchersLabel = (n: number, unit: number): string =>
  n === 1 ? t('1 buono da {v}', { v: formatMoney(unit) }) : t('{n} buoni da {v}', { n, v: formatMoney(unit) })

/** Messaggio d'errore se l'importo non si può pagare con buoni interi, altrimenti null. */
export const voucherError = (cents: number, unit: number | null): string | null =>
  unit === null || isVoucherMultiple(cents, unit) ? null : t('Con i buoni pasto l\'importo deve essere un multiplo di {v}.', { v: formatMoney(unit) })

import { useMemo, useState } from 'react'
import { useApp } from '../store/AppProvider'
import { accountBalances, visibleTo } from '../lib/calc'
import { centsToInput, formatMoney, parseAmount } from '../lib/format'
import { nowIso, uid } from '../lib/ids'
import { saveTransaction } from '../lib/mutations'
import { Field, Sheet } from './ui'
import { SelectField, accountLabel } from './formParts'
import { t } from '../i18n'
import type { Account } from '../types'

/**
 * «Pareggia» una carta di credito: si sceglie da quale dei conti indicati nelle impostazioni della carta versare e quanto
 * (di solito il debito della carta). Il versamento è un trasferimento verso la carta, che porta il suo saldo verso zero.
 */
export function SettleCard({ account, onClose, onEdit }: { account: Account; onClose: () => void; onEdit: () => void }) {
  const { db, commit, me, nameOf } = useApp()
  const sources = useMemo(
    () => (account.settleFrom ?? []).map((id) => db.accounts.find((a) => a.id === id)).filter((a): a is Account => !!a && a.group !== 'voucher' && !a.hidden && visibleTo(db, a, me?.id ?? null)),
    [db, account, me],
  )
  const debt = Math.max(0, -(accountBalances(db)[account.id] ?? 0))
  const [from, setFrom] = useState(sources[0]?.id ?? '')
  const [amount, setAmount] = useState(debt > 0 ? centsToInput(debt) : '')
  const [error, setError] = useState('')

  const save = () => {
    const cents = parseAmount(amount)
    if (!cents || cents <= 0) return setError(t('Inserisci un importo maggiore di zero.'))
    if (!from) return setError(t('Seleziona un conto.'))
    const now = nowIso()
    const src = db.accounts.find((a) => a.id === from)
    commit((d) => saveTransaction(d, {
      id: uid(), type: 'transfer', amount: cents, date: now, accountId: from, toAccountId: account.id, categoryId: null,
      title: t('Pareggio carta'), note: '', paidBy: src && src.members.length === 1 ? src.members[0] : null, participants: [], splitMode: 'equal', splitValues: null, payments: null, tags: [],
      by: me?.id ?? null, createdAt: now, updatedAt: now,
    }))
    onClose()
  }

  return (
    <Sheet open onClose={onClose} title={t('Pareggia {name}', { name: account.name })}
      footer={sources.length > 0 ? <button className="btn-primary w-full" data-testid="card-settle-save" onClick={save}>{t('Pareggia')}</button> : <button className="btn-primary w-full" onClick={() => { onClose(); onEdit() }}>{t('Modifica conto')}</button>}>
      {sources.length === 0 ? (
        <p className="rounded-xl bg-warn/15 p-3 text-sm text-warn" data-testid="card-settle-none">{t('Non hai ancora scelto da quale conto pareggiare questa carta: aprila in «Modifica conto» e scegli il «Conto da cui pareggiare».')}</p>
      ) : (
        <>
          <p className="mb-4 text-sm">{debt > 0 ? t('Da saldare sulla carta: {amount}.', { amount: formatMoney(debt) }) : t('La carta non ha debiti da saldare: puoi comunque versare un importo.')}</p>
          <Field label={t('Da quale conto')}>
            <SelectField ariaLabel={t('Da quale conto')} value={from} onChange={setFrom} className="input" options={sources.map((a) => ({ value: a.id, label: accountLabel(a, nameOf) }))} />
          </Field>
          <Field label={t('Importo da trasferire')}>
            <input className="input" inputMode="decimal" data-testid="card-settle-amount" placeholder={t('0,00')} value={amount} onChange={(e) => { setAmount(e.target.value); setError('') }} />
          </Field>
          {error && <p className="mt-2 text-sm font-medium text-exp">{error}</p>}
        </>
      )}
    </Sheet>
  )
}

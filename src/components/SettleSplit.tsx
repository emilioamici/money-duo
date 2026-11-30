import { useMemo, useState } from 'react'
import { useApp } from '../store/AppProvider'
import { accountMemberIds, splitAccountOf, sortedAccounts, type Debt } from '../lib/calc'
import { centsToInput, formatMoney, parseAmount } from '../lib/format'
import { nowIso, uid } from '../lib/ids'
import { saveTransaction } from '../lib/mutations'
import { Field, Sheet } from './ui'
import { SelectField, accountLabel } from './formParts'
import { t } from '../i18n'

/**
 * «Pareggia Split»: chi deve soldi sceglie da quale suo conto personale li versa e quanto (anche solo una parte).
 * Il trasferimento finisce nel Conto Split di chi riceve: riduce il debito, e non entra nelle statistiche perché il Conto Split ne è escluso.
 */
export function SettleSplit({ debt, onClose }: { debt: Debt; onClose: () => void }) {
  const { db, commit, me, nameOf } = useApp()
  const target = splitAccountOf(db, debt.creditor)
  // solo conti personali di chi paga: un trasferimento da un conto condiviso non ridurrebbe il debito
  const mine = useMemo(() => sortedAccounts(db).filter((a) => !a.hidden && !a.splitAccount && a.members.length === 1 && accountMemberIds(db, a)[0] === me?.id), [db, me])
  const [from, setFrom] = useState(mine[0]?.id ?? '')
  const [amount, setAmount] = useState(centsToInput(debt.amount))
  const [error, setError] = useState('')
  const name = nameOf(debt.creditor)

  const save = () => {
    const cents = parseAmount(amount)
    if (!cents || cents <= 0) return setError(t('Inserisci un importo maggiore di zero.'))
    if (!from) return setError(t('Seleziona un conto.'))
    if (!target) return
    const now = nowIso()
    commit((d) => saveTransaction(d, {
      id: uid(), type: 'transfer', amount: cents, date: now, accountId: from, toAccountId: target.id, categoryId: null,
      title: t('Pareggio split'), note: '', paidBy: me?.id ?? null, participants: [], splitMode: 'equal', splitValues: null, payments: null, tags: [],
      by: me?.id ?? null, createdAt: now, updatedAt: now,
    }))
    onClose()
  }

  return (
    <Sheet open onClose={onClose} title={t('Pareggia Split')} footer={<button className="btn-primary w-full" disabled={!target || mine.length === 0} data-testid="settle-save" onClick={save}>{t('Pareggia')}</button>}>
      <p className="mb-4 text-sm">{t('Devi {amount} a {name}.', { amount: formatMoney(debt.amount), name })}</p>
      {!target ? (
        <p className="rounded-xl bg-warn/15 p-3 text-sm text-warn" data-testid="settle-no-split">{t('{name} non ha ancora un Conto Split: deve impostarlo da Conti → Modifica conto, poi potrai pareggiare da qui.', { name })}</p>
      ) : mine.length === 0 ? (
        <p className="rounded-xl bg-warn/15 p-3 text-sm text-warn">{t('Non hai conti personali da cui versare.')}</p>
      ) : (
        <>
          <Field label={t('Da quale tuo conto')}>
            <SelectField ariaLabel={t('Da quale tuo conto')} value={from} onChange={setFrom} className="input" options={mine.map((a) => ({ value: a.id, label: accountLabel(a, nameOf) }))} />
          </Field>
          <Field label={t('Importo')} hint={t('Puoi pareggiare solo una parte: il resto resta da saldare.')}>
            <input className="input" inputMode="decimal" data-testid="settle-amount" value={amount} onChange={(e) => { setAmount(e.target.value); setError('') }} />
          </Field>
          <p className="text-xs text-muted">{t('I soldi vanno nel Conto Split di {name} ({account}): non contano nelle statistiche.', { name, account: target.name })}</p>
          {error && <p className="mt-2 text-sm font-medium text-exp">{error}</p>}
        </>
      )}
    </Sheet>
  )
}

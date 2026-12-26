import { useMemo, useState } from 'react'
import { useApp } from '../store/AppProvider'
import { accountMemberIds, splitAccountOf, sortedAccounts, type Debt } from '../lib/calc'
import { centsToInput, formatMoney, parseAmount } from '../lib/format'
import { nowIso, uid } from '../lib/ids'
import { saveTransaction } from '../lib/mutations'
import { allocateSettlement, type GroupDebtRow } from '../groups/model'
import { settleInGroup } from '../groups/sync'
import { Field, Sheet } from './ui'
import { SelectField, accountLabel } from './formParts'
import { t } from '../i18n'

/**
 * «Pareggia Split»: chi deve soldi sceglie da quale suo conto personale li versa e quanto (anche solo una parte).
 * Il trasferimento finisce nel Conto Split di chi riceve: riduce il debito, e non entra nelle statistiche perché il Conto Split ne è escluso.
 */
export function SettleSplit({ debt, groups = [], onClose }: { debt: Debt; /** saldi che devo alla stessa persona nei gruppi (amount < 0): si pareggiano insieme */ groups?: GroupDebtRow[]; onClose: () => void }) {
  const { db, commit, me, nameOf } = useApp()
  const groupAmounts = groups.map((g) => -g.amount)
  const total = debt.amount + groupAmounts.reduce((s, x) => s + x, 0)
  const target = splitAccountOf(db, debt.creditor)
  // solo conti personali di chi paga: un trasferimento da un conto condiviso non ridurrebbe il debito
  const mine = useMemo(() => sortedAccounts(db).filter((a) => !a.hidden && a.group !== 'voucher' && !a.splitAccount && a.members.length === 1 && accountMemberIds(db, a)[0] === me?.id), [db, me])
  const [from, setFrom] = useState(mine[0]?.id ?? '')
  const [amount, setAmount] = useState(centsToInput(total))
  const [error, setError] = useState('')
  const name = nameOf(debt.creditor)

  const save = () => {
    const cents = parseAmount(amount)
    if (!cents || cents <= 0) return setError(t('Inserisci un importo maggiore di zero.'))
    if (!from) return setError(t('Seleziona un conto.'))
    if (cents > total) return setError(t('L\'importo supera quello da pareggiare ({amount}).', { amount: formatMoney(total) }))
    const part = allocateSettlement(cents, debt.amount, groupAmounts)
    if (part.family > 0 && !target) return
    // la parte dei gruppi si segna in ogni gruppo come pagamento mio verso l'altra persona
    groups.forEach((g, i) => { if (part.groups[i] > 0 && g.member.email) settleInGroup(g.groupId, g.member.email, part.groups[i]) })
    if (part.family > 0 && target) {
    const now = nowIso()
    commit((d) => saveTransaction(d, {
      id: uid(), type: 'transfer', amount: part.family, date: now, accountId: from, toAccountId: target.id, categoryId: null,
      title: t('Pareggio split'), note: '', paidBy: me?.id ?? null, participants: [], splitMode: 'equal', splitValues: null, payments: null, tags: [],
      by: me?.id ?? null, createdAt: now, updatedAt: now,
    }))
    }
    onClose()
  }

  return (
    <Sheet open onClose={onClose} title={t('Pareggia Split')} footer={<button className="btn-primary w-full" disabled={(debt.amount > 0 && !target) || mine.length === 0} data-testid="settle-save" onClick={save}>{t('Pareggia')}</button>}>
      <p className="mb-4 text-sm">{t('Devi {amount} a {name}.', { amount: formatMoney(total), name })}</p>
      {groups.length > 0 && <p className="mb-3 text-xs text-muted" data-testid="settle-groups">{t('Comprende i gruppi: {names}. Il pagamento viene segnato anche lì.', { names: groups.map((g) => g.group).join(', ') })}</p>}
      {debt.amount > 0 && !target ? (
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
          {target && <p className="text-xs text-muted">{t('I soldi vanno nel Conto Split di {name} ({account}): non contano nelle statistiche.', { name, account: target.name })}</p>}
          {error && <p className="mt-2 text-sm font-medium text-exp">{error}</p>}
        </>
      )}
    </Sheet>
  )
}
